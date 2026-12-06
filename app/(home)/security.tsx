import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState, setCameraPrivacy } from "../../lib/ha-api";
import type { HomeState, Camera } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const AGO = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export default function Security() {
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

  const togglePrivacy = async (cam: Camera) => {
    await setCameraPrivacy(cam.id, !cam.privacyMode);
    load();
  };

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;

  const motionEvents = data?.cameras
    .filter(c => c.lastMotion && c.online)
    .sort((a, b) => new Date(b.lastMotion!).getTime() - new Date(a.lastMotion!).getTime())
    .slice(0, 6) ?? [];

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.accent} />}
    >
      <Text style={s.pageTitle}>Security</Text>

      {/* Summary bar */}
      {data && (
        <View style={s.summaryBar}>
          <SummaryPill icon="●" value={`${data.cameras.filter(c => c.online).length}/${data.cameras.length}`} label="Online" color={home.success} />
          <SummaryPill icon="◎" value={`${data.cameras.filter(c => c.privacyMode).length}`} label="Privacy" color={home.warning} />
          <SummaryPill icon="⚡" value={`${data.cameras.filter(c => !c.online).length}`} label="Offline" color={data.cameras.some(c => !c.online) ? home.danger : home.textMid} />
        </View>
      )}

      {/* Camera grid */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>CAMERAS</Text>
        <View style={s.cameraGrid}>
          {data?.cameras.map(cam => (
            <CameraCard key={cam.id} cam={cam} onTogglePrivacy={() => togglePrivacy(cam)} />
          ))}
        </View>
      </View>

      {/* Motion events */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>RECENT MOTION</Text>
        {motionEvents.length === 0
          ? <Text style={s.emptyText}>No motion events</Text>
          : motionEvents.map(cam => (
            <View key={cam.id} style={s.eventRow}>
              <View style={[s.eventDot, { backgroundColor: home.success }]} />
              <View style={s.eventInfo}>
                <Text style={s.eventName}>{cam.name}</Text>
                <Text style={s.eventLocation}>{cam.location}</Text>
              </View>
              <Text style={s.eventTime}>{AGO(cam.lastMotion!)}</Text>
            </View>
          ))
        }
      </View>
    </ScrollView>
  );
}

function SummaryPill({ icon, value, label, color }: { icon: string; value: string; label: string; color: string }) {
  return (
    <View style={s.pill}>
      <Text style={[s.pillIcon, { color }]}>{icon}</Text>
      <Text style={[s.pillValue, { color }]}>{value}</Text>
      <Text style={s.pillLabel}>{label}</Text>
    </View>
  );
}

function CameraCard({ cam, onTogglePrivacy }: { cam: Camera; onTogglePrivacy: () => void }) {
  return (
    <View style={[s.camCard, !cam.online && s.camCardOffline]}>
      {/* Status + brand */}
      <View style={s.camHeader}>
        <View style={[s.camStatusDot, { backgroundColor: cam.online ? home.success : home.danger }]} />
        <Text style={s.camBrand}>{cam.brand.toUpperCase()}</Text>
        <TouchableOpacity
          style={[s.privacyBtn, cam.privacyMode && s.privacyBtnActive]}
          onPress={onTogglePrivacy}
          activeOpacity={0.7}
          disabled={!cam.online}
        >
          <Text style={s.privacyBtnText}>{cam.privacyMode ? "👁" : "🔕"}</Text>
        </TouchableOpacity>
      </View>

      {/* Camera view placeholder */}
      <View style={s.camViewport}>
        {cam.privacyMode
          ? <Text style={s.camViewText}>PRIVACY</Text>
          : !cam.online
          ? <Text style={[s.camViewText, { color: home.danger }]}>OFFLINE</Text>
          : <Text style={s.camViewText}>LIVE</Text>
        }
      </View>

      {/* Info */}
      <View style={s.camInfo}>
        <Text style={s.camName}>{cam.name}</Text>
        <Text style={s.camDetail}>
          {cam.online
            ? cam.lastMotion ? `Motion ${AGO(cam.lastMotion)}` : "No motion"
            : "Camera offline"}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  summaryBar: {
    flexDirection: "row", gap: 10,
    backgroundColor: home.card, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: home.border,
  },
  pill: { flex: 1, alignItems: "center", gap: 2 },
  pillIcon: { fontSize: 14 },
  pillValue: { fontSize: 20, fontWeight: "800" },
  pillLabel: { color: home.textMid, fontSize: 11 },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  cameraGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  camCard: {
    width: "47%", backgroundColor: home.card, borderRadius: 12,
    overflow: "hidden", borderWidth: 1, borderColor: home.border,
  },
  camCardOffline: { opacity: 0.6 },
  camHeader: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 10, paddingTop: 10, paddingBottom: 6,
  },
  camStatusDot: { width: 7, height: 7, borderRadius: 4 },
  camBrand: { flex: 1, color: home.textMid, fontSize: 10, fontWeight: "600", letterSpacing: 1 },
  privacyBtn: {
    width: 28, height: 28, borderRadius: 6,
    backgroundColor: home.cardElevated, alignItems: "center", justifyContent: "center",
  },
  privacyBtnActive: { backgroundColor: "#451a03" },
  privacyBtnText: { fontSize: 14 },
  camViewport: {
    height: 90, backgroundColor: "#0d1526",
    alignItems: "center", justifyContent: "center",
    marginHorizontal: 10, borderRadius: 8,
  },
  camViewText: { color: home.textMid, fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  camInfo: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 12 },
  camName: { color: home.text, fontSize: 14, fontWeight: "600" },
  camDetail: { color: home.textMid, fontSize: 12, marginTop: 2 },
  eventRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: home.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: home.border,
  },
  eventDot: { width: 8, height: 8, borderRadius: 4 },
  eventInfo: { flex: 1 },
  eventName: { color: home.text, fontSize: 14, fontWeight: "600" },
  eventLocation: { color: home.textMid, fontSize: 12 },
  eventTime: { color: home.textMid, fontSize: 12 },
  emptyText: { color: home.textMid, fontSize: 14, textAlign: "center", paddingVertical: 20 },
});
