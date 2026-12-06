import { Tabs } from "expo-router";
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { home, SIDEBAR_WIDTH, BOTTOM_BAR_HEIGHT } from "../../lib/theme";

const NAV = [
  { name: "overview",       label: "Overview",       icon: "⌂" },
  { name: "security",       label: "Security",        icon: "◎" },
  { name: "climate",        label: "Climate",         icon: "❄" },
  { name: "entertainment",  label: "Entertainment",   icon: "▶" },
  { name: "garden",         label: "Garden",          icon: "◉" },
  { name: "energy",         label: "Energy",          icon: "⚡" },
  { name: "storage",        label: "Storage",         icon: "▤" },
  { name: "bitcoin",        label: "Bitcoin",         icon: "₿" },
];

export default function HomeLayout() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  return (
    <Tabs
      tabBar={(props) =>
        isTablet
          ? <HomeSidebar {...props} />
          : <HomeBottomBar {...props} />
      }
      screenOptions={{ headerShown: false }}
    >
      {NAV.map(item => (
        <Tabs.Screen key={item.name} name={item.name} options={{ title: item.label }} />
      ))}
    </Tabs>
  );
}

// ── Sidebar (iPad landscape) ─────────────────────────────────────────────────

function HomeSidebar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[s.sidebar, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      {/* Brand */}
      <View style={s.sidebarBrand}>
        <View style={s.brandDot} />
        <Text style={s.brandText}>OrchestriX</Text>
        <Text style={s.brandSub}>HOME</Text>
      </View>

      <View style={s.sidebarDivider} />

      {/* Nav items */}
      <View style={s.sidebarNav}>
        {NAV.map((item, idx) => {
          const focused = state.index === idx;
          return (
            <TouchableOpacity
              key={item.name}
              style={[s.sidebarItem, focused && s.sidebarItemActive]}
              onPress={() => navigation.navigate(item.name)}
              activeOpacity={0.7}
            >
              <Text style={[s.sidebarIcon, focused && s.sidebarIconActive]}>{item.icon}</Text>
              <Text style={[s.sidebarLabel, focused && s.sidebarLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Back to PMO */}
      <View style={s.sidebarFooter}>
        <TouchableOpacity style={s.pmoButton} onPress={() => router.replace("/(tabs)/dashboard")} activeOpacity={0.7}>
          <Text style={s.pmoButtonText}>← PMO</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Bottom bar (iPhone / iPad portrait) ──────────────────────────────────────

function HomeBottomBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.bottomBar, { paddingBottom: insets.bottom }]}>
      {NAV.map((item, idx) => {
        const focused = state.index === idx;
        return (
          <TouchableOpacity
            key={item.name}
            style={s.bottomItem}
            onPress={() => navigation.navigate(item.name)}
            activeOpacity={0.7}
          >
            <Text style={[s.bottomIcon, focused && s.bottomIconActive]}>{item.icon}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  // Sidebar
  sidebar: {
    position: "absolute",
    left: 0, top: 0, bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: home.card,
    borderRightWidth: 1,
    borderRightColor: home.border,
    zIndex: 100,
  },
  sidebarBrand: {
    paddingHorizontal: 20,
    marginBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandDot: {
    width: 10, height: 10,
    borderRadius: 5,
    backgroundColor: home.accent,
  },
  brandText: {
    color: home.text,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  brandSub: {
    color: home.accent,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
  },
  sidebarDivider: {
    height: 1,
    backgroundColor: home.border,
    marginHorizontal: 20,
    marginVertical: 12,
  },
  sidebarNav: {
    flex: 1,
    paddingHorizontal: 12,
    gap: 2,
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  sidebarItemActive: {
    backgroundColor: home.cardElevated,
  },
  sidebarIcon: {
    fontSize: 16,
    color: home.textMid,
    width: 20,
    textAlign: "center",
  },
  sidebarIconActive: {
    color: home.accent,
  },
  sidebarLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: home.textMid,
  },
  sidebarLabelActive: {
    color: home.text,
    fontWeight: "600",
  },
  sidebarFooter: {
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: home.border,
  },
  pmoButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  pmoButtonText: {
    color: home.textMid,
    fontSize: 13,
    fontWeight: "500",
  },

  // Bottom bar
  bottomBar: {
    flexDirection: "row",
    backgroundColor: home.card,
    borderTopWidth: 1,
    borderTopColor: home.border,
    height: BOTTOM_BAR_HEIGHT + 34,
    paddingTop: 8,
  },
  bottomItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
  },
  bottomIcon: {
    fontSize: 20,
    color: home.textMid,
  },
  bottomIconActive: {
    color: home.accent,
  },
});
