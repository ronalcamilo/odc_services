import { useMemo } from "react";
import { FlatList, Pressable, Text, View, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { relativeTime } from "./_components/relativeTime";

import { Button, EmptyState } from "@/components";
import { fontSize, getColors, spacing } from "@/lib/theme";
import { type Notification, useNotificationsStore } from "@/stores/notifications";

export default function NotificationsScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  const items = useNotificationsStore((s) => s.items);
  const unreadCount = useNotificationsStore((s) => s.unreadCount);
  const markRead = useNotificationsStore((s) => s.markRead);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top", "left", "right"]}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: spacing.md,
        }}
      >
        <Text
          style={{
            color: colors.foreground,
            fontSize: fontSize.xl,
            fontWeight: "700",
          }}
          accessibilityRole="header"
        >
          Notifications
        </Text>
        <Button
          onPress={markAllRead}
          variant="ghost"
          size="sm"
          disabled={unreadCount === 0}
          accessibilityLabel="Mark all notifications as read"
        >
          Mark all read
        </Button>
      </View>

      {items.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You're all caught up. New notifications will appear here."
        />
      ) : (
        <FlatList<Notification>
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => markRead(item.id)}
              accessibilityRole="button"
              accessibilityLabel={`Notification: ${item.title}${item.read ? "" : ", unread"}`}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                  padding: spacing.md,
                  borderBottomWidth: 1,
                  borderColor: colors.border,
                }}
              >
                {!item.read ? (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.primary,
                    }}
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.foreground,
                      fontSize: fontSize.base,
                      fontWeight: "600",
                    }}
                  >
                    {item.title}
                  </Text>
                  {item.body ? (
                    <Text
                      style={{
                        color: colors.mutedForeground,
                        fontSize: fontSize.sm,
                      }}
                    >
                      {item.body}
                    </Text>
                  ) : null}
                </View>
                <Text
                  style={{
                    color: colors.mutedForeground,
                    fontSize: fontSize.xs,
                  }}
                >
                  {relativeTime(item.receivedAt)}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}
