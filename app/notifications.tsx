import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "../contexts/ThemeContext";
import { supabase } from "../services/supabase";
import {
  InboxNotification,
  markAllInboxRead,
  markInboxRead,
  NotificationStatusType,
  subscribeInbox,
  syncInboxWithBookings,
} from "../services/notificationService";
import { triggerLightHaptic } from "../utils/haptics";

type FilterTab = "all" | "order" | "info";

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusVisual(statusType: NotificationStatusType) {
  switch (statusType) {
    case "created":
      return {
        icon: "receipt-outline" as const,
        bg: "#FFF7ED",
        color: "#EA580C",
        tag: "Pesanan Dibuat",
      };
    case "ontheway":
      return {
        icon: "bicycle-outline" as const,
        bg: "#EFF6FF",
        color: "#2563EB",
        tag: "Dalam Perjalanan",
      };
    case "completed":
      return {
        icon: "checkmark-done-circle-outline" as const,
        bg: "#ECFDF5",
        color: "#059669",
        tag: "Selesai",
      };
    case "cancelled":
      return {
        icon: "close-circle-outline" as const,
        bg: "#FEF2F2",
        color: "#DC2626",
        tag: "Dibatalkan",
      };
    case "promo":
    default:
      return {
        icon: "megaphone-outline" as const,
        bg: "#F5F3FF",
        color: "#7C3AED",
        tag: "Info Tukang In",
      };
  }
}

export default function NotificationsInboxScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [items, setItems] = useState<InboxNotification[]>([]);
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const syncFromOrders = useCallback(async () => {
    try {
      const { data } = await supabase
        .from("bookings")
        .select("id, worker_name, paket, address, status, created_at")
        .order("created_at", { ascending: false })
        .limit(20);

      if (data) {
        await syncInboxWithBookings(data);
      }
    } catch {
      // Tetap tampilkan pesan lokal jika offline
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeInbox((nextItems) => {
      setItems(nextItems);
    });
    void syncFromOrders();
    return unsubscribe;
  }, [syncFromOrders]);

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (filterTab === "all") return items;
    return items.filter((item) => item.category === filterTab);
  }, [filterTab, items]);

  const handleOpenItem = async (item: InboxNotification) => {
    triggerLightHaptic();
    await markInboxRead(item.id);
    router.push((item.targetScreen || "/my-bookings") as any);
  };

  const handleMarkAllRead = async () => {
    triggerLightHaptic();
    await markAllInboxRead();
  };

  const renderItem = ({ item }: { item: InboxNotification }) => {
    const visual = getStatusVisual(item.statusType);

    return (
      <Pressable
        style={[
          styles.messageCard,
          {
            backgroundColor: item.read ? colors.surface : colors.serviceBg,
            borderColor: item.read ? colors.border : colors.accent,
          },
        ]}
        onPress={() => handleOpenItem(item)}
      >
        <View style={[styles.iconCircle, { backgroundColor: visual.bg }]}>
          <Ionicons name={visual.icon} size={22} color={visual.color} />
        </View>

        <View style={styles.messageContent}>
          <View style={styles.messageHeaderRow}>
            <View style={[styles.tagPill, { backgroundColor: visual.bg }]}>
              <Text style={[styles.tagText, { color: visual.color }]}>
                {visual.tag}
              </Text>
            </View>
            <View style={styles.timeRow}>
              <Text style={[styles.timeText, { color: colors.muted }]}>
                {formatRelativeTime(item.createdAt)}
              </Text>
              {!item.read && (
                <View
                  style={[styles.unreadDot, { backgroundColor: colors.accent }]}
                />
              )}
            </View>
          </View>

          <Text
            style={[
              styles.messageTitle,
              { color: colors.text, fontWeight: item.read ? "600" : "bold" },
            ]}
          >
            {item.title}
          </Text>
          <Text
            style={[styles.messageBody, { color: colors.muted }]}
            numberOfLines={3}
          >
            {item.body}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["bottom"]}
    >
      {/* BAR FILTER & TANDAI DIBACA */}
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <View style={styles.tabsRow}>
          {(
            [
              { key: "all", label: "Semua" },
              { key: "order", label: "Pesanan" },
              { key: "info", label: "Info" },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: active ? colors.accent : colors.surface,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerLightHaptic();
                  setFilterTab(tab.key);
                }}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    { color: active ? "#FFFFFF" : colors.text },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {unreadCount > 0 && (
          <Pressable onPress={handleMarkAllRead}>
            <Text style={[styles.markAllText, { color: colors.accent }]}>
              Tandai Dibaca
            </Text>
          </Pressable>
        )}
      </View>

      {loading && items.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Memuat pesan notifikasi...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void syncFromOrders();
              }}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons
                name="mail-open-outline"
                size={48}
                color={colors.muted}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Belum Ada Notifikasi
              </Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                Pemberitahuan status pesanan seperti dibuat, tukang di jalan,
                dan selesai akan muncul di sini.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  tabsRow: {
    flexDirection: "row",
    gap: 8,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  tabChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  markAllText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  messageCard: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  messageContent: {
    flex: 1,
  },
  messageHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 10,
    fontWeight: "700",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timeText: {
    fontSize: 11,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  messageTitle: {
    fontSize: 14,
    marginBottom: 4,
  },
  messageBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  centerState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
});
