import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
  ActivityIndicator,
  Platform,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as DocumentPicker from "expo-document-picker";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../services/supabase";
import ComplaintCameraModal from "../components/ComplaintCameraModal";
import {
  triggerErrorHaptic,
  triggerLightHaptic,
  triggerSuccessHaptic,
} from "../utils/haptics";
import {
  addInboxNotification,
  scheduleDelayedReminder,
  sendInstantOrderNotification,
} from "../services/notificationService";

export default function BookingModalScreen() {
  const router = useRouter();
  const { workerId, workerName, paket } = useLocalSearchParams<{
    workerId?: string;
    workerName?: string;
    paket?: string;
  }>();
  const { colors } = useTheme();
  const { user } = useAuth();

  const [address, setAddress] = useState<string>(
    "Jl. Sudirman No. 10, Jakarta Selatan"
  );
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);

  // State Fitur Perangkat Modul 5
  const [locationData, setLocationData] =
    useState<Location.LocationObject | null>(null);
  const [isFetchingLocation, setIsFetchingLocation] = useState<boolean>(false);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState<boolean>(false);

  const [attachedDoc, setAttachedDoc] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  // 1. MODUL 5 — EXPO LOCATION (Ambil Koordinat GPS & Isi Alamat Otomatis)
  const handleGetCurrentLocation = async () => {
    await triggerLightHaptic();
    setIsFetchingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        await triggerErrorHaptic();
        showAlert(
          "Izin Lokasi Ditolak",
          "Mohon aktifkan izin lokasi agar aplikasi dapat mengisi koordinat rumah Anda."
        );
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocationData(currentLocation);

      // Coba ubah koordinat menjadi alamat terbaca (Reverse Geocoding)
      try {
        const placemarks = await Location.reverseGeocodeAsync({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        });
        if (placemarks.length > 0) {
          const p = placemarks[0];
          const formatted = [p.street, p.district, p.city || p.subregion, p.region]
            .filter(Boolean)
            .join(", ");
          if (formatted) {
            setAddress(formatted);
          }
        }
      } catch {
        // Tetap simpan koordinat GPS jika reverse geocoding tidak tersedia
        setAddress(
          `Koordinat GPS: ${currentLocation.coords.latitude.toFixed(6)}, ${currentLocation.coords.longitude.toFixed(6)}`
        );
      }

      await triggerSuccessHaptic();
    } catch (err: any) {
      await triggerErrorHaptic();
      showAlert(
        "Gagal Mengambil Lokasi",
        err?.message || "Pastikan GPS perangkat aktif."
      );
    } finally {
      setIsFetchingLocation(false);
    }
  };

  // 2. MODUL 5 — EXPO DOCUMENT PICKER (Lampirkan Denah / Surat / File Pendukung)
  const handlePickDocument = async () => {
    await triggerLightHaptic();
    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (!result.canceled && result.assets.length > 0) {
        setAttachedDoc(result.assets[0]);
        await triggerSuccessHaptic();
      }
    } catch (err: any) {
      await triggerErrorHaptic();
      showAlert(
        "Gagal Memilih Dokumen",
        err?.message || "Terjadi kesalahan saat membuka pemilih file."
      );
    }
  };

  const handleConfirm = async () => {
    if (!address.trim()) {
      await triggerErrorHaptic();
      showAlert("Alamat Kosong", "Mohon masukkan alamat lengkap pengerjaan.");
      return;
    }

    setIsSubmitting(true);

    // Susun catatan tambahan dari fitur perangkat Modul 5 agar kompatibel dengan schema_modul4.sql
    const extraParts: string[] = [];
    if (notes.trim()) extraParts.push(notes.trim());
    if (locationData) {
      extraParts.push(
        `[GPS: ${locationData.coords.latitude.toFixed(5)}, ${locationData.coords.longitude.toFixed(5)} | Akurasi: ${locationData.coords.accuracy ? Math.round(locationData.coords.accuracy) : "-"}m]`
      );
    }
    if (photoUri) {
      extraParts.push("[Foto Keluhan: Terlampir dari Kamera]");
    }
    if (attachedDoc) {
      extraParts.push(
        `[Dokumen: ${attachedDoc.name} (${attachedDoc.size ?? 0} bytes)]`
      );
    }
    const composedNotes = extraParts.length > 0 ? extraParts.join("\n") : null;

    try {
      // Simpan pesanan ke cloud database PostgreSQL (Supabase) dengan perlindungan RLS
      const { data: insertedBooking, error } = await supabase
        .from("bookings")
        .insert([
          {
            user_id: user?.id,
            worker_id: workerId || "1",
            worker_name: workerName || "Budi Santoso",
            paket: paket || "Harian",
            address: address.trim(),
            notes: composedNotes,
            status: "pending",
          },
        ])
        .select("id")
        .single();

      if (error) {
        await triggerErrorHaptic();
        if (error.code === "PGRST205" || error.message.includes("does not exist")) {
          showAlert(
            "Tabel Belum Dibuat",
            "Tabel 'bookings' belum dibuat di Supabase! Jalankan file 'schema_modul4.sql' di SQL Editor Supabase."
          );
        } else {
          throw error;
        }
      } else {
        await triggerSuccessHaptic();
        setSubmitted(true);

        // MODUL 6: Catat ke kotak masuk notifikasi (ala Shopee/DANA) + kirim notifikasi lokal
        try {
          const namaTukang = workerName || "Budi Santoso";
          const paketLayanan = paket || "Harian";
          const createdTitle = "Pesanan Berhasil Dibuat ✅";
          const createdBody = `Pesanan jasa ${namaTukang} (${paketLayanan}) ke ${address.trim()} berhasil dibuat dan sedang diproses.`;

          if (insertedBooking?.id) {
            await addInboxNotification({
              id: `booking-${insertedBooking.id}-pending`,
              title: createdTitle,
              body: createdBody,
              category: "order",
              statusType: "created",
              targetScreen: "/my-bookings",
              bookingId: insertedBooking.id,
            });
          }

          await sendInstantOrderNotification(createdTitle, createdBody, {
            screen: "/my-bookings",
            bookingId: insertedBooking?.id,
          });
          await scheduleDelayedReminder(
            "Tukang Sedang Di Perjalanan 🛵",
            `${namaTukang} bersiap menuju ${address.trim()}. Ketuk untuk cek status pesanan.`,
            15,
            { screen: "/my-bookings", bookingId: insertedBooking?.id },
            insertedBooking?.id
          );
        } catch (notifErr) {
          console.warn("Gagal memicu notifikasi lokal pesanan:", notifErr);
        }
      }
    } catch (err: any) {
      await triggerErrorHaptic();
      showAlert(
        "Gagal Membuat Pesanan",
        err.message || "Terjadi kesalahan koneksi."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.container}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          Konfirmasi Pemesanan
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Tukang:{" "}
          <Text style={{ color: colors.text, fontWeight: "bold" }}>
            {workerName ?? "Budi Santoso"}
          </Text>
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Paket Layanan:{" "}
          <Text style={{ color: colors.accent, fontWeight: "bold" }}>
            {paket ?? "Harian"}
          </Text>
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Pemesan:{" "}
          <Text style={{ color: colors.text, fontWeight: "600" }}>
            {user?.user_metadata?.full_name || user?.email}
          </Text>
        </Text>

        {/* ALAMAT + EXPO LOCATION (MODUL 5) */}
        <Text style={[styles.label, { color: colors.text }]}>
          Alamat Pengerjaan
        </Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Masukkan alamat lengkap..."
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            {
              backgroundColor: colors.search,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />

        <Pressable
          style={[
            styles.deviceBtn,
            { backgroundColor: colors.serviceBg, borderColor: colors.border },
          ]}
          onPress={handleGetCurrentLocation}
          disabled={isFetchingLocation}
        >
          {isFetchingLocation ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Ionicons name="navigate-outline" size={18} color={colors.accent} />
          )}
          <Text style={[styles.deviceBtnText, { color: colors.accent }]}>
            {isFetchingLocation
              ? "Mengambil Koordinat GPS..."
              : "Gunakan Lokasi GPS Saat Ini"}
          </Text>
        </Pressable>

        {locationData && (
          <View
            style={[
              styles.metaCard,
              { backgroundColor: colors.search, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.metaTitle, { color: colors.text }]}>
              📍 Koordinat GPS Terdeteksi
            </Text>
            <Text style={[styles.metaItem, { color: colors.muted }]}>
              Latitude:{" "}
              <Text style={{ color: colors.text, fontWeight: "600" }}>
                {locationData.coords.latitude}
              </Text>
            </Text>
            <Text style={[styles.metaItem, { color: colors.muted }]}>
              Longitude:{" "}
              <Text style={{ color: colors.text, fontWeight: "600" }}>
                {locationData.coords.longitude}
              </Text>
            </Text>
            <Text style={[styles.metaItem, { color: colors.muted }]}>
              Akurasi:{" "}
              <Text style={{ color: colors.text, fontWeight: "600" }}>
                {locationData.coords.accuracy
                  ? `${locationData.coords.accuracy.toFixed(1)} meter`
                  : "Tidak diketahui"}
              </Text>
            </Text>
          </View>
        )}

        {/* CATATAN KELUHAN */}
        <Text style={[styles.label, { color: colors.text }]}>
          Catatan Keluhan / Pekerjaan
        </Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Contoh: Lampu ruang tamu mati total..."
          placeholderTextColor={colors.muted}
          multiline
          style={[
            styles.input,
            styles.textArea,
            {
              backgroundColor: colors.search,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />

        {/* FOTO KELUHAN — EXPO CAMERA (MODUL 5) */}
        <Text style={[styles.label, { color: colors.text }]}>
          Foto Kondisi Kerusakan (Kamera)
        </Text>
        <Pressable
          style={[
            styles.deviceBtn,
            { backgroundColor: colors.serviceBg, borderColor: colors.border },
          ]}
          onPress={() => {
            triggerLightHaptic();
            setShowCamera(true);
          }}
        >
          <Ionicons name="camera-outline" size={18} color={colors.accent} />
          <Text style={[styles.deviceBtnText, { color: colors.accent }]}>
            {photoUri ? "Ambil Ulang Foto Keluhan" : "Buka Kamera & Foto Keluhan"}
          </Text>
        </Pressable>

        {photoUri && (
          <View
            style={[
              styles.metaCard,
              { backgroundColor: colors.search, borderColor: colors.border },
            ]}
          >
            <Image source={{ uri: photoUri }} style={styles.previewImage} />
            <View style={styles.metaActionRow}>
              <Text
                style={[styles.metaItem, { color: colors.muted, flex: 1 }]}
                numberOfLines={1}
              >
                Foto siap dilampirkan
              </Text>
              <Pressable onPress={() => setPhotoUri(null)}>
                <Text style={styles.removeText}>Hapus Foto</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* LAMPIRAN DOKUMEN — EXPO DOCUMENT PICKER (MODUL 5) */}
        <Text style={[styles.label, { color: colors.text }]}>
          Dokumen Pendukung / Denah (Opsional)
        </Text>
        <Pressable
          style={[
            styles.deviceBtn,
            { backgroundColor: colors.serviceBg, borderColor: colors.border },
          ]}
          onPress={handlePickDocument}
        >
          <Ionicons
            name="document-attach-outline"
            size={18}
            color={colors.accent}
          />
          <Text style={[styles.deviceBtnText, { color: colors.accent }]}>
            {attachedDoc ? "Ganti Dokumen Lampiran" : "Pilih Dokumen dari Perangkat"}
          </Text>
        </Pressable>

        {attachedDoc && (
          <View
            style={[
              styles.metaCard,
              { backgroundColor: colors.search, borderColor: colors.border },
            ]}
          >
            <View style={styles.metaActionRow}>
              <Text style={[styles.metaTitle, { color: colors.text, flex: 1 }]}>
                📄 {attachedDoc.name}
              </Text>
              <Pressable onPress={() => setAttachedDoc(null)}>
                <Text style={styles.removeText}>Hapus</Text>
              </Pressable>
            </View>
            <Text style={[styles.metaItem, { color: colors.muted }]}>
              Ukuran:{" "}
              {attachedDoc.size ? `${attachedDoc.size} bytes` : "Tidak diketahui"}
            </Text>
            <Text style={[styles.metaItem, { color: colors.muted }]}>
              MIME Type: {attachedDoc.mimeType ?? "Tidak diketahui"}
            </Text>
            <Text
              style={[styles.metaUri, { color: colors.muted }]}
              numberOfLines={2}
            >
              URI: {attachedDoc.uri}
            </Text>
          </View>
        )}

        {submitted && (
          <View
            style={[
              styles.successBanner,
              { backgroundColor: colors.serviceBg, borderColor: colors.accent },
            ]}
          >
            <Ionicons name="checkmark-circle" size={24} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.successTitle, { color: colors.text }]}>
                Pesanan Berhasil Disimpan ke Cloud! 🎉
              </Text>
              <Text style={[styles.successText, { color: colors.muted }]}>
                Data tersimpan di Supabase dan dilindungi Row Level Security (RLS).
              </Text>
            </View>
          </View>
        )}
      </View>

      {!submitted ? (
        <Pressable
          style={[
            styles.primaryButton,
            { backgroundColor: colors.accent },
            isSubmitting && { opacity: 0.7 },
          ]}
          onPress={handleConfirm}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Simpan Pesanan ke Cloud</Text>
            </>
          )}
        </Pressable>
      ) : (
        <>
          <Pressable
            style={[styles.primaryButton, { backgroundColor: colors.accent }]}
            onPress={() => router.replace("/my-bookings" as any)}
          >
            <Ionicons name="receipt-outline" size={20} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Lihat Daftar Pesanan Saya</Text>
          </Pressable>

          <Pressable
            style={[
              styles.secondaryButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => router.replace("/")}
          >
            <Ionicons name="home-outline" size={20} color={colors.text} />
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              Kembali ke Beranda
            </Text>
          </Pressable>
        </>
      )}

      <Pressable
        style={[
          styles.secondaryButton,
          { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 8 },
        ]}
        onPress={() => router.dismiss()}
      >
        <Ionicons name="close-outline" size={20} color={colors.text} />
        <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
          Tutup Modal
        </Text>
      </Pressable>

      {/* MODAL KAMERA EXPO CAMERA */}
      <ComplaintCameraModal
        visible={showCamera}
        onClose={() => setShowCamera(false)}
        onCapture={(uri) => setPhotoUri(uri)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    marginBottom: 18,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: "bold",
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  deviceBtn: {
    marginTop: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  deviceBtnText: {
    fontSize: 13,
    fontWeight: "bold",
  },
  metaCard: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  metaTitle: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 4,
  },
  metaItem: {
    fontSize: 12,
    marginTop: 2,
  },
  metaUri: {
    fontSize: 11,
    marginTop: 4,
  },
  previewImage: {
    width: "100%",
    height: 170,
    borderRadius: 10,
    marginBottom: 8,
  },
  metaActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  removeText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#DC2626",
  },
  successBanner: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  successTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 2,
  },
  successText: {
    fontSize: 12,
  },
  primaryButton: {
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  secondaryButton: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "bold",
  },
});
