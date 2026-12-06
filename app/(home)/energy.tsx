import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, useWindowDimensions,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState } from "../../lib/ha-api";
import type { HomeState, EnergyDay } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const KW = (w: number) => `${(w / 1000).toFixed(1)} kW`;
const SIGN = (w: number) => w >= 0 ? `+${KW(w)}` : KW(w);

export default function Energy() {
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
  const e = data?.energy;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.solar} />}
    >
      <Text style={s.pageTitle}>Energy</Text>

      {/* Live power flow */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>LIVE POWER FLOW</Text>
        <View style={s.flowCard}>
          <FlowNode icon="☀" label="Solar" value={KW(e?.solarWatts ?? 0)} color={home.solar} />
          <FlowArrow />
          <FlowNode icon="⌂" label="House" value={KW(e?.consumptionWatts ?? 0)} color={home.text} />
          <FlowArrow right />
          <FlowNode
            icon={e && e.gridWatts < 0 ? "↑" : "↓"}
            label={e && e.gridWatts < 0 ? "Exporting" : "Importing"}
            value={KW(Math.abs(e?.gridWatts ?? 0))}
            color={e && e.gridWatts < 0 ? home.success : home.warning}
          />
        </View>
      </View>

      {/* Battery ring */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>BATTERY</Text>
        <View style={s.batteryCard}>
          <View style={s.batteryLeft}>
            <BatteryIndicator soc={e?.batterySOC ?? 0} />
          </View>
          <View style={s.batteryRight}>
            <StatRow label="State of Charge" value={`${e?.batterySOC ?? 0}%`} color={home.battery} />
            <StatRow
              label="Battery"
              value={e && e.batteryWatts > 0
                ? `Charging ${KW(e.batteryWatts)}`
                : `Discharging ${KW(Math.abs(e?.batteryWatts ?? 0))}`}
              color={e && e.batteryWatts > 0 ? home.success : home.warning}
            />
            <StatRow label="Solar Now" value={KW(e?.solarWatts ?? 0)} color={home.solar} />
            <StatRow label="Grid" value={SIGN(-(e?.gridWatts ?? 0))} color={e && e.gridWatts < 0 ? home.success : home.warning} />
          </View>
        </View>
      </View>

      {/* Today totals */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>TODAY</Text>
        <View style={s.todayRow}>
          <TodayTile label="Generated" value={`${e?.todaySolarKwh ?? 0}`} unit="kWh" color={home.solar} icon="☀" />
          <TodayTile label="Consumed" value={`${e?.todayConsumptionKwh ?? 0}`} unit="kWh" color={home.text} icon="⌂" />
          <TodayTile
            label="Net"
            value={`${((e?.todaySolarKwh ?? 0) - (e?.todayConsumptionKwh ?? 0)).toFixed(1)}`}
            unit="kWh"
            color={home.success}
            icon="↑"
          />
        </View>
      </View>

      {/* 7-day chart */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>7-DAY HISTORY</Text>
        <View style={s.chartCard}>
          <BarChart data={e?.history7d ?? []} />
          <View style={s.chartLegend}>
            <LegendItem color={home.solar} label="Solar" />
            <LegendItem color={home.accent} label="Consumption" />
          </View>
        </View>
      </View>

      {/* Surplus alert */}
      {e && e.solarWatts > e.consumptionWatts && (
        <View style={s.surplusCard}>
          <Text style={s.surplusIcon}>⚡</Text>
          <View style={s.surplusInfo}>
            <Text style={s.surplusTitle}>Solar Surplus Available</Text>
            <Text style={s.surplusDetail}>
              {KW(e.solarWatts - e.consumptionWatts)} available · Battery at {e.batterySOC}%
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function FlowNode({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <View style={s.flowNode}>
      <Text style={[s.flowIcon, { color }]}>{icon}</Text>
      <Text style={[s.flowValue, { color }]}>{value}</Text>
      <Text style={s.flowLabel}>{label}</Text>
    </View>
  );
}

function FlowArrow({ right }: { right?: boolean }) {
  return (
    <View style={s.flowArrow}>
      <Text style={s.flowArrowText}>{right ? "→" : "→"}</Text>
    </View>
  );
}

function BatteryIndicator({ soc }: { soc: number }) {
  const color = soc > 20 ? home.battery : home.danger;
  return (
    <View style={s.batteryGauge}>
      <Text style={[s.batteryPercent, { color }]}>{soc}%</Text>
      <View style={s.batteryTrack}>
        <View style={[s.batteryFill, { height: `${soc}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function StatRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={s.statRow}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, { color }]}>{value}</Text>
    </View>
  );
}

function TodayTile({ label, value, unit, color, icon }: { label: string; value: string; unit: string; color: string; icon: string }) {
  return (
    <View style={s.todayTile}>
      <Text style={s.todayIcon}>{icon}</Text>
      <Text style={[s.todayValue, { color }]}>{value}</Text>
      <Text style={s.todayUnit}>{unit}</Text>
      <Text style={s.todayLabel}>{label}</Text>
    </View>
  );
}

function BarChart({ data }: { data: EnergyDay[] }) {
  const maxVal = Math.max(...data.flatMap(d => [d.solar, d.consumption]), 1);
  return (
    <View style={s.chart}>
      {data.map((d, i) => (
        <View key={i} style={s.chartColumn}>
          <View style={s.chartBars}>
            <View style={[s.chartBar, { height: `${(d.solar / maxVal) * 100}%`, backgroundColor: home.solar }]} />
            <View style={[s.chartBar, { height: `${(d.consumption / maxVal) * 100}%`, backgroundColor: home.accent, opacity: 0.7 }]} />
          </View>
          <Text style={s.chartDate}>{d.date}</Text>
        </View>
      ))}
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={s.legendItem}>
      <View style={[s.legendDot, { backgroundColor: color }]} />
      <Text style={s.legendLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  flowCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: home.card, borderRadius: 14, padding: 20,
    borderWidth: 1, borderColor: home.border,
  },
  flowNode: { flex: 1, alignItems: "center", gap: 4 },
  flowIcon: { fontSize: 24 },
  flowValue: { fontSize: 16, fontWeight: "700" },
  flowLabel: { color: home.textMid, fontSize: 11 },
  flowArrow: { paddingHorizontal: 4 },
  flowArrowText: { color: home.textMid, fontSize: 20 },
  batteryCard: {
    flexDirection: "row", gap: 16,
    backgroundColor: home.card, borderRadius: 14, padding: 18,
    borderWidth: 1, borderColor: home.border,
  },
  batteryLeft: { width: 70, alignItems: "center" },
  batteryRight: { flex: 1, gap: 10 },
  batteryGauge: { alignItems: "center", gap: 8 },
  batteryPercent: { fontSize: 18, fontWeight: "800" },
  batteryTrack: {
    width: 28, height: 100, backgroundColor: home.cardElevated,
    borderRadius: 4, overflow: "hidden", justifyContent: "flex-end",
    borderWidth: 1, borderColor: home.borderLight,
  },
  batteryFill: { width: "100%", borderRadius: 3 },
  statRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statLabel: { color: home.textMid, fontSize: 13 },
  statValue: { fontSize: 13, fontWeight: "600" },
  todayRow: { flexDirection: "row", gap: 10 },
  todayTile: {
    flex: 1, backgroundColor: home.card, borderRadius: 12,
    padding: 14, alignItems: "center", gap: 3,
    borderWidth: 1, borderColor: home.border,
  },
  todayIcon: { fontSize: 18 },
  todayValue: { fontSize: 22, fontWeight: "800" },
  todayUnit: { color: home.textMid, fontSize: 11, fontWeight: "500" },
  todayLabel: { color: home.textMid, fontSize: 11 },
  chartCard: {
    backgroundColor: home.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: home.border, gap: 12,
  },
  chart: { flexDirection: "row", height: 100, gap: 6, alignItems: "flex-end" },
  chartColumn: { flex: 1, alignItems: "center", gap: 4 },
  chartBars: { flex: 1, flexDirection: "row", gap: 2, width: "100%", alignItems: "flex-end" },
  chartBar: { flex: 1, borderRadius: 2, minHeight: 2 },
  chartDate: { color: home.textMid, fontSize: 10, fontWeight: "500" },
  chartLegend: { flexDirection: "row", gap: 16 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { color: home.textMid, fontSize: 12 },
  surplusCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#052e16", borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: home.success,
  },
  surplusIcon: { fontSize: 24 },
  surplusInfo: { flex: 1 },
  surplusTitle: { color: home.success, fontSize: 14, fontWeight: "600" },
  surplusDetail: { color: home.textMid, fontSize: 12, marginTop: 2 },
});
