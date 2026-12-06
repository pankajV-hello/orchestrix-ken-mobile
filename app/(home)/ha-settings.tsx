import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getHaConfig, saveHaConfig, clearHaConfig, resetToMock, isHaMode } from "../../lib/ha-api";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

export default function HaSettings() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [testing, setTesting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [haVersion, setHaVersion] = useState<string | null>(null);

  useEffect(() => {
    getHaConfig().then(cfg => {
      if (cfg) {
        setUrl(cfg.url);
        setToken(cfg.token);
        setConnected(isHaMode());
      }
    });
  }, []);

  async function testConnection() {
    if (!url || !token) {
      Alert.alert("Missing fields", "Enter both the HA URL and your access token.");
      return;
    }
    setTesting(true);
    try {
      const cleanUrl = url.replace(/\/$/, "");
      const res = await fetch(`${cleanUrl}/api/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { message?: string; version?: string };
      setHaVersion(data.version ?? "unknown");
      await saveHaConfig(cleanUrl, token);
      setConnected(true);
      Alert.alert("Connected ✓", `Home Assistant ${data.version ?? ""} reachable.\nSettings saved.`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert("Connection failed", `Could not reach Home Assistant.\n\n${msg}\n\nCheck:\n• URL includes http:// or https://\n• Token is a Long-Lived Access Token\n• HA is running on your NAS`);
    } finally {
      setTesting(false);
    }
  }

  async function disconnect() {
    Alert.alert("Disconnect", "Remove HA connection and return to demo mode?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: async () => {
          await clearHaConfig();
          await resetToMock();
          setConnected(false);
          setHaVersion(null);
          setUrl("");
          setToken("");
        },
      },
    ]);
  }

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }]}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
        <Text style={s.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={s.title}>Home Assistant</Text>
      <Text style={s.subtitle}>Connect to your UGREEN NAS</Text>

      {/* Status */}
      <View style={[s.statusCard, connected && { borderColor: home.success }]}>
        <View style={[s.statusDot, { backgroundColor: connected ? home.success : home.textMid }]} />
        <View style={s.statusInfo}>
          <Text style={[s.statusText, { color: connected ? home.success : home.textMid }]}>
            {connected ? "Connected" : "Demo mode (not connected)"}
          </Text>
          {haVersion && <Text style={s.statusVersion}>HA {haVersion}</Text>}
        </View>
      </View>

      {/* URL */}
      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>HOME ASSISTANT URL</Text>
        <TextInput
          style={s.input}
          value={url}
          onChangeText={setUrl}
          placeholder="http://192.168.1.NAS_IP:8123"
          placeholderTextColor={home.textMid}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <Text style={s.fieldHint}>
          Local: http://192.168.1.X:8123{"\n"}
          Remote: https://home.yourdomain.com (via Cloudflare Tunnel)
        </Text>
      </View>

      {/* Token */}
      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>LONG-LIVED ACCESS TOKEN</Text>
        <TextInput
          style={[s.input, s.tokenInput]}
          value={token}
          onChangeText={setToken}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
          placeholderTextColor={home.textMid}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={false}
          multiline
        />
        <Text style={s.fieldHint}>
          Generate in HA → Profile (bottom-left) → Long-Lived Access Tokens → Create Token
        </Text>
      </View>

      {/* Test button */}
      <TouchableOpacity style={s.connectBtn} onPress={testConnection} disabled={testing} activeOpacity={0.8}>
        {testing
          ? <ActivityIndicator color="#fff" />
          : <Text style={s.connectText}>{connected ? "Re-test Connection" : "Test & Save Connection"}</Text>
        }
      </TouchableOpacity>

      {connected && (
        <TouchableOpacity style={s.disconnectBtn} onPress={disconnect} activeOpacity={0.8}>
          <Text style={s.disconnectText}>Disconnect (return to demo)</Text>
        </TouchableOpacity>
      )}

      {/* Instructions */}
      <View style={s.instructionsCard}>
        <Text style={s.instrTitle}>NAS Setup Checklist</Text>
        {[
          "Copy orchestrix-home/ folder to your NAS personal folder",
          "Edit .env — fill in your camera IPs, passwords, and CF tunnel token",
          "Edit config/homeassistant/secrets.yaml — fill in your coordinates and device IPs",
          "Run: chmod +x scripts/deploy.sh && ./scripts/deploy.sh",
          "Open HA at http://NAS_IP:8123, complete onboarding",
          "Add integrations: TP-Link, Panasonic Comfort Cloud, Frigate, EcoFlow",
          "Generate a Long-Lived Access Token in HA → Profile",
          "Enter the HA URL and token above, then tap Test & Save",
        ].map((step, i) => (
          <View key={i} style={s.instrStep}>
            <Text style={s.instrNum}>{i + 1}</Text>
            <Text style={s.instrText}>{step}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  backBtn: { paddingVertical: 4 },
  backText: { color: home.accent, fontSize: 15 },
  title: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  subtitle: { color: home.textMid, fontSize: 14, marginTop: -12 },
  statusCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: home.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: home.border,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusInfo: { flex: 1 },
  statusText: { fontSize: 14, fontWeight: "600" },
  statusVersion: { color: home.textMid, fontSize: 12, marginTop: 2 },
  fieldGroup: { gap: 8 },
  fieldLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  input: {
    backgroundColor: home.card, borderRadius: 10, borderWidth: 1,
    borderColor: home.border, color: home.text, fontSize: 14,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  tokenInput: { minHeight: 80, textAlignVertical: "top" },
  fieldHint: { color: home.textMid, fontSize: 12, lineHeight: 18 },
  connectBtn: {
    backgroundColor: home.accent, borderRadius: 12,
    padding: 16, alignItems: "center",
  },
  connectText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  disconnectBtn: {
    backgroundColor: home.card, borderRadius: 12, padding: 14,
    alignItems: "center", borderWidth: 1, borderColor: home.danger,
  },
  disconnectText: { color: home.danger, fontSize: 14, fontWeight: "600" },
  instructionsCard: {
    backgroundColor: home.card, borderRadius: 14, padding: 18,
    borderWidth: 1, borderColor: home.border, gap: 12,
  },
  instrTitle: { color: home.text, fontSize: 15, fontWeight: "700" },
  instrStep: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  instrNum: {
    color: home.accent, fontSize: 12, fontWeight: "700",
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: "#0c2340", textAlign: "center", lineHeight: 20,
  },
  instrText: { color: home.textMid, fontSize: 13, flex: 1, lineHeight: 19 },
});
