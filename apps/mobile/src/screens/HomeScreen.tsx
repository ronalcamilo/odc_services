import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, Text, View, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StatCard } from "./_components/StatCard";
import { relativeTime } from "./_components/relativeTime";

import { Card } from "@/components";
import { usePendingInvitationsQuery, useRolesQuery, useUsersQuery } from "@/graphql/__generated__";
import { queryClient } from "@/lib/queryClient";
import { fontSize, getColors, spacing } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth";

export default function HomeScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = useMemo(() => getColors(scheme), [scheme]);
  const user = useAuthStore((s) => s.user);
  const [refreshing, setRefreshing] = useState(false);

  const usersQ = useUsersQuery({ filter: undefined, page: 1, limit: 1 });
  const rolesQ = useRolesQuery();
  const invitationsQ = usePendingInvitationsQuery();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["Users"] }),
        queryClient.invalidateQueries({ queryKey: ["Roles"] }),
        queryClient.invalidateQueries({ queryKey: ["PendingInvitations"] }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const greeting = user?.firstName ?? user?.email ?? "there";
  const totalUsers = usersQ.data?.users.total;
  const totalRoles = rolesQ.data?.roles.length;
  const recentInvites = invitationsQ.data?.pendingInvitations.slice(0, 3) ?? [];
  const totalPending = invitationsQ.data?.pendingInvitations.length;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text
          style={{
            color: colors.foreground,
            fontSize: fontSize.xl,
            fontWeight: "700",
            marginBottom: spacing.md,
          }}
          accessibilityRole="header"
        >
          {`Hello, ${greeting}`}
        </Text>

        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <StatCard
            label="Total users"
            value={totalUsers !== undefined ? String(totalUsers) : "—"}
            loading={usersQ.isLoading}
          />
          <StatCard
            label="Pending invitations"
            value={totalPending !== undefined ? String(totalPending) : "—"}
            loading={invitationsQ.isLoading}
          />
        </View>
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <StatCard
            label="Roles"
            value={totalRoles !== undefined ? String(totalRoles) : "—"}
            loading={rolesQ.isLoading}
          />
          <View style={{ flex: 1 }} />
        </View>

        <Card title="Recent invitations">
          {invitationsQ.isLoading ? (
            <Text style={{ color: colors.mutedForeground, fontSize: fontSize.sm }}>Loading...</Text>
          ) : recentInvites.length === 0 ? (
            <Text style={{ color: colors.mutedForeground, fontSize: fontSize.sm }}>
              No pending invitations.
            </Text>
          ) : (
            recentInvites.map((inv) => {
              const expiresMs = Date.parse(inv.expiresAt);
              const expiresLabel = Number.isNaN(expiresMs)
                ? inv.expiresAt
                : relativeTime(expiresMs);
              return (
                <View
                  key={inv.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: spacing.sm,
                    gap: spacing.sm,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: colors.foreground,
                        fontSize: fontSize.base,
                        fontWeight: "600",
                      }}
                      numberOfLines={1}
                    >
                      {inv.email}
                    </Text>
                    <Text
                      style={{
                        color: colors.mutedForeground,
                        fontSize: fontSize.sm,
                      }}
                      numberOfLines={1}
                    >
                      {inv.roleName}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: colors.mutedForeground,
                      fontSize: fontSize.xs,
                    }}
                  >
                    {expiresLabel}
                  </Text>
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
