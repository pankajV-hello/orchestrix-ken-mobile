import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState, toggleAC, setACMode, setACTemp } from "../../lib/ha-api";
import type { HomeState, ACUnit } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const MODES: { key: ACUnit["state"]; label: string; icon: string }[] = [
  { key: "cool",     label: "Cool",    icon: "❄" },
  { key: "heat",     label: "Heat",    icon: "🔥" },
  { key: "auto",     label: "Auto",    icon: "⟳" },
  { key: "fan_only", label: "Fan",     icon: "⊛" },
  { key: "dry",      label: "Dry",     icon: "◌" },
  { key: "off",      label: "Off",     icon: "○" },
];

const MODE_COLOR: Record<string, string> = {
  cool: "#38bdf8",
  heat: "#f97316",
  auto: "#a78bfa",
  fan_only: "#94a3b8",
  dry: "#fb923c",
  off: "#374151",
};

export default function Climate() {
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

  const handleToggle = async (unit: ACUnit) => {
    await toggleAC(unit.id, unit.state === "off");
    load();
  };

  const handleMode = async (unit: ACUnit, mode: ACUnit["state"]) => {
    await setACMode(unit.id, mode);
    load();
  };

  const handleTemp = async (unit: ACUnit, delta: number) => {
    await setACTemp(unit.id, unit.targetTemp + delta);
    load();
  };

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.accent} />}
    >
      <Text style={s.pageTitle}>Climate</Text>

      {data?.acUnits.map(unit => (
        <ACCard
          key={unit.id}
          unit={unit}
          onToggle={() => handleToggle(unit)}
          onMode={(m) => handleMode(unit, m)}
          onTemp={(d) => handleTemp(unit, d)}
        />
      ))}
    </ScrollView>
  );
}

function ACCard({ unit, onToggle, onMode, onTemp }: {
  unit: ACUnit;
  onToggle: () => void;
  onMode: (m: ACUnit["state"]) => void;
  onTemp: (delta: number) => void;
}) {
  const isOn = unit.state !== "off";
  const modeColor = MODE_COLOR[unit.state] ?? "#94a3b8";

  return (
    <View style={s.card}>
      {/* Card header */}
      <View style={s.cardHeader}>
        <View>
          <Text style={s.cardRoom}>{unit.room}</Text>
          <Text style={s.cardName}>{unit.name}</Text>
        </View>
        <TouchableOpacity
          style={[s.powerBtn, isOn && { backgroundColor: modeColor }]}
          onPress={onToggle}
          activeOpacity={0.8}
        >
          <Text style={[s.powerBtnText, isOn && { color: "#fff" }]}>
            {isOn ? "ON" : "OFF"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Temperature row */}
      <View style={s.tempRow}>
        <View style={s.currentTempBox}>
          <Text style={s.currentTempLabel}>CURRENT</Text>
          <Text style={s.currentTempValue}>{unit.currentTemp.toFixed(1)}°</Text>
        </View>

        <View style={s.tempDivider} />

        <View style={s.targetTempBox}>
          <Text style={s.targetTempLabel}>TARGET</Text>
          <View style={s.tempControls}>
            <TouchableOpacity style={s.tempBtn} onPress={() => onTemp(-0.5)} activeOpacity={0.7} disabled={!isOn}>
              <Text style={s.tempBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={[s.targetTempValue, { color: isOn ? modeColor : home.textMid }]}>
              {unit.targetTemp}°
            </Text>
            <TouchableOpacity style={s.tempBtn} onPress={() => onTemp(0.5)} activeOpacity={0.7} disabled={!isOn}>
              <Text style={s.tempBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Mode selector */}
      <View style={s.modeSection}>
        <Text style={s.sectionLabel}>MODE</Text>
        <View style={s.modeRow}>
          {MODES.map(m => (
            <TouchableOpacity
              key={m.key}
              style={[
                s.modeBtn,
                unit.state === m.key && { backgroundColor: modeColor, borderColor: modeColor },
              ]}
              onPress={() => onMode(m.key)}
              activeOpacity={0.7}
            >
              <Text style={s.modeIcon}>{m.icon}</Text>
              <Text style={[s.modeBtnText, unit.state === m.key && { color: "#fff" }]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  card: {
    backgroundColor: home.card, borderRadius: 16,
    padding: 18, gap: 16, borderWidth: 1, borderColor: home.border,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardRoom: { color: home.textMid, fontSize: 12, fontWeight: "500", letterSpacing: 0.5 },
  cardName: { color: home.text, fontSize: 17, fontWeight: "700", marginTop: 2 },
  powerBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8,
    backgroundColor: home.cardElevated, borderWidth: 1, borderColor: home.border,
  },
  powerBtnText: { color: home.textMid, fontSize: 13, fontWeight: "700" },
  tempRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: home.cardElevated, borderRadius: 12, padding: 16,
  },
  currentTempBox: { flex: 1, alignItems: "center", gap: 4 },
  currentTempLabel: { color: home.textMid, fontSize: 10, fontWeight: "600", letterSpacing: 1 },
  currentTempValue: { color: home.text, fontSize: 36, fontWeight: "300" },
  tempDivider: { width: 1, height: 50, backgroundColor: home.border },
  targetTempBox: { flex: 1, alignItems: "center", gap: 4 },
  targetTempLabel: { color: home.textMid, fontSize: 10, fontWeight: "600", letterSpacing: 1 },
  tempControls: { flexDirection: "row", alignItems: "center", gap: 12 },
  tempBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: home.card, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: home.border,
  },
  tempBtnText: { color: home.text, fontSize: 20, fontWeight: "300", lineHeight: 24 },
  targetTempValue: { fontSize: 32, fontWeight: "700", minWidth: 60, textAlign: "center" },
  modeSection: { gap: 8 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  modeRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  modeBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    backgroundColor: home.cardElevated, borderWidth: 1, borderColor: home.borderLight,
  },
  modeIcon: { fontSize: 14 },
  modeBtnText: { color: home.textMid, fontSize: 13, fontWeight: "500" },
});
