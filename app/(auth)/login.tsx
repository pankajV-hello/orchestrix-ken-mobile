import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { login } from "../../lib/api";
import { colors, spacing, radius, font } from "../../lib/theme";

export default function LoginScreen() {
  const router = useRouter();
  const [orgSlug, setOrgSlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!orgSlug.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      await login(orgSlug.trim().toLowerCase(), email.trim().toLowerCase(), password);
      router.replace("/(tabs)/dashboard");
    } catch (e: unknown) {
      Alert.alert("Login failed", e instanceof Error ? e.message : "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.inner} keyboardShouldPersistTaps="handled">

        {/* Logo */}
        <View style={s.logoArea}>
          <View style={s.logoBox}>
            <Text style={s.logoX}>✕</Text>
          </View>
          <Text style={s.logoText}>Orchestri<Text style={s.logoAccent}>X</Text></Text>
          <Text style={s.logoSub}>PMO</Text>
        </View>

        <Text style={s.heading}>Welcome back</Text>
        <Text style={s.sub}>Sign in to your workspace</Text>

        {/* Form */}
        <View style={s.form}>
          <Text style={s.label}>ORGANISATION SLUG</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. apex-consulting"
            placeholderTextColor={colors.textLight}
            value={orgSlug}
            onChangeText={setOrgSlug}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={s.label}>WORK EMAIL</Text>
          <TextInput
            style={s.input}
            placeholder="you@company.com"
            placeholderTextColor={colors.textLight}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={s.label}>PASSWORD</Text>
          <TextInput
            style={s.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textLight}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={s.btn} onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.btnText}>Sign in →</Text>
            }
          </TouchableOpacity>
        </View>

        <Text style={s.footer}>KEN — AI-powered PMO, grounded in PMBOK® 7 & 8</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark },
  inner: { flexGrow: 1, padding: spacing.lg, justifyContent: "center" },
  logoArea: { alignItems: "center", marginBottom: spacing.xl },
  logoBox: {
    width: 56, height: 56, borderRadius: radius.md,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
    marginBottom: spacing.sm,
  },
  logoX: { color: "#fff", fontSize: 28, fontWeight: "800" },
  logoText: { color: "#fff", fontSize: font.xl, fontWeight: "800", letterSpacing: -0.5 },
  logoAccent: { color: colors.primary },
  logoSub: { color: colors.textLight, fontSize: font.sm, letterSpacing: 2, marginTop: 2 },
  heading: { color: "#fff", fontSize: font["2xl"], fontWeight: "700", textAlign: "center", marginBottom: 6 },
  sub: { color: colors.textLight, fontSize: font.base, textAlign: "center", marginBottom: spacing.xl },
  form: {
    backgroundColor: "rgba(255,255,255,0.05)", borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
    gap: spacing.xs,
  },
  label: { color: colors.textLight, fontSize: 11, fontWeight: "600", letterSpacing: 1.2, marginTop: spacing.sm },
  input: {
    backgroundColor: "rgba(255,255,255,0.08)", borderRadius: radius.sm,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    color: "#fff", fontSize: font.base, padding: spacing.md,
  },
  btn: {
    backgroundColor: colors.primary, borderRadius: radius.sm,
    padding: spacing.md, alignItems: "center", marginTop: spacing.md,
  },
  btnText: { color: "#fff", fontSize: font.md, fontWeight: "700" },
  footer: { color: colors.textLight, fontSize: 12, textAlign: "center", marginTop: spacing.xl },
});
