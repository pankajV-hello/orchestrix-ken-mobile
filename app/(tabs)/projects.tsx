import { useEffect, useState } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import { getProjects, Project } from "../../lib/api";
import { colors, spacing, radius, font, ragColor } from "../../lib/theme";

export default function Projects() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [filtered, setFiltered] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      const p = await getProjects();
      setProjects(p);
      setFiltered(p);
    } catch { /* handled by api */ }
    finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(projects.filter(p =>
      p.name.toLowerCase().includes(q) || (p.client_name ?? "").toLowerCase().includes(q)
    ));
  }, [search, projects]);

  if (loading) {
    return <View style={s.center}><ActivityIndicator color={colors.primary} size="large" /></View>;
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Projects</Text>
        <Text style={s.count}>{filtered.length} total</Text>
      </View>

      {/* Search */}
      <View style={s.searchBox}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          placeholder="Search projects..."
          placeholderTextColor={colors.textLight}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={p => p.id}
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={s.card}
            onPress={() => router.push({ pathname: "/(tabs)/projects/[id]", params: { id: item.id } } as never)}
            activeOpacity={0.8}
          >
            <View style={s.cardTop}>
              <View style={[s.ragDot, { backgroundColor: ragColor(item.rag_status) }]} />
              <Text style={s.cardName} numberOfLines={1}>{item.name}</Text>
            </View>
            {item.client_name && <Text style={s.cardClient}>{item.client_name}</Text>}
            <View style={s.cardMeta}>
              <Chip label={item.framework?.toUpperCase() ?? "—"} />
              <Chip label={item.status} />
              {item.budget_aud && <Chip label={`$${(item.budget_aud / 1e6).toFixed(1)}M`} />}
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyText}>No projects found</Text>
          </View>
        }
      />
    </View>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View style={s.chip}>
      <Text style={s.chipText}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.md, paddingTop: 60 },
  title: { fontSize: font.xl, fontWeight: "800", color: colors.text },
  count: { fontSize: font.sm, color: colors.textLight },
  searchBox: {
    flexDirection: "row", alignItems: "center",
    marginHorizontal: spacing.md, marginBottom: spacing.sm,
    backgroundColor: "#fff", borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: font.base, color: colors.text },
  list: { padding: spacing.md, gap: spacing.sm },
  card: {
    backgroundColor: "#fff", borderRadius: radius.md,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
    gap: spacing.xs,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  ragDot: { width: 10, height: 10, borderRadius: 5 },
  cardName: { flex: 1, fontSize: font.md, fontWeight: "700", color: colors.text },
  cardClient: { fontSize: font.sm, color: colors.textMid },
  cardMeta: { flexDirection: "row", gap: spacing.xs, marginTop: 4 },
  chip: { backgroundColor: colors.primaryLight, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  chipText: { fontSize: 11, color: colors.primaryDark, fontWeight: "600" },
  empty: { alignItems: "center", padding: spacing.xl },
  emptyText: { color: colors.textLight, fontSize: font.base },
});
