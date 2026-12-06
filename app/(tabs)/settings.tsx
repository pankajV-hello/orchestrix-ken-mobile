import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { getUser, clearToken, KenUser } from "../../lib/api";
import { colors, spacing, radius, font } from "../../lib/theme";

export default function Settings() {
  const router = useRouter();
  const [user, setUser] = useState<KenUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => { getUser().then(setUser); }, []);

  async function handleLogout() {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          await clearToken();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Text style={s.title}>Settings</Text>

      {/* Profile card */}
      <View style={s.profileCard}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{(user?.user_name ?? "P")[0].toUpperCase()}</Text>
        </View>
        <View style={s.profileInfo}>
          <Text style={s.profileName}>{user?.user_name ?? "—"}</Text>
          <Text style={s.profileRole}>{user?.user_role?.replace(/_/g, " ") ?? "—"}</Text>
          <Text style={s.profileOrg}>{user?.org_name ?? "—"}</Text>
        </View>
      </View>

      {/* Info rows */}
      <View style={s.section}>
        <InfoRow label="Organisation" value={user?.org_name ?? "—"} />
        <InfoRow label="Org slug" value={user?.org_slug ?? "—"} />
        <InfoRow label="Role" value={user?.user_role?.replace(/_/g, " ") ?? "—"} />
        {user?.is_superadmin && <InfoRow label="Access" value="Founder / Superadmin" highlight />}
      </View>

      {/* App info */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>App</Text>
        <InfoRow label="Version" value="1.0.0" />
        <InfoRow label="API" value="orchestrixpmo.com" />
        <InfoRow label="KEN Model" value="Claude (Anthropic)" />
      </View>

      {/* KEN info */}
      <View style={s.kenInfo}>
        <Text style={s.kenTitle}>🤖 KEN — Knowledge-driven Execution Navigator</Text>
        <Text style={s.kenSub}>6 specialist AI agents grounded in PMBOK® 7 & 8. Every output requires your review before delivery.</Text>
      </View>

      {/* Home Automation */}
      <TouchableOpacity style={s.homeBtn} onPress={() => router.push("/(home)/overview")} activeOpacity={0.8}>
        <Text style={s.homeBtnText}>🏠  OrchestriX Home Dashboard →</Text>
      </TouchableOpacity>

      {/* Sign out */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} disabled={loggingOut}>
        {loggingOut
          ? <ActivityIndicator color={colors.danger} />
          : <Text style={s.logoutText}>Sign out</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, highlight && { color: colors.primary }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingTop: 60, gap: spacing.md, paddingBottom: spacing.xl },
  title: { fontSize: font["2xl"], fontWeight: "800", color: colors.text },
  profileCard: {
    flexDirection: "row", backgroundColor: "#fff", borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", gap: spacing.md,
  },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: font.xl, fontWeight: "800" },
  profileInfo: { flex: 1 },
  profileName: { fontSize: font.md, fontWeight: "700", color: colors.text },
  profileRole: { fontSize: font.sm, color: colors.textMid, marginTop: 2, textTransform: "capitalize" },
  profileOrg: { fontSize: font.sm, color: colors.textLight, marginTop: 1 },
  section: {
    backgroundColor: "#fff", borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, overflow: "hidden",
  },
  sectionLabel: { fontSize: 12, fontWeight: "700", color: colors.textLight, paddingHorizontal: spacing.md, paddingTop: spacing.md, textTransform: "uppercase", letterSpacing: 0.8 },
  infoRow: {
    flexDirection: "row", justifyContent: "space-between",
    padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  infoLabel: { fontSize: font.sm, color: colors.textLight },
  infoValue: { fontSize: font.sm, color: colors.text, fontWeight: "600" },
  kenInfo: {
    backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: "#a5f3fc",
  },
  kenTitle: { fontSize: font.sm, fontWeight: "700", color: colors.primaryDark },
  kenSub: { fontSize: 12, color: colors.primaryDark, marginTop: 4, lineHeight: 18 },
  homeBtn: {
    backgroundColor: "#0f172a", borderRadius: radius.md, padding: spacing.md,
    alignItems: "center", borderWidth: 1, borderColor: "#0891b2",
  },
  homeBtnText: { fontSize: font.base, fontWeight: "700", color: "#38bdf8" },
  logoutBtn: {
    backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md,
    alignItems: "center", borderWidth: 1, borderColor: "#fecaca",
  },
  logoutText: { fontSize: font.base, fontWeight: "700", color: colors.danger },
});
