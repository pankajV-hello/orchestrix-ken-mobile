import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState, setTVPower, setTVInput, setTVVolume, setBosePower, setBoseVolume, setBoseSource } from "../../lib/ha-api";
import type { HomeState } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const TV_INPUTS = ["HDMI 1", "HDMI 2", "HDMI 3", "Netflix", "YouTube", "Disney+"];
const BOSE_SOURCES = ["TV", "Bluetooth", "Optical", "Aux"];

export default function Entertainment() {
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
  const ent = data?.entertainment;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.entertainment} />}
    >
      <Text style={s.pageTitle}>Entertainment</Text>

      {/* Scene buttons */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>SCENES</Text>
        <View style={s.sceneRow}>
          <SceneButton icon="🎬" label="Movie Mode" color="#7c3aed"
            onPress={async () => {
              await setTVPower(true);
              await setTVInput("HDMI 1");
              await setBosePower(true);
              load();
            }} />
          <SceneButton icon="🎵" label="Music Mode" color="#0d9488"
            onPress={async () => {
              await setTVPower(false);
              await setBosePower(true);
              load();
            }} />
          <SceneButton icon="⬛" label="Everything Off" color="#374151"
            onPress={async () => {
              await setTVPower(false);
              await setBosePower(false);
              load();
            }} />
        </View>
      </View>

      {/* Sony TV card */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>SONY TV</Text>
        <View style={s.deviceCard}>
          <View style={s.deviceHeader}>
            <View style={s.deviceInfo}>
              <View style={[s.onlineDot, { backgroundColor: ent?.tvOnline ? home.success : home.danger }]} />
              <Text style={s.deviceName}>Sony BRAVIA</Text>
            </View>
            <TouchableOpacity
              style={[s.powerBtn, ent?.tvPowered && s.powerBtnOn]}
              onPress={async () => { await setTVPower(!ent?.tvPowered); load(); }}
              activeOpacity={0.8}
            >
              <Text style={[s.powerBtnText, ent?.tvPowered && { color: "#fff" }]}>
                {ent?.tvPowered ? "ON" : "STANDBY"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Input selector */}
          <View style={s.subsection}>
            <Text style={s.subsectionLabel}>INPUT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.inputRow}>
              {TV_INPUTS.map(input => (
                <TouchableOpacity
                  key={input}
                  style={[s.inputChip, ent?.tvInput === input && s.inputChipActive]}
                  onPress={async () => { await setTVInput(input); load(); }}
                  activeOpacity={0.7}
                  disabled={!ent?.tvPowered}
                >
                  <Text style={[s.inputChipText, ent?.tvInput === input && { color: home.entertainment }]}>
                    {input}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Volume */}
          <View style={s.subsection}>
            <Text style={s.subsectionLabel}>VOLUME</Text>
            <View style={s.volumeRow}>
              <TouchableOpacity style={s.volBtn} onPress={async () => { await setTVVolume((ent?.tvVolume ?? 30) - 5); load(); }} activeOpacity={0.7}>
                <Text style={s.volBtnText}>−</Text>
              </TouchableOpacity>
              <View style={s.volTrack}>
                <View style={[s.volFill, { width: `${ent?.tvVolume ?? 0}%`, backgroundColor: home.entertainment }]} />
              </View>
              <Text style={s.volValue}>{ent?.tvVolume ?? 0}</Text>
              <TouchableOpacity style={s.volBtn} onPress={async () => { await setTVVolume((ent?.tvVolume ?? 30) + 5); load(); }} activeOpacity={0.7}>
                <Text style={s.volBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Bose card */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>BOSE AUDIO</Text>
        <View style={s.deviceCard}>
          <View style={s.deviceHeader}>
            <View style={s.deviceInfo}>
              <View style={[s.onlineDot, { backgroundColor: ent?.boseOnline ? home.success : home.danger }]} />
              <Text style={s.deviceName}>Bose System</Text>
            </View>
            <TouchableOpacity
              style={[s.powerBtn, ent?.bosePowered && s.powerBtnOn]}
              onPress={async () => { await setBosePower(!ent?.bosePowered); load(); }}
              activeOpacity={0.8}
            >
              <Text style={[s.powerBtnText, ent?.bosePowered && { color: "#fff" }]}>
                {ent?.bosePowered ? "ON" : "STANDBY"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Source selector */}
          <View style={s.subsection}>
            <Text style={s.subsectionLabel}>SOURCE</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.inputRow}>
              {BOSE_SOURCES.map(src => (
                <TouchableOpacity
                  key={src}
                  style={[s.inputChip, ent?.boseSource === src && s.inputChipActive]}
                  onPress={async () => { await setBoseSource(src); load(); }}
                  activeOpacity={0.7}
                  disabled={!ent?.bosePowered}
                >
                  <Text style={[s.inputChipText, ent?.boseSource === src && { color: home.entertainment }]}>
                    {src}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Volume */}
          <View style={s.subsection}>
            <Text style={s.subsectionLabel}>VOLUME</Text>
            <View style={s.volumeRow}>
              <TouchableOpacity style={s.volBtn} onPress={async () => { await setBoseVolume((ent?.boseVolume ?? 25) - 5); load(); }} activeOpacity={0.7}>
                <Text style={s.volBtnText}>−</Text>
              </TouchableOpacity>
              <View style={s.volTrack}>
                <View style={[s.volFill, { width: `${ent?.boseVolume ?? 0}%`, backgroundColor: home.entertainment }]} />
              </View>
              <Text style={s.volValue}>{ent?.boseVolume ?? 0}</Text>
              <TouchableOpacity style={s.volBtn} onPress={async () => { await setBoseVolume((ent?.boseVolume ?? 25) + 5); load(); }} activeOpacity={0.7}>
                <Text style={s.volBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function SceneButton({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={[s.sceneBtn, { borderColor: color }]} onPress={onPress} activeOpacity={0.7}>
      <Text style={s.sceneIcon}>{icon}</Text>
      <Text style={[s.sceneLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  sceneRow: { flexDirection: "row", gap: 10 },
  sceneBtn: {
    flex: 1, backgroundColor: home.card, borderRadius: 12, borderWidth: 1,
    padding: 14, alignItems: "center", gap: 6,
  },
  sceneIcon: { fontSize: 24 },
  sceneLabel: { fontSize: 11, fontWeight: "600", textAlign: "center" },
  deviceCard: {
    backgroundColor: home.card, borderRadius: 16,
    padding: 18, gap: 16, borderWidth: 1, borderColor: home.border,
  },
  deviceHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  deviceInfo: { flexDirection: "row", alignItems: "center", gap: 8 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  deviceName: { color: home.text, fontSize: 17, fontWeight: "700" },
  powerBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8,
    backgroundColor: home.cardElevated, borderWidth: 1, borderColor: home.border,
  },
  powerBtnOn: { backgroundColor: home.entertainment, borderColor: home.entertainment },
  powerBtnText: { color: home.textMid, fontSize: 13, fontWeight: "700" },
  subsection: { gap: 8 },
  subsectionLabel: { color: home.textMid, fontSize: 10, fontWeight: "600", letterSpacing: 1 },
  inputRow: { gap: 8, paddingVertical: 2 },
  inputChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
    backgroundColor: home.cardElevated, borderWidth: 1, borderColor: home.borderLight,
  },
  inputChipActive: { borderColor: home.entertainment },
  inputChipText: { color: home.textMid, fontSize: 13, fontWeight: "500" },
  volumeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  volBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: home.cardElevated, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: home.border,
  },
  volBtnText: { color: home.text, fontSize: 20, fontWeight: "300", lineHeight: 24 },
  volTrack: {
    flex: 1, height: 6, backgroundColor: home.cardElevated,
    borderRadius: 3, overflow: "hidden",
  },
  volFill: { height: "100%", borderRadius: 3 },
  volValue: { color: home.text, fontSize: 15, fontWeight: "600", width: 28, textAlign: "center" },
});
