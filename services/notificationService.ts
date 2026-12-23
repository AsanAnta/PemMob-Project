import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type NotificationCategory = "order" | "info";
export type NotificationStatusType =
  | "created"
  | "ontheway"
  | "completed"
  | "cancelled"
  | "promo";

export interface InboxNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  statusType: NotificationStatusType;
  createdAt: string;
  read: boolean;
  targetScreen: string;
  bookingId?: string;
}

export interface BookingSummary {
  id: string;
  worker_name: string;
  paket: string;
  address: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  created_at: string;
}

const INBOX_STORAGE_KEY = "tukangin_inbox_notifications_v1";
const DAILY_REMINDER_ID_KEY = "tukangin_daily_reminder_id_v1";

let handlerConfigured = false;
const bookingReminderMap = new Map<string, string>();
let inboxItems: InboxNotification[] = [];
let inboxLoaded = false;
const inboxListeners = new Set<(items: InboxNotification[]) => void>();

const DEFAULT_INBOX_ITEMS: InboxNotification[] = [
  {
    id: "welcome-promo-1",
    title: "Selamat Datang di Tukang In! 🛠️",
    body: "Butuh perbaikan listrik, ledeng, atau renovasi? Pesan tukang terpercaya dan pantau progresnya langsung dari sini.",
    category: "info",
    statusType: "promo",
    createdAt: new Date().toISOString(),
    read: false,
    targetScreen: "/",
  },
];

async function readStorage(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorage(key: string, value: string | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") return;
      if (value === null) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    if (value === null) {
      await SecureStore.deleteItemAsync(key);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  } catch {
    // Abaikan kegagalan storage agar tidak mengganggu alur utama aplikasi
  }
}

function notifyInboxListeners(): void {
  const snapshot = [...inboxItems];
  inboxListeners.forEach((listener) => listener(snapshot));
}

export async function loadInboxNotifications(): Promise<InboxNotification[]> {
  if (!inboxLoaded) {
    const raw = await readStorage(INBOX_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          inboxItems = parsed;
        } else {
          inboxItems = [...DEFAULT_INBOX_ITEMS];
        }
      } catch {
        inboxItems = [...DEFAULT_INBOX_ITEMS];
      }
    } else {
      inboxItems = [...DEFAULT_INBOX_ITEMS];
    }
    inboxLoaded = true;
  }
  return [...inboxItems];
}

export function subscribeInbox(
  listener: (items: InboxNotification[]) => void
): () => void {
  inboxListeners.add(listener);
  void loadInboxNotifications().then((items) => listener(items));
  return () => {
    inboxListeners.delete(listener);
  };
}

export async function addInboxNotification(
  item: Omit<InboxNotification, "createdAt" | "read"> & {
    createdAt?: string;
    read?: boolean;
  }
): Promise<void> {
  await loadInboxNotifications();
  const exists = inboxItems.some((existing) => existing.id === item.id);
  if (exists) return;

  const entry: InboxNotification = {
    ...item,
    createdAt: item.createdAt ?? new Date().toISOString(),
    read: item.read ?? false,
  };

  inboxItems = [entry, ...inboxItems].slice(0, 50);
  await writeStorage(INBOX_STORAGE_KEY, JSON.stringify(inboxItems));
  notifyInboxListeners();
}

export async function markInboxRead(id: string): Promise<void> {
  await loadInboxNotifications();
  let changed = false;
  inboxItems = inboxItems.map((item) => {
    if (item.id === id && !item.read) {
      changed = true;
      return { ...item, read: true };
    }
    return item;
  });

  if (changed) {
    await writeStorage(INBOX_STORAGE_KEY, JSON.stringify(inboxItems));
    notifyInboxListeners();
  }
}

export async function markAllInboxRead(): Promise<void> {
  await loadInboxNotifications();
  inboxItems = inboxItems.map((item) => ({ ...item, read: true }));
  await writeStorage(INBOX_STORAGE_KEY, JSON.stringify(inboxItems));
  notifyInboxListeners();
}

export async function syncInboxWithBookings(
  bookings: BookingSummary[]
): Promise<InboxNotification[]> {
  await loadInboxNotifications();
  let changed = false;

  for (const booking of bookings) {
    const syncId = `booking-${booking.id}-${booking.status}`;
    if (inboxItems.some((item) => item.id === syncId)) continue;

    let title = "Pesanan Berhasil Dibuat ✅";
    let body = `Pesanan jasa ${booking.worker_name} (${booking.paket}) ke ${booking.address} berhasil dibuat dan menunggu konfirmasi tukang.`;
    let statusType: NotificationStatusType = "created";

    if (booking.status === "confirmed") {
      title = "Tukang Sedang Di Perjalanan 🛵";
      body = `${booking.worker_name} telah mengonfirmasi pesanan dan sedang menuju lokasi Anda di ${booking.address}.`;
      statusType = "ontheway";
    } else if (booking.status === "completed") {
      title = "Pesanan Selesai 🎉";
      body = `Pengerjaan oleh ${booking.worker_name} (${booking.paket}) telah selesai. Terima kasih telah menggunakan Tukang In!`;
      statusType = "completed";
    } else if (booking.status === "cancelled") {
      title = "Pesanan Dibatalkan ❌";
      body = `Pesanan jasa ${booking.worker_name} (${booking.paket}) telah dibatalkan.`;
      statusType = "cancelled";
    }

    inboxItems.push({
      id: syncId,
      title,
      body,
      category: "order",
      statusType,
      createdAt: booking.created_at,
      read: false,
      targetScreen: "/my-bookings",
      bookingId: booking.id,
    });
    changed = true;
  }

  if (changed) {
    inboxItems.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    inboxItems = inboxItems.slice(0, 50);
    await writeStorage(INBOX_STORAGE_KEY, JSON.stringify(inboxItems));
    notifyInboxListeners();
  }

  return [...inboxItems];
}

