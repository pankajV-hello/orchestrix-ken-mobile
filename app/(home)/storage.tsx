import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, useWindowDimensions,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState } from "../../lib/ha-api";
import type { HomeState, DiskInfo, DockerContainer } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const AGO = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const FMT_UPTIME = (hrs: number) => {
  const d = Math.floor(hrs / 24);
  const h = hrs % 24;
  return d > 0 ? `${d}d ${h}h` : `${h}h`;
};

export default function Storage() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<HomeState | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setData(await getHomeState());
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;
  const st = data?.storage;
  const usedPct = st ? Math.round((st.usedStorageGB / st.totalStorageGB) * 100) : 0;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.storage} />}
    >
      <Text style={s.pageTitle}>Storage & Technology</Text>

      {/* NAS overview */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>UGREEN NAS</Text>
        <View style={s.nasCard}>
          <View style={s.nasHeader}>
            <View style={s.nasHeaderLeft}>
              <View style={[s.onlineDot, { backgroundColor: st?.online ? home.success : home.danger }]} />
              <Text style={s.nasName}>{st?.nasName ?? "NAS"}</Text>
            </View>
            <Text style={s.nasUptime}>{st ? FMT_UPTIME(st.uptimeHours) : "—"}</Text>
          </View>

          <View style={s.nasMetrics}>
            <MetricBar label="CPU" value={st?.cpuPercent ?? 0} color={home.accent} />
            <MetricBar label="RAM" value={st?.ramPercent ?? 0} color={home.entertainment} />
          </View>
        </View>
      </View>

      {/* Storage usage */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>STORAGE</Text>
        <View style={s.storageCard}>
          <View style={s.storageRow}>
            <View style={s.storageNumbers}>
              <Text style={s.storageUsed}>{(( st?.usedStorageGB ?? 0) / 1000).toFixed(1)} TB</Text>
              <Text style={s.storageTotal}>of {((st?.totalStorageGB ?? 0) / 1000).toFixed(1)} TB used</Text>
            </View>
            <Text style={[s.storagePct, { color: usedPct > 85 ? home.danger : usedPct > 70 ? home.warning : home.success }]}>
              {usedPct}%
            </Text>
          </View>
          <View style={s.storageTrack}>
            <View style={[s.storageFill, {
              width: `${usedPct}%`,
              backgroundColor: usedPct > 85 ? home.danger : usedPct > 70 ? home.warning : home.storage,
            }]} />
          </View>
        </View>
      </View>

      {/* Disks */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>DISKS</Text>
        <View style={s.diskGrid}>
          {st?.disks.map(disk => (
            <DiskCard key={disk.id} disk={disk} />
          ))}
        </View>
      </View>

      {/* Backup status */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>BACKUP STATUS</Text>
        <View style={[s.backupCard, st?.backupStatus === "failed" && { borderColor: home.danger }]}>
          <Text style={s.backupIcon}>
            {st?.backupStatus === "ok" ? "✓" : st?.backupStatus === "failed" ? "✕" : "○"}
          </Text>
          <View style={s.backupInfo}>
            <Text style={[s.backupStatus, {
              color: st?.backupStatus === "ok" ? home.success : st?.backupStatus === "failed" ? home.danger : home.textMid,
            }]}>
              {st?.backupStatus === "ok" ? "Backup OK" : st?.backupStatus === "failed" ? "Backup Failed" : "Never backed up"}
            </Text>
            <Text style={s.backupTime}>
              {st?.lastBackup ? `Last backup: ${AGO(st.lastBackup)}` : "No backup recorded"}
            </Text>
          </View>
        </View>
      </View>

      {/* Docker containers */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>DOCKER CONTAINERS</Text>
        {st?.containers.map(c => (
          <ContainerRow key={c.id} container={c} />
        ))}
      </View>
    </ScrollView>
  );
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={s.metricRow}>
      <Text style={s.metricLabel}>{label}</Text>
      <View style={s.metricTrack}>
        <View style={[s.metricFill, { width: `${value}%`, backgroundColor: color }]} />
      </View>
      <Text style={[s.metricValue, { color }]}>{value}%</Text>
    </View>
  );
}

function DiskCard({ disk }: { disk: DiskInfo }) {
  const pct = Math.round((disk.usedGB / disk.capacityGB) * 100);
  const smartColor = disk.smartStatus === "good" ? home.success : disk.smartStatus === "warning" ? home.warning : home.danger;
  return (
    <View style={s.diskCard}>
      <View style={s.diskHeader}>
        <Text style={s.diskBay}>Bay {disk.bay}</Text>
        <View style={[s.diskSmartBadge, { backgroundColor: disk.smartStatus === "good" ? "#052e16" : "#450a0a" }]}>
          <Text style={[s.diskSmartText, { color: smartColor }]}>{disk.smartStatus.toUpperCase()}</Text>
        </View>
      </View>
      <Text style={s.diskModel}>{disk.model}</Text>
      <View style={s.diskStats}>
        <Text style={s.diskTemp}>{disk.tempCelsius}°C</Text>
        <Text style={s.diskUsage}>{pct}% used</Text>
      </View>
      <View style={s.diskTrack}>
        <View style={[s.diskFill, { width: `${pct}%`, backgroundColor: home.storage }]} />
      </View>
    </View>
  );
}

function ContainerRow({ container }: { container: DockerContainer }) {
  const statusColor = container.status === "running" ? home.success : container.status === "error" ? home.danger : home.textMid;
  return (
    <View style={s.containerRow}>
      <View style={[s.containerDot, { backgroundColor: statusColor }]} />
      <Text style={s.containerName}>{container.name}</Text>
      <Text style={[s.containerStatus, { color: statusColor }]}>{container.status}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  nasCard: {
    backgroundColor: home.card, borderRadius: 14, padding: 18,
    borderWidth: 1, borderColor: home.border, gap: 14,
  },
  nasHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  nasHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  nasName: { color: home.text, fontSize: 16, fontWeight: "700" },
  nasUptime: { color: home.textMid, fontSize: 12 },
  nasMetrics: { gap: 10 },
  metricRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  metricLabel: { color: home.textMid, fontSize: 12, width: 36 },
  metricTrack: {
    flex: 1, height: 6, backgroundColor: home.cardElevated,
    borderRadius: 3, overflow: "hidden",
  },
  metricFill: { height: "100%", borderRadius: 3 },
  metricValue: { fontSize: 12, fontWeight: "600", width: 36, textAlign: "right" },
  storageCard: {
    backgroundColor: home.card, borderRadius: 14, padding: 18,
    borderWidth: 1, borderColor: home.border, gap: 12,
  },
  storageRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  storageNumbers: { gap: 2 },
  storageUsed: { color: home.text, fontSize: 24, fontWeight: "800" },
  storageTotal: { color: home.textMid, fontSize: 12 },
  storagePct: { fontSize: 22, fontWeight: "700" },
  storageTrack: {
    height: 8, backgroundColor: home.cardElevated,
    borderRadius: 4, overflow: "hidden",
  },
  storageFill: { height: "100%", borderRadius: 4 },
  diskGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  diskCard: {
    width: "47%", backgroundColor: home.card, borderRadius: 12,
    padding: 14, gap: 8, borderWidth: 1, borderColor: home.border,
  },
  diskHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  diskBay: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 0.5 },
  diskSmartBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  diskSmartText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  diskModel: { color: home.text, fontSize: 13, fontWeight: "500" },
  diskStats: { flexDirection: "row", justifyContent: "space-between" },
  diskTemp: { color: home.textMid, fontSize: 12 },
  diskUsage: { color: home.textMid, fontSize: 12 },
  diskTrack: { height: 4, backgroundColor: home.cardElevated, borderRadius: 2, overflow: "hidden" },
  diskFill: { height: "100%", borderRadius: 2 },
  backupCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: home.card, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: home.border,
  },
  backupIcon: { fontSize: 24, color: home.success },
  backupInfo: { flex: 1 },
  backupStatus: { fontSize: 15, fontWeight: "600" },
  backupTime: { color: home.textMid, fontSize: 12, marginTop: 2 },
  containerRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: home.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: home.border,
  },
  containerDot: { width: 8, height: 8, borderRadius: 4 },
  containerName: { flex: 1, color: home.text, fontSize: 14, fontWeight: "500" },
  containerStatus: { fontSize: 12, fontWeight: "600" },
});
