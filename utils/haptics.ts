import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Helper umpan balik getaran taktil (Expo Haptics)
 * Aman dipanggil di Web maupun perangkat tanpa motor getar.
 */
export async function triggerLightHaptic() {
  if (Platform.OS === "web") return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptics
  }
}

export async function triggerSuccessHaptic() {
  if (Platform.OS === "web") return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptics
  }
}

export async function triggerErrorHaptic() {
  if (Platform.OS === "web") return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptics
  }
}
