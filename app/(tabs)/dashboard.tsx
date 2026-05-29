import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { getDashboard, getUser, clearToken, KenUser } from "../../lib/api";
import { colors, spacing, radius, font } from "../../lib/theme";

interface Stats {
  total_projects: number;
  active_projects: number;
  pending_reviews: number;
  agents_online: number;
  artefacts_this_week: number;
  red_projects: number;
  amber_projects: number;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<KenUser | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      const [u, s] = await Promise.all([getUser(), getDashboard()]);
      setUser(u);
      setStats(s);
    } catch (e: unknown) {
      if (e instanceof Error && e.message === "UNAUTHORISED") {
        router.replace("/(auth)/login");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{greeting}, {user?.user_name?.split(" ")[0] ?? "PM"} 👋</Text>
          <Text style={s.orgName}>{user?.org_name}</Text>
        </View>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{(user?.user_name ?? "P")[0].toUpperCase()}</Text>
        </View>
      </View>

      {/* Stat cards */}
      <View style={s.grid}>
        <StatCard label="Active Projects" value={stats?.active_projects ?? 0} color={colors.primary} />
        <StatCard
          label="Pending Reviews"
          value={stats?.pending_reviews ?? 0}
          color={stats?.pending_reviews ? colors.warning : colors.success}
          onPress={() => router.push("/(tabs)/reviews")}
        />
        <StatCard label="KEN Agents" value={`${stats?.agents_online ?? 0}/6`} color={colors.success} />
        <StatCard label="Artefacts (7d)" value={stats?.artefacts_this_week ?? 0} color={colors.textMid} />
      </View>

      {/* RAG summary */}
      {stats && (stats.red_projects > 0 || stats.amber_projects > 0) && (
        <View style={s.ragBanner}>
          <Text style={s.ragTitle}>⚠️  Projects needing attention</Text>
          <View style={s.ragRow}>
            {stats.red_projects > 0 && (
              <View style={[s.ragChip, { backgroundColor: "#fee2e2" }]}>
                <Text style={[s.ragChipText, { color: "#991b1b" }]}>🔴 {stats.red_projects} Red</Text>
              </View>
            )}
            {stats.amber_projects > 0 && (
              <View style={[s.ragChip, { backgroundColor: "#fef3c7" }]}>
                <Text style={[s.ragChipText, { color: "#92400e" }]}>🟡 {stats.amber_projects} Amber</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Quick actions */}
      <Text style={s.sectionTitle}>Quick actions</Text>
      <View style={s.actions}>
        <QuickAction emoji="📁" label="My Projects" onPress={() => router.push("/(tabs)/projects")} />
        <QuickAction emoji="🤖" label="Ask KEN" onPress={() => router.push("/(tabs)/chat")} />
        <QuickAction emoji="✅" label="Review Queue" onPress={() => router.push("/(tabs)/reviews")} />
      </View>

      {/* KEN branding */}
      <View style={s.kenBrand}>
        <Text style={s.kenTitle}>🤖 KEN is online</Text>
        <Text style={s.kenSub}>6 specialist agents ready — RAID · Schedule · Comms · Document · Finance · Quality</Text>
      </View>
    </ScrollView>
  );
}

function StatCard({ label, value, color, onPress }: { label: string; value: number | string; color: string; onPress?: () => void }) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper style={s.statCard} onPress={onPress} activeOpacity={0.8}>
      <Text style={[s.statValue, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </Wrapper>
  );
}

function QuickAction({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.actionCard} onPress={onPress} activeOpacity={0.8}>
      <Text style={s.actionEmoji}>{emoji}</Text>
      <Text style={s.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingTop: 60, gap: spacing.md },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  greeting: { fontSize: font.lg, fontWeight: "700", color: colors.text },
  orgName: { fontSize: font.sm, color: colors.textMid, marginTop: 2 },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: font.md, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  statCard: {
    flex: 1, minWidth: "45%", backgroundColor: "#fff",
    borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  statValue: { fontSize: font["2xl"], fontWeight: "800" },
  statLabel: { fontSize: 12, color: colors.textLight, marginTop: 2, fontWeight: "500" },
  ragBanner: {
    backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: "#fde68a",
  },
  ragTitle: { fontSize: font.base, fontWeight: "600", color: colors.text, marginBottom: spacing.sm },
  ragRow: { flexDirection: "row", gap: spacing.sm },
  ragChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  ragChipText: { fontSize: 13, fontWeight: "600" },
  sectionTitle: { fontSize: font.md, fontWeight: "700", color: colors.text },
  actions: { flexDirection: "row", gap: spacing.sm },
  actionCard: {
    flex: 1, backgroundColor: "#fff", borderRadius: radius.md,
    padding: spacing.md, alignItems: "center", borderWidth: 1, borderColor: colors.border,
  },
  actionEmoji: { fontSize: 24, marginBottom: 6 },
  actionLabel: { fontSize: 12, fontWeight: "600", color: colors.text, textAlign: "center" },
  kenBrand: {
    backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: "#a5f3fc", marginBottom: spacing.lg,
  },
  kenTitle: { fontSize: font.base, fontWeight: "700", color: colors.primaryDark },
  kenSub: { fontSize: 12, color: colors.primaryDark, marginTop: 4, lineHeight: 18 },
});

const { textMid: textMidDefined } = colors;
