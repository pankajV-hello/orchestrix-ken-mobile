import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState, startIrrigationZone, stopIrrigationZone } from "../../lib/ha-api";
import type { HomeState, IrrigationZone } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const FMT_TIME = (iso: string) => {
  const d = new Date(iso);
  const diff = d.getTime() - Date.now();
  if (diff < 0) return "Overdue";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hrs > 24) return `in ${Math.floor(hrs / 24)}d`;
  if (hrs > 0) return `in ${hrs}h ${mins}m`;
  return `in ${mins}m`;
};

const AGO = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 1) return `${Math.floor(diff / 60000)}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const RUN_DURATIONS = [5, 10, 20, 30];

export default function Garden() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<HomeState | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [rainHold, setRainHold] = useState(false);

  const load = useCallback(async () => {
    setData(await getHomeState());
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;
  const zones = data?.irrigationZones ?? [];
  const runningCount = zones.filter(z => z.state === "running").length;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.garden} />}
    >
      <Text style={s.pageTitle}>Garden</Text>

      {/* Status bar */}
      <View style={s.statusBar}>
        <StatusItem icon="💧" value={`${runningCount}`} label="Running" color={runningCount > 0 ? home.garden : home.textMid} />
        <StatusItem icon="📅" value={`${zones.filter(z => z.state === "scheduled").length}`} label="Scheduled" color={home.accent} />
        <StatusItem icon="○" value={`${zones.filter(z => z.state === "idle").length}`} label="Idle" color={home.textMid} />
      </View>

      {/* Weather + rain hold */}
      <View style={s.weatherCard}>
        <View style={s.weatherLeft}>
          <Text style={s.weatherIcon}>🌤</Text>
          <View>
            <Text style={s.weatherTemp}>28°C</Text>
            <Text style={s.weatherDesc}>Partly cloudy · 5% rain</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[s.rainHoldBtn, rainHold && s.rainHoldActive]}
          onPress={() => setRainHold(v => !v)}
          activeOpacity={0.8}
        >
          <Text style={s.rainHoldIcon}>🌧</Text>
          <Text style={[s.rainHoldText, rainHold && { color: home.accent }]}>
            {rainHold ? "Rain Hold ON" : "Rain Hold"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Zones */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>IRRIGATION ZONES</Text>
        {zones.map(zone => (
          <ZoneCard
            key={zone.id}
            zone={zone}
            onStart={(mins) => startIrrigationZone(zone.id, mins).then(load)}
            onStop={() => stopIrrigationZone(zone.id).then(load)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

function StatusItem({ icon, value, label, color }: { icon: string; value: string; label: string; color: string }) {
  return (
    <View style={s.statusItem}>
      <Text style={s.statusIcon}>{icon}</Text>
      <Text style={[s.statusValue, { color }]}>{value}</Text>
      <Text style={s.statusLabel}>{label}</Text>
    </View>
  );
}

function ZoneCard({ zone, onStart, onStop }: {
  zone: IrrigationZone;
  onStart: (mins: number) => void;
  onStop: () => void;
}) {
  const isRunning = zone.state === "running";
  const isScheduled = zone.state === "scheduled";

  return (
    <View style={[s.zoneCard, isRunning && s.zoneCardRunning]}>
      <View style={s.zoneHeader}>
        <View style={s.zoneLeft}>
          <View style={[s.zoneDot, {
            backgroundColor: isRunning ? home.garden : isScheduled ? home.accent : home.textLight,
          }]} />
          <View>
            <Text style={s.zoneName}>{zone.name}</Text>
            <Text style={s.zoneStatus}>
              {isRunning
                ? `Running · ${zone.runningMinutesLeft}m left`
                : isScheduled
                ? `Scheduled · ${zone.nextRun ? FMT_TIME(zone.nextRun) : "—"}`
                : zone.lastRun ? `Last: ${AGO(zone.lastRun)}` : "Never watered"}
            </Text>
          </View>
        </View>

        {isRunning ? (
          <TouchableOpacity style={s.stopBtn} onPress={onStop} activeOpacity={0.8}>
            <Text style={s.stopBtnText}>Stop</Text>
          </TouchableOpacity>
        ) : (
          zone.nextRun && (
            <Text style={s.nextRunLabel}>{FMT_TIME(zone.nextRun)}</Text>
          )
        )}
      </View>

      {/* Duration buttons */}
      {!isRunning && (
        <View style={s.durationRow}>
          {RUN_DURATIONS.map(d => (
            <TouchableOpacity
              key={d}
              style={s.durationBtn}
              onPress={() => onStart(d)}
              activeOpacity={0.7}
              disabled={!zone.online}
            >
              <Text style={s.durationBtnText}>{d}m</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  statusBar: {
    flexDirection: "row", backgroundColor: home.card, borderRadius: 12,
    padding: 16, borderWidth: 1, borderColor: home.border,
  },
  statusItem: { flex: 1, alignItems: "center", gap: 3 },
  statusIcon: { fontSize: 18 },
  statusValue: { fontSize: 22, fontWeight: "800" },
  statusLabel: { color: home.textMid, fontSize: 11 },
  weatherCard: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: home.card, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: home.border,
  },
  weatherLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  weatherIcon: { fontSize: 32 },
  weatherTemp: { color: home.text, fontSize: 20, fontWeight: "700" },
  weatherDesc: { color: home.textMid, fontSize: 12 },
  rainHoldBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
    backgroundColor: home.cardElevated, borderWidth: 1, borderColor: home.border,
  },
  rainHoldActive: { borderColor: home.accent },
  rainHoldIcon: { fontSize: 16 },
  rainHoldText: { color: home.textMid, fontSize: 13, fontWeight: "600" },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  zoneCard: {
    backgroundColor: home.card, borderRadius: 14,
    padding: 16, gap: 12, borderWidth: 1, borderColor: home.border,
  },
  zoneCardRunning: { borderColor: home.garden },
  zoneHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  zoneLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  zoneDot: { width: 10, height: 10, borderRadius: 5 },
  zoneName: { color: home.text, fontSize: 15, fontWeight: "600" },
  zoneStatus: { color: home.textMid, fontSize: 12, marginTop: 2 },
  stopBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8,
    backgroundColor: "#450a0a", borderWidth: 1, borderColor: home.danger,
  },
  stopBtnText: { color: home.danger, fontSize: 13, fontWeight: "600" },
  nextRunLabel: { color: home.textMid, fontSize: 12 },
  durationRow: { flexDirection: "row", gap: 8 },
  durationBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 8,
    backgroundColor: home.cardElevated, alignItems: "center",
    borderWidth: 1, borderColor: home.borderLight,
  },
  durationBtnText: { color: home.text, fontSize: 13, fontWeight: "600" },
});
