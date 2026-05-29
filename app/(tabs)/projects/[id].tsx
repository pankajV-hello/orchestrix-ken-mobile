import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getProject, getRaid, Project, RaidItem, Artefact } from "../../../lib/api";
import { colors, spacing, radius, font, ragColor } from "../../../lib/theme";

type Tab = "overview" | "raid" | "artefacts";

export default function ProjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [raidItems, setRaidItems] = useState<RaidItem[]>([]);
  const [artefacts, setArtefacts] = useState<Artefact[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    if (!id) return;
    try {
      const [detail, raid] = await Promise.all([
        getProject(id),
        getRaid(id),
      ]);
      setProject(detail.project);
      setArtefacts(detail.recent_artefacts ?? []);
      setRaidItems(raid.items);
    } catch { /* ignore */ }
    finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(); }, [id]);

  if (loading) {
    return <View style={s.center}><ActivityIndicator color={colors.primary} size="large" /></View>;
  }

  if (!project) {
    return <View style={s.center}><Text style={s.err}>Project not found</Text></View>;
  }

  const ragC = ragColor(project.rag_status);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.back}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={[s.ragPill, { backgroundColor: ragC + "22" }]}>
          <Text style={[s.ragText, { color: ragC }]}>{project.rag_status?.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={s.projectName} numberOfLines={2}>{project.name}</Text>
      {project.client_name && <Text style={s.clientName}>{project.client_name}</Text>}

      {/* Ask KEN button */}
      <TouchableOpacity
        style={s.kenBtn}
        onPress={() => router.push({ pathname: "/(tabs)/chat", params: { projectId: id } } as never)}
      >
        <Text style={s.kenBtnText}>🤖 Ask KEN about this project</Text>
      </TouchableOpacity>

      {/* Tabs */}
      <View style={s.tabs}>
        {(["overview", "raid", "artefacts"] as Tab[]).map(tab => (
          <TouchableOpacity key={tab} style={[s.tab, activeTab === tab && s.tabActive]} onPress={() => setActiveTab(tab)}>
            <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
              {tab === "overview" ? "📊 Overview" : tab === "raid" ? `🛡️ RAID (${raidItems.length})` : `📄 Artefacts (${artefacts.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={s.body}
        contentContainerStyle={s.bodyContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
      >
        {activeTab === "overview" && <OverviewTab project={project} />}
        {activeTab === "raid" && <RaidTab items={raidItems} />}
        {activeTab === "artefacts" && <ArtefactsTab items={artefacts} />}
      </ScrollView>
    </View>
  );
}

function OverviewTab({ project }: { project: Project }) {
  return (
    <View style={s.section}>
      {project.description && <Text style={s.desc}>{project.description}</Text>}
      <View style={s.metaGrid}>
        <MetaRow label="Status" value={project.status} />
        <MetaRow label="Framework" value={project.framework} />
        {project.project_manager && <MetaRow label="PM" value={project.project_manager} />}
        {project.budget_aud && <MetaRow label="Budget" value={`A$${(project.budget_aud / 1e6).toFixed(2)}M`} />}
        {project.start_date && <MetaRow label="Start" value={project.start_date} />}
        {project.end_date && <MetaRow label="End" value={project.end_date} />}
      </View>
    </View>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.metaRow}>
      <Text style={s.metaLabel}>{label}</Text>
      <Text style={s.metaValue}>{value}</Text>
    </View>
  );
}

function RaidTab({ items }: { items: RaidItem[] }) {
  const open = items.filter(i => i.status === "open");
  return (
    <View>
      {open.length === 0 && <Text style={s.empty}>No open RAID items 🎉</Text>}
      {open.map(item => (
        <View key={item.id} style={[s.raidCard, { borderLeftColor: severityColor(item.severity) }]}>
          <View style={s.raidTop}>
            <Text style={s.raidType}>{item.raid_type?.toUpperCase()}</Text>
            {item.severity && <Text style={[s.raidSev, { color: severityColor(item.severity) }]}>{item.severity}</Text>}
          </View>
          <Text style={s.raidTitle}>{item.title}</Text>
          {item.owner && <Text style={s.raidOwner}>Owner: {item.owner}</Text>}
        </View>
      ))}
    </View>
  );
}

function ArtefactsTab({ items }: { items: Artefact[] }) {
  return (
    <View>
      {items.length === 0 && <Text style={s.empty}>No artefacts yet — ask KEN to generate some</Text>}
      {items.map(item => (
        <View key={item.id} style={s.artefactCard}>
          <Text style={s.artefactTitle} numberOfLines={2}>{item.title}</Text>
          <View style={s.artefactMeta}>
            <Text style={s.artefactAgent}>{item.agent}</Text>
            <View style={[s.statusPill, { backgroundColor: statusColor(item.status) + "22" }]}>
              <Text style={[s.statusText, { color: statusColor(item.status) }]}>{item.status?.replace(/_/g, " ")}</Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function severityColor(sev?: string) {
  if (sev === "critical") return colors.danger;
  if (sev === "high") return colors.warning;
  return colors.textLight;
}
function statusColor(status?: string) {
  if (status === "approved") return colors.success;
  if (status === "rejected") return colors.danger;
  if (status === "pending_review") return colors.warning;
  return colors.primary;
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  err: { color: colors.textLight },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.md, paddingTop: 56 },
  back: { paddingVertical: 4 },
  backText: { color: colors.primary, fontSize: font.base, fontWeight: "600" },
  ragPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  ragText: { fontSize: 12, fontWeight: "700" },
  projectName: { fontSize: font["2xl"], fontWeight: "800", color: colors.text, paddingHorizontal: spacing.md, lineHeight: 32 },
  clientName: { fontSize: font.sm, color: colors.textMid, paddingHorizontal: spacing.md, marginTop: 2 },
  kenBtn: {
    margin: spacing.md, backgroundColor: colors.primary,
    borderRadius: radius.md, padding: 12, alignItems: "center",
  },
  kenBtnText: { color: "#fff", fontSize: font.base, fontWeight: "700" },
  tabs: { flexDirection: "row", paddingHorizontal: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  tab: { flex: 1, padding: 8, borderRadius: radius.sm, backgroundColor: "#fff", alignItems: "center", borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  tabText: { fontSize: 11, color: colors.textMid, fontWeight: "600" },
  tabTextActive: { color: colors.primaryDark },
  body: { flex: 1 },
  bodyContent: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xl },
  section: { gap: spacing.sm },
  desc: { fontSize: font.base, color: colors.textMid, lineHeight: 22 },
  metaGrid: { backgroundColor: "#fff", borderRadius: radius.md, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  metaRow: { flexDirection: "row", justifyContent: "space-between", padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  metaLabel: { fontSize: font.sm, color: colors.textLight, fontWeight: "600" },
  metaValue: { fontSize: font.sm, color: colors.text, fontWeight: "600" },
  raidCard: {
    backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md,
    borderLeftWidth: 4, borderWidth: 1, borderColor: colors.border, gap: 4,
  },
  raidTop: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  raidType: { fontSize: 11, fontWeight: "700", color: colors.textLight, backgroundColor: colors.bg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  raidSev: { fontSize: 11, fontWeight: "700", textTransform: "capitalize" },
  raidTitle: { fontSize: font.base, fontWeight: "600", color: colors.text },
  raidOwner: { fontSize: 12, color: colors.textLight },
  artefactCard: {
    backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, gap: spacing.xs,
  },
  artefactTitle: { fontSize: font.base, fontWeight: "600", color: colors.text },
  artefactMeta: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  artefactAgent: { fontSize: 12, color: colors.textLight, textTransform: "capitalize" },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  statusText: { fontSize: 11, fontWeight: "600" },
  empty: { textAlign: "center", color: colors.textLight, fontSize: font.base, padding: spacing.xl },
});
