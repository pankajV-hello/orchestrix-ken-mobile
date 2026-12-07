import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, useWindowDimensions, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getHomeState, isHaMode, runMovieMode, runGoodNightMode, runAwayMode, runWaterAll } from "../../lib/ha-api";
import type { HomeState } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const FMT_TIME = (d: Date) =>
  d.toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit" });
const FMT_DATE = (d: Date) =>
  d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });

export default function Overview() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [data, setData] = useState<HomeState | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());
  const [haConnected, setHaConnected] = useState(false);

  const load = useCallback(async () => {
    const s = await getHomeState();
    setData(s);
    setHaConnected(isHaMode());
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;

  if (!data) return <View style={[s.container, { paddingLeft: contentLeft }]} />;

  const cameras = data.cameras;
  const camsOnline = cameras.filter(c => c.online).length;
  const plugsOn = data.plugs.filter(p => p.state).length;
  const zoneRunning = data.irrigationZones.find(z => z.state === "running");
  const alerts: string[] = [];
  cameras.filter(c => !c.online).forEach(c => alerts.push(`Camera "${c.name}" is offline`));
  if (!data.storage.online) alerts.push("NAS is offline");
  if (!data.bitcoin.nodeOnline) alerts.push("Bitcoin node is offline");

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.accent} />}
    >
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.title}>OrchestriX Home</Text>
          <Text style={s.subtitle}>{FMT_DATE(now)} · {FMT_TIME(now)}</Text>
        </View>
        <View style={s.headerRight}>
          {!haConnected && (
            <TouchableOpacity
              style={s.connectNasBadge}
              onPress={() => router.push("/(home)/ha-settings")}
              activeOpacity={0.8}
            >
              <Text style={s.connectNasText}>Connect NAS</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={s.settingsBtn}
            onPress={() => router.push("/(home)/ha-settings")}
            activeOpacity={0.8}
          >
            <Text style={s.settingsIcon}>⚙</Text>
          </TouchableOpacity>
          <View style={[s.onlinePill, !data.internetOnline && { backgroundColor: "#450a0a" }]}>
            <View style={[s.onlineDot, { backgroundColor: data.internetOnline ? home.success : home.danger }]} />
            <Text style={s.onlineText}>{data.internetOnline ? "Online" : "Offline"}</Text>
          </View>
        </View>
      </View>

      {/* Primary status row */}
      <Section label="LIVE STATUS">
        <View style={s.statRow}>
          <StatusTile icon="☀" label="Solar" value={`${(data.energy.solarWatts / 1000).toFixed(1)} kW`} accent={home.solar} />
          <StatusTile icon="⚡" label="Battery" value={`${data.energy.batterySOC}%`} accent={home.battery} />
          <StatusTile icon="🌡" label="Lounge" value={`${data.acUnits[0]?.currentTemp.toFixed(1)}°`} accent={home.climate} />
          <StatusTile icon="📷" label="Cameras" value={`${camsOnline}/${cameras.length}`} accent={camsOnline === cameras.length ? home.success : home.warning} />
        </View>
      </Section>

      {/* System health grid */}
      <Section label="SYSTEM HEALTH">
        <View style={s.healthGrid}>
          <HealthCard
            icon="⚡"
            label="EcoFlow"
            status={data.energy.online ? "ok" : "error"}
            detail={`${data.energy.solarWatts}W solar · ${data.energy.batterySOC}% batt`}
          />
          <HealthCard
            icon="🖥"
            label={data.storage.nasName}
            status={data.storage.online ? "ok" : "error"}
            detail={`CPU ${data.storage.cpuPercent}% · RAM ${data.storage.ramPercent}%`}
          />
          <HealthCard
            icon="₿"
            label="Bitcoin Node"
            status={data.bitcoin.nodeOnline && data.bitcoin.synced ? "ok" : data.bitcoin.nodeOnline ? "warn" : "error"}
            detail={data.bitcoin.synced ? `Block ${data.bitcoin.blockHeight.toLocaleString()}` : "Syncing…"}
          />
          <HealthCard
            icon="🌐"
            label="Internet"
            status={data.internetOnline ? "ok" : "error"}
            detail={data.internetOnline ? "Connected" : "Disconnected"}
          />
          <HealthCard
            icon="🔌"
            label="Smart Plugs"
            status="ok"
            detail={`${plugsOn}/${data.plugs.length} active`}
          />
          <HealthCard
            icon="💧"
            label="Irrigation"
            status={zoneRunning ? "active" : "ok"}
            detail={zoneRunning ? `${zoneRunning.name} running` : "Idle"}
          />
        </View>
      </Section>

      {/* Quick actions */}
      <Section label="QUICK ACTIONS">
        <View style={s.actionRow}>
          <ActionButton icon="🎬" label="Movie" color="#7c3aed"
            onPress={async () => { await runMovieMode(); load(); }} />
          <ActionButton icon="🌙" label="Good Night" color="#1e40af"
            onPress={() => Alert.alert("Good Night", "Turn off TV and Bose, activate sleep scene?", [
              { text: "Cancel", style: "cancel" },
              { text: "Yes", onPress: async () => { await runGoodNightMode(); load(); } },
            ])} />
          <ActionButton icon="🏃" label="Away" color="#b45309"
            onPress={() => Alert.alert("Away Mode", "Turn off all ACs and entertainment?", [
              { text: "Cancel", style: "cancel" },
              { text: "Yes", onPress: async () => { await runAwayMode(); load(); } },
            ])} />
          <ActionButton icon="💧" label="Water All" color="#065f46"
            onPress={() => Alert.alert("Water All Zones", "Start all irrigation zones for 10 minutes?", [
              { text: "Cancel", style: "cancel" },
              { text: "Start", onPress: async () => { await runWaterAll(); load(); } },
            ])} />
        </View>
      </Section>

      {/* Alerts */}
      {alerts.length > 0 && (
        <Section label="ALERTS">
          {alerts.map((a, i) => (
            <View key={i} style={s.alertRow}>
              <Text style={s.alertDot}>⚠</Text>
              <Text style={s.alertText}>{a}</Text>
            </View>
          ))}
        </Section>
      )}
    </ScrollView>
  );
}

