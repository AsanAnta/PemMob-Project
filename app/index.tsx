import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import * as Location from "expo-location";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Loading from "../components/Loading";
import { services, Worker } from "../constants/workers";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";
import { fetchAllWorkersApi } from "../services/api";
import { getWorkerWithPromiseChain } from "../services/workerService";
import { subscribeInbox } from "../services/notificationService";
import {
  triggerErrorHaptic,
  triggerLightHaptic,
  triggerSuccessHaptic,
} from "../utils/haptics";

export default function Index() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const { user, isAdmin } = useAuth();

  // State untuk Data Asynchronous (Modul 3)
  const [workerList, setWorkerList] = useState<Worker[]>([]);
  const [isLoadingWorkers, setIsLoadingWorkers] = useState<boolean>(true);
  const [asyncStatusText, setAsyncStatusText] = useState<string>("");

  // State dari Modul 2
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [filterInfo, setFilterInfo] = useState<string>(
    "Menampilkan semua tukang rekomendasi"
  );

  // State untuk Lokasi GPS Perangkat (Modul 5: expo-location)
  const [userLocationLabel, setUserLocationLabel] = useState<string>("Jakarta Selatan");
  const [gpsLocation, setGpsLocation] = useState<Location.LocationObject | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);

  useEffect(() => {
    const unsubscribe = subscribeInbox((items) => {
      setUnreadNotifCount(items.filter((item) => !item.read).length);
    });
    return unsubscribe;
  }, []);

  const searchInputRef = useRef<any>(null);

  const handleDetectLocation = async () => {
    await triggerLightHaptic();
    setIsDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        await triggerErrorHaptic();
        const msg = "Izin akses lokasi ditolak.";
        if (Platform.OS === "web") {
          window.alert(msg);
        } else {
          Alert.alert("Permission Denied", msg);
        }
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setGpsLocation(currentLocation);

      try {
        const placemarks = await Location.reverseGeocodeAsync({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        });
        if (placemarks.length > 0) {
          const p = placemarks[0];
          const label = [p.district, p.city || p.subregion]
            .filter(Boolean)
            .join(", ");
          if (label) {
            setUserLocationLabel(label);
            await triggerSuccessHaptic();
            return;
          }
        }
      } catch {
        // Gunakan koordinat GPS jika reverse geocoding tidak tersedia
      }

      setUserLocationLabel(
        `${currentLocation.coords.latitude.toFixed(4)}, ${currentLocation.coords.longitude.toFixed(4)}`
      );
      await triggerSuccessHaptic();
    } catch (err: any) {
      await triggerErrorHaptic();
      const msg = err?.message || "Gagal mendapatkan lokasi GPS.";
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Lokasi Gagal", msg);
      }
    } finally {
      setIsDetectingGps(false);
    }
  };

  /**
   * Mengambil data tukang secara asynchronous dari API server
   * Mendemonstrasikan async/await & simulasi delay
   */
  const loadWorkersFromApi = async () => {
    setIsLoadingWorkers(true);
    setAsyncStatusText("Sedang mengambil data dari API (Simulasi Delay)...");
    try {
      const data = await fetchAllWorkersApi();
      setWorkerList(data);
      setAsyncStatusText("Data berhasil dimuat dari Async API!");
    } catch {
      setAsyncStatusText("Gagal memuat data dari API.");
    } finally {
      setIsLoadingWorkers(false);
    }
  };

  useEffect(() => {
    loadWorkersFromApi();
  }, []);

  /**
   * Demonstrasi Pola Promise Chaining (.then, .catch, .finally)
   * Memenuhi kriteria: "Menggunakan fungsi .then(), .resolve(), dan .reject()"
   */
  const handleQuickDemoPromiseChain = () => {
    setAsyncStatusText("Mencari tukang ID '1' via .then() chain...");
    getWorkerWithPromiseChain(
      "1",
      (foundWorker) => {
        setAsyncStatusText(`Sukses (.then): Ditemukan ${foundWorker.name}!`);
        // Berpindah ke detail halaman tukang
        setTimeout(() => {
          router.push({
            pathname: "/worker/[id]",
            params: { id: foundWorker.id },
          });
        }, 600);
      },
      (error) => {
        setAsyncStatusText(`Gagal (.catch): ${error.message}`);
      }
    );
  };

  const filteredWorkers = useMemo(() => {
    return workerList.filter((worker) => {
      const matchesCategory =
        selectedCategory === "Semua" || worker.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        query === "" ||
        worker.name.toLowerCase().includes(query) ||
        worker.job.toLowerCase().includes(query);

      return matchesCategory && matchesQuery;
    });
  }, [workerList, selectedCategory, searchQuery]);

  useEffect(() => {
    if (selectedCategory === "Semua" && searchQuery.trim() === "") {
      setFilterInfo("Menampilkan semua tukang rekomendasi");
    } else {
      setFilterInfo(
        `Ditemukan ${filteredWorkers.length} tukang (Kategori: ${selectedCategory})`
      );
    }
  }, [selectedCategory, searchQuery, filteredWorkers.length]);

  const handleSelectService = (serviceName: string) => {
    triggerLightHaptic();
    setSelectedCategory((prev) =>
      prev === serviceName ? "Semua" : serviceName
    );
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={[styles.locationLabel, { color: colors.muted }]}>
            Halo, {user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "Pelanggan"}! 👋 • {isAdmin ? "Admin / Mitra" : "Pelanggan"}
          </Text>

          <Pressable style={styles.locationRow} onPress={handleDetectLocation}>
            {isDetectingGps ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons name="location" size={16} color={colors.accent} />
            )}
            <Text
              style={[styles.locationText, { color: colors.text, flexShrink: 1 }]}
              numberOfLines={1}
            >
              {userLocationLabel}
            </Text>
            <View style={[styles.gpsPill, { backgroundColor: colors.serviceBg }]}>
              <Text style={[styles.gpsPillText, { color: colors.accent }]}>
                {gpsLocation ? "GPS Aktif" : "Cek GPS"}
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.headerActions}>
          {/* Tombol Pesanan Saya (Modul 4 Cloud Database) */}
          <Pressable
            style={[
              styles.notificationButton,
              {
                backgroundColor: colors.search,
                borderColor: colors.border,
              },
            ]}
            onPress={() => router.push("/my-bookings" as any)}
          >
            <Ionicons
              name="receipt-outline"
              size={21}
              color={colors.accent}
            />
          </Pressable>

          {/* Tombol Refresh Async API */}
          <Pressable
            style={[
              styles.notificationButton,
              {
                backgroundColor: colors.search,
                borderColor: colors.border,
              },
            ]}
            onPress={loadWorkersFromApi}
          >
            <Ionicons
              name="refresh-outline"
              size={21}
              color={colors.accent}
            />
          </Pressable>

          {/* Tombol Profil & Pengaturan */}
          <Pressable
            style={[
              styles.notificationButton,
              {
                backgroundColor: colors.search,
                borderColor: colors.border,
              },
            ]}
            onPress={() => router.push("/settings")}
          >
            <Ionicons
              name="person-outline"
              size={21}
              color={colors.accent}
            />
          </Pressable>

          {/* Tombol Notifikasi / Pesan Masuk */}
          <Pressable
            style={[
              styles.notificationButton,
              {
                backgroundColor: colors.search,
                borderColor: colors.border,
              },
            ]}
            onPress={() => router.push("/notifications" as any)}
          >
            <Ionicons
              name="notifications-outline"
              size={21}
              color={colors.accent}
            />
            {unreadNotifCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>
                  {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Banner Status Modul 3 Asynchronous API */}
      <View
        style={[
          styles.apiStatusBar,
          { backgroundColor: colors.serviceBg, borderColor: colors.border },
        ]}
      >
        <Ionicons name="cloud-done-outline" size={18} color={colors.accent} />
        <Text style={[styles.apiStatusText, { color: colors.text }]}>
          {asyncStatusText !== ""
            ? asyncStatusText
            : "Modul 3: Async API & Promise Aktif"}
        </Text>
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: colors.search,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons name="search-outline" size={20} color={colors.muted} />

        <TextInput
          ref={searchInputRef}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Cari layanan atau keahlian..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />

        {searchQuery !== "" && (
          <Pressable onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {/* Services */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Layanan Kami
      </Text>

      <View style={styles.serviceGrid}>
        {services.map((service) => {
          const isSelected = selectedCategory === service.name;
          return (
            <Pressable
              key={service.name}
              style={styles.serviceItem}
              onPress={() => handleSelectService(service.name)}
            >
              <View
                style={[
                  styles.serviceIcon,
                  {
                    backgroundColor: isSelected
                      ? colors.accent
                      : colors.serviceBg,
                  },
                ]}
              >
                <Ionicons
                  name={service.icon}
                  size={28}
                  color={isSelected ? "#FFFFFF" : colors.accent}
                />
              </View>

              <Text
                style={[
                  styles.serviceText,
                  {
                    color: isSelected ? colors.accent : colors.text,
                    fontWeight: isSelected ? "bold" : "normal",
                  },
                ]}
              >
                {service.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Workers Header */}
      <View style={styles.workerHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Tukang Rekomendasi
        </Text>

        <Pressable
          onPress={() => {
            setSelectedCategory("Semua");
            setSearchQuery("");
          }}
        >
          <Text style={[styles.seeAll, { color: colors.accent }]}>
            Lihat Semua
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.filterInfoText, { color: colors.muted }]}>
        {filterInfo}
      </Text>

      {/* Indikator Loading Asynchronous saat memuat daftar tukang */}
      {isLoadingWorkers ? (
        <Loading message="Mengambil data tukang dari server (Simulasi Delay)..." />
      ) : (
        filteredWorkers.map((worker) => (
          <Pressable
            key={worker.id}
            style={[
              styles.workerCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() =>
              router.push({
                pathname: "/worker/[id]",
                params: { id: worker.id },
              })
            }
          >
            <View
              style={[styles.workerAvatar, { backgroundColor: colors.accent }]}
            >
              <Ionicons name="person" size={28} color="white" />
            </View>

            <View style={styles.workerInfo}>
              <Text style={[styles.workerName, { color: colors.text }]}>
                {worker.name}
              </Text>

              <Text style={[styles.workerJob, { color: colors.muted }]}>
                {worker.job}
              </Text>

              <View style={styles.workerBottom}>
                <View style={styles.rating}>
                  <Ionicons name="star" size={15} color={colors.rating} />
                  <Text style={[styles.ratingText, { color: colors.muted }]}>
                    {worker.rating}
                  </Text>
                </View>

                <Text style={[styles.price, { color: colors.accent }]}>
                  {worker.price}
                </Text>
              </View>
            </View>
          </Pressable>
        ))
      )}

      {/* Tombol Demo Promise Chain (.then) */}
      <Pressable
        style={[
          styles.demoChainButton,
          { backgroundColor: colors.surface, borderColor: colors.accent },
        ]}
        onPress={handleQuickDemoPromiseChain}
      >
        <Ionicons name="link-outline" size={18} color={colors.accent} />
        <Text style={[styles.demoChainButtonText, { color: colors.accent }]}>
          Uji Demo: Promise Chain (.then() / .catch())
        </Text>
      </Pressable>

      {/* Tombol Cari Tukang */}
      <Pressable
        style={[styles.mainButton, { backgroundColor: colors.accent }]}
        onPress={() => {
          if (filteredWorkers.length > 0) {
            router.push({
              pathname: "/worker/[id]",
              params: { id: filteredWorkers[0].id },
            });
          } else {
            searchInputRef.current?.focus();
          }
        }}
      >
        <Ionicons name="search" size={20} color="white" />
        <Text style={styles.mainButtonText}>Cari Tukang</Text>
      </Pressable>

      {/* Link Navigation */}
      <Link
        href="/settings"
        style={[styles.settingsLink, { color: colors.muted }]}
      >
        Buka Pengaturan Tema ({isDark ? "Mode Gelap" : "Mode Terang"})
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  locationLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  locationText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  gpsPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  gpsPillText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EA580C",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  unreadBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  apiStatusBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  apiStatusText: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  searchContainer: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 15,
    marginBottom: 24,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 16,
  },
  serviceGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 28,
  },
  serviceItem: {
    alignItems: "center",
    width: "23%",
  },
  serviceIcon: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  serviceText: {
    fontSize: 12,
    textAlign: "center",
  },
  workerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  seeAll: {
    fontWeight: "bold",
    fontSize: 13,
  },
  filterInfoText: {
    fontSize: 12,
    marginBottom: 14,
  },
  workerCard: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
  },
  workerAvatar: {
    width: 55,
    height: 55,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  workerInfo: {
    flex: 1,
  },
  workerName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 3,
  },
  workerJob: {
    fontSize: 13,
    marginBottom: 8,
  },
  workerBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
  },
  price: {
    fontSize: 13,
    fontWeight: "bold",
  },
  demoChainButton: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 6,
    marginBottom: 12,
  },
  demoChainButtonText: {
    fontSize: 13,
    fontWeight: "bold",
  },
  mainButton: {
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  mainButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  settingsLink: {
    textAlign: "center",
    marginTop: 18,
    fontSize: 13,
  },
});
