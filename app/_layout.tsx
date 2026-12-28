import React, { useCallback, useEffect, useRef } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View, ActivityIndicator, Platform, StyleSheet } from "react-native";
import * as Notifications from "expo-notifications";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import {
  addInboxNotification,
  configureForegroundNotifications,
} from "../services/notificationService";

configureForegroundNotifications();

function RootNavigator() {
  const { isDark, colors } = useTheme();
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const pendingScreenRef = useRef<string | null>(null);
  const lastHandledIdRef = useRef<string | null>(null);
  const authStateRef = useRef({ isLoading, session });

  useEffect(() => {
    authStateRef.current = { isLoading, session };
  }, [isLoading, session]);

  // CODELAB 3: TACTICAL PAYLOAD DISPATCHER (Deep Linking dari Notifikasi)
  const routeToMissionScreen = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;

      const notifId = response.notification?.request?.identifier;
      if (notifId && lastHandledIdRef.current === notifId) {
        return;
      }
      if (notifId) {
        lastHandledIdRef.current = notifId;
      }

      const data = response.notification?.request?.content?.data;
      const targetScreen =
        typeof data?.screen === "string" && data.screen.trim().length > 0
          ? data.screen.trim()
          : "/";

      const currentAuth = authStateRef.current;
      if (currentAuth.isLoading || !currentAuth.session) {
        pendingScreenRef.current = targetScreen;
        return;
      }

      try {
        router.push(targetScreen as any);
      } catch (err) {
        console.warn("Gagal mengarahkan rute notifikasi:", err);
      }
    },
    [router]
  );

  // ROUTE GUARD (CODELAB 4)
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = (segments[0] as string) === "(auth)";

    if (!session && !inAuthGroup) {
      // Pengguna belum login dialihkan ke layar Login
      router.replace("/(auth)/login" as any);
    } else if (session && inAuthGroup) {
      // Pengguna yang sudah login diarahkan ke Katalog Utama
      router.replace("/");
    } else if (session && pendingScreenRef.current) {
      const target = pendingScreenRef.current;
      pendingScreenRef.current = null;
      router.push(target as any);
    }
  }, [session, isLoading, segments, router]);

  // NOTIFICATION LIFECYCLE LISTENERS (MODUL 6 — CODELAB 3)
  useEffect(() => {
    if (Platform.OS === "web") return;

    // 1. Cold Start Handler (App dibuka dari kondisi mati lewat ketukan notifikasi)
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        routeToMissionScreen(response);
      }
    });

    // 2. Foreground Listener (Notifikasi diterima saat app aktif)
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        const content = notification.request.content;
        const data = content.data;
        const target =
          typeof data?.screen === "string" && data.screen.trim().length > 0
            ? data.screen.trim()
            : "/my-bookings";

        void addInboxNotification({
          id: `live-${notification.request.identifier}`,
          title: content.title || "Pemberitahuan Tukang In",
          body: content.body || "Ada pembaruan baru untuk layanan Anda.",
          category: target === "/my-bookings" ? "order" : "info",
          statusType: target === "/my-bookings" ? "ontheway" : "promo",
          targetScreen: target,
        });
      }
    );

    // 3. Response Listener (Pengguna mengetuk notifikasi di system tray)
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        routeToMissionScreen(response);
      });

    // 4. Cleanup listener saat unmount
    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [routeToMissionScreen]);

  // Loading Splash Screen saat inisialisasi sesi dari Hardware Vault
  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontWeight: "bold",
          },
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen
          name="(auth)/login"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="(auth)/register"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="index"
          options={{ title: "Tukang On-Demand" }}
        />
        <Stack.Screen
          name="settings"
          options={{ title: "Profil & Pengaturan" }}
        />
        <Stack.Screen
          name="worker/[id]"
          options={{ title: "Detail Tukang" }}
        />
        <Stack.Screen
          name="booking"
          options={{
            title: "Pemesanan Jasa",
            presentation: "modal",
          }}
        />
        <Stack.Screen
          name="my-bookings"
          options={{ title: "Pesanan Saya" }}
        />
        <Stack.Screen
          name="notifications"
          options={{ title: "Notifikasi" }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