function Section({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionLabel}>{label}</Text>
      {children}
    </View>
  );
}

function StatusTile({ icon, label, value, accent }: { icon: string; label: string; value: string; accent: string }) {
  return (
    <View style={[s.statTile, { borderTopColor: accent, borderTopWidth: 2 }]}>
      <Text style={s.statIcon}>{icon}</Text>
      <Text style={[s.statValue, { color: accent }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function HealthCard({ icon, label, status, detail }: {
  icon: string; label: string;
  status: "ok" | "warn" | "error" | "active"; detail: string;
}) {
  const dotColor = status === "ok" ? home.success : status === "warn" ? home.warning : status === "active" ? home.accent : home.danger;
  return (
    <View style={s.healthCard}>
      <View style={s.healthHeader}>
        <Text style={s.healthIcon}>{icon}</Text>
        <View style={[s.healthDot, { backgroundColor: dotColor }]} />
      </View>
      <Text style={s.healthLabel}>{label}</Text>
      <Text style={s.healthDetail}>{detail}</Text>
    </View>
  );
}

function ActionButton({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={[s.actionBtn, { borderColor: color }]} onPress={onPress} activeOpacity={0.7}>
      <Text style={s.actionIcon}>{icon}</Text>
      <Text style={[s.actionLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  connectNasBadge: {
    backgroundColor: "#1a2234", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: home.accent,
  },
  connectNasText: { color: home.accent, fontSize: 11, fontWeight: "700" },
  settingsBtn: { padding: 6 },
  settingsIcon: { fontSize: 18, color: home.textMid },
  title: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  subtitle: { color: home.textMid, fontSize: 13, marginTop: 2 },
  onlinePill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#052e16", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4 },
  onlineText: { color: home.success, fontSize: 12, fontWeight: "600" },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  statRow: { flexDirection: "row", gap: 10 },
  statTile: {
    flex: 1, backgroundColor: home.card, borderRadius: 12,
    padding: 14, alignItems: "center", gap: 4,
    borderWidth: 1, borderColor: home.border,
  },
  statIcon: { fontSize: 20 },
  statValue: { fontSize: 20, fontWeight: "800" },
  statLabel: { color: home.textMid, fontSize: 11, fontWeight: "500" },
  healthGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  healthCard: {
    width: "47%", backgroundColor: home.card, borderRadius: 12,
    padding: 14, gap: 4, borderWidth: 1, borderColor: home.border,
  },
  healthHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  healthIcon: { fontSize: 18 },
  healthDot: { width: 8, height: 8, borderRadius: 4 },
  healthLabel: { color: home.text, fontSize: 14, fontWeight: "600" },
  healthDetail: { color: home.textMid, fontSize: 12 },
  actionRow: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flex: 1, backgroundColor: home.card, borderRadius: 12,
    padding: 14, alignItems: "center", gap: 6,
    borderWidth: 1,
  },
  actionIcon: { fontSize: 22 },
  actionLabel: { fontSize: 11, fontWeight: "600" },
  alertRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  alertDot: { color: home.warning, fontSize: 16 },
  alertText: { color: home.text, fontSize: 14, flex: 1 },
});
