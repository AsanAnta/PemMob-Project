import React, { useRef, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { CameraView, CameraType, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";
import { triggerLightHaptic, triggerSuccessHaptic } from "../utils/haptics";

interface ComplaintCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (uri: string) => void;
}

/**
 * Modal Kamera untuk memotret kondisi keluhan/kerusakan (Modul 5: expo-camera)
 * Hanya merender <CameraView /> saat modal aktif agar kamera terlepas aman saat ditutup.
 */
export default function ComplaintCameraModal({
  visible,
  onClose,
  onCapture,
}: ComplaintCameraModalProps) {
  const { colors } = useTheme();
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const toggleCameraFacing = () => {
    triggerLightHaptic();
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current || isCapturing) return;
    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });
      if (photo?.uri) {
        await triggerSuccessHaptic();
        onCapture(photo.uri);
        onClose();
      }
    } catch (err: any) {
      const msg = err?.message || "Gagal mengambil foto dari kamera.";
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Kamera Gagal", msg);
      }
    } finally {
      setIsCapturing(false);
    }
  };

  const renderCameraBody = () => {
    if (!permission) {
      return (
        <View style={[styles.centerBox, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.statusText, { color: colors.muted }]}>
            Memeriksa izin kamera...
          </Text>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={[styles.centerBox, { backgroundColor: colors.background }]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.serviceBg }]}>
            <Ionicons name="camera-outline" size={40} color={colors.accent} />
          </View>
          <Text style={[styles.permTitle, { color: colors.text }]}>
            Izin Kamera Diperlukan
          </Text>
          <Text style={[styles.permSubtitle, { color: colors.muted }]}>
            Izinkan aplikasi mengakses kamera untuk memotret bagian rumah yang perlu diperbaiki tukang.
          </Text>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            onPress={requestPermission}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Izinkan Kamera</Text>
          </Pressable>
          <Pressable
            style={[
              styles.secondaryBtn,
              { borderColor: colors.border, backgroundColor: colors.surface },
            ]}
            onPress={onClose}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
              Tutup
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.cameraWrapper}>
        <CameraView ref={cameraRef} style={styles.camera} facing={facing} />

        {/* Header Overlay */}
        <View style={styles.topOverlay}>
          <Pressable style={styles.iconOverlayBtn} onPress={onClose}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.overlayTitle}>Foto Kondisi Keluhan</Text>
          <Pressable style={styles.iconOverlayBtn} onPress={toggleCameraFacing}>
            <Ionicons name="camera-reverse-outline" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Bottom Shutter Controls */}
        <View style={styles.bottomOverlay}>
          <Pressable
            style={styles.flipPillBtn}
            onPress={toggleCameraFacing}
          >
            <Ionicons name="sync-outline" size={18} color="#FFFFFF" />
            <Text style={styles.flipPillText}>
              {facing === "back" ? "Belakang" : "Depan"}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.shutterBtn, isCapturing && { opacity: 0.6 }]}
            onPress={handleTakePhoto}
            disabled={isCapturing}
          >
            {isCapturing ? (
              <ActivityIndicator color="#111" size="small" />
            ) : (
              <View style={styles.shutterInner} />
            )}
          </Pressable>

          <View style={{ width: 88 }} />
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      {visible ? renderCameraBody() : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  cameraWrapper: {
    flex: 1,
    backgroundColor: "#000000",
  },
  camera: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  statusText: {
    marginTop: 12,
    fontSize: 14,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
    textAlign: "center",
  },
  permSubtitle: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  primaryBtn: {
    width: "100%",
    height: 48,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 10,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  secondaryBtn: {
    width: "100%",
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
  },
  topOverlay: {
    position: "absolute",
    top: 48,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  overlayTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowRadius: 6,
  },
  iconOverlayBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomOverlay: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  flipPillBtn: {
    width: 88,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  flipPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  shutterBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.45)",
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#111111",
  },
});
