import { useEffect, useState } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from "react-native";
import { getArtefacts, reviewArtefact, Artefact } from "../../lib/api";
import { colors, spacing, radius, font } from "../../lib/theme";

export default function Reviews() {
  const [items, setItems] = useState<Artefact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reviewing, setReviewing] = useState<string | null>(null);

  async function load() {
    try {
      const data = await getArtefacts("pending_review");
      setItems(data.items ?? []);
    } catch { /* ignore */ }
    finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleReview(id: string, decision: "approved" | "rejected") {
    Alert.alert(
      decision === "approved" ? "Approve artefact?" : "Reject artefact?",
      "This action will be recorded in the PM review log.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: decision === "approved" ? "Approve ✅" : "Reject ❌",
          style: decision === "rejected" ? "destructive" : "default",
          onPress: async () => {
            setReviewing(id);
            try {
              await reviewArtefact(id, decision);
              setItems(prev => prev.filter(i => i.id !== id));
            } catch (e: unknown) {
              Alert.alert("Error", e instanceof Error ? e.message : "Could not submit review");
            } finally {
              setReviewing(null);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return <View style={s.center}><ActivityIndicator color={colors.primary} size="large" /></View>;
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Review Queue</Text>
        <View style={s.badge}>
          <Text style={s.badgeText}>{items.length}</Text>
        </View>
      </View>
      <Text style={s.sub}>Every KEN output requires PM review before delivery</Text>

      <FlatList
        data={items}
        keyExtractor={i => i.id}
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <View style={s.card}>
            <Text style={s.cardTitle} numberOfLines={2}>{item.title}</Text>
            <View style={s.cardMeta}>
              <Text style={s.agent}>{item.agent}</Text>
              {item.review_priority === "high" && (
                <View style={s.highPill}><Text style={s.highText}>HIGH PRIORITY</Text></View>
              )}
            </View>
            <Text style={s.date}>{new Date(item.created_at).toLocaleDateString("en-AU")}</Text>

            {/* Actions */}
            <View style={s.actions}>
              <TouchableOpacity
                style={[s.btn, s.approveBtn]}
                onPress={() => handleReview(item.id, "approved")}
                disabled={reviewing === item.id}
              >
                {reviewing === item.id
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={s.btnText}>✅ Approve</Text>
                }
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.btn, s.rejectBtn]}
                onPress={() => handleReview(item.id, "rejected")}
                disabled={reviewing === item.id}
              >
                <Text style={[s.btnText, s.rejectText]}>❌ Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyEmoji}>🎉</Text>
            <Text style={s.emptyTitle}>All caught up!</Text>
            <Text style={s.emptySub}>No artefacts pending review</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, paddingTop: 60 },
  title: { fontSize: font.xl, fontWeight: "800", color: colors.text },
  badge: { backgroundColor: colors.warning, borderRadius: radius.full, minWidth: 24, height: 24, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  badgeText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  sub: { fontSize: font.sm, color: colors.textMid, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  list: { padding: spacing.md, gap: spacing.sm },
  card: {
    backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, gap: spacing.sm,
  },
  cardTitle: { fontSize: font.md, fontWeight: "700", color: colors.text },
  cardMeta: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  agent: { fontSize: 12, color: colors.textLight, textTransform: "capitalize", fontWeight: "600" },
  highPill: { backgroundColor: "#fee2e2", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  highText: { fontSize: 10, color: "#991b1b", fontWeight: "700" },
  date: { fontSize: 12, color: colors.textLight },
  actions: { flexDirection: "row", gap: spacing.sm },
  btn: { flex: 1, padding: 10, borderRadius: radius.sm, alignItems: "center" },
  approveBtn: { backgroundColor: colors.success },
  rejectBtn: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#e2e8f0" },
  btnText: { fontSize: font.sm, fontWeight: "700", color: "#fff" },
  rejectText: { color: colors.danger },
  empty: { alignItems: "center", paddingTop: spacing.xl * 2 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: font.xl, fontWeight: "700", color: colors.text, marginTop: spacing.md },
  emptySub: { fontSize: font.base, color: colors.textLight, marginTop: 4 },
});