/**
 * Mengonfigurasi handler agar notifikasi tetap tampil saat aplikasi di foreground.
 */
export function configureForegroundNotifications(): void {
  if (handlerConfigured || Platform.OS === "web") {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  handlerConfigured = true;
}

/**
 * Menyiapkan Android Notification Channel ("default") secara aman.
 */
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }

  try {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Notifikasi Tukang In",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#EA580C",
    });
  } catch (error) {
    console.warn("Gagal menyiapkan Android notification channel:", error);
  }
}

/**
 * Memeriksa dan meminta izin notifikasi perangkat.
 */
export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

/**
 * Mengirim notifikasi lokal instan dan menyimpannya ke kotak masuk jika perlu.
 */
export async function sendInstantOrderNotification(
  title: string,
  body: string,
  data: Record<string, unknown> = { screen: "/my-bookings" }
): Promise<string | null> {
  if (Platform.OS === "web") {
    return null;
  }

  configureForegroundNotifications();
  await setupNotificationChannel();

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return null;
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data,
    },
    trigger: null,
  });
}

/**
 * Menjadwalkan notifikasi tertunda (TIME_INTERVAL) dan mengembalikan notificationId.
 */
export async function scheduleDelayedReminder(
  title: string,
  body: string,
  seconds: number,
  data: Record<string, unknown> = { screen: "/my-bookings" },
  bookingId?: string
): Promise<string | null> {
  if (Platform.OS === "web") {
    return null;
  }

  configureForegroundNotifications();
  await setupNotificationChannel();

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return null;
  }

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });

  if (bookingId) {
    bookingReminderMap.set(bookingId, notificationId);
  }

  return notificationId;
}

/**
 * CODELAB 1: Mengaktifkan / menonaktifkan pengingat perawatan rumah harian (09:00).
 */
export async function getDailyReminderEnabled(): Promise<boolean> {
  const savedId = await readStorage(DAILY_REMINDER_ID_KEY);
  return Boolean(savedId);
}

export async function toggleDailyCareReminder(
  enable: boolean,
  hour = 9,
  minute = 0
): Promise<boolean> {
  const existingId = await readStorage(DAILY_REMINDER_ID_KEY);

  if (!enable) {
    if (existingId && Platform.OS !== "web") {
      await Notifications.cancelScheduledNotificationAsync(existingId).catch(
        () => {}
      );
    }
    await writeStorage(DAILY_REMINDER_ID_KEY, null);
    return false;
  }

  if (Platform.OS === "web") {
    await writeStorage(DAILY_REMINDER_ID_KEY, "web-preview");
    return true;
  }

  configureForegroundNotifications();
  await setupNotificationChannel();

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return false;
  }

  if (existingId) {
    await Notifications.cancelScheduledNotificationAsync(existingId).catch(
      () => {}
    );
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "Cek Perawatan Rumah Yuk! 🛠️",
      body: "Periksa kelistrikan, keran air, atau atap rumah dan pesan tukang terpercaya di Tukang In.",
      sound: true,
      data: { screen: "/" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  await writeStorage(DAILY_REMINDER_ID_KEY, id);
  return true;
}

/**
 * CODELAB 2: Membatalkan satu jadwal notifikasi tertentu berdasarkan ID-nya.
 */
export async function cancelSpecificReminder(notificationId: string): Promise<void> {
  if (Platform.OS === "web" || !notificationId) {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Membatalkan pengingat terjadwal milik pesanan tertentu ketika pesanan dibatalkan.
 */
export async function cancelReminderForBooking(bookingId: string): Promise<boolean> {
  const notificationId = bookingReminderMap.get(bookingId);
  if (!notificationId) {
    return false;
  }

  await cancelSpecificReminder(notificationId);
  bookingReminderMap.delete(bookingId);
  return true;
}

/**
 * Mengambil Expo Push Token untuk Remote Push Notification (perangkat fisik + Development Build).
 */
export async function registerForPushNotificationsAsync(): Promise<string> {
  if (Platform.OS === "web") {
    throw new Error(
      "Expo Push Token tidak didukung di browser Web. Jalankan pada perangkat Android/iOS fisik."
    );
  }

  if (!Device.isDevice) {
    throw new Error(
      "Expo Push Token hanya bisa dibuat di perangkat fisik (HP Android/iOS)."
    );
  }

  await setupNotificationChannel();

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    throw new Error("Izin notifikasi ditolak oleh pengguna.");
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const tokenData = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined
  );

  return tokenData.data;
}
