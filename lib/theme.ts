/** OrchestriX design tokens — PMO (light) + Home (dark) */
export const colors = {
  primary: "#0891b2",      // teal-600
  primaryDark: "#0e7490",  // teal-700
  primaryLight: "#ecfeff", // teal-50
  bg: "#f8fafc",           // slate-50
  card: "#ffffff",
  border: "#e2e8f0",       // slate-200
  text: "#0f172a",         // slate-900
  textMid: "#475569",      // slate-600
  textLight: "#94a3b8",    // slate-400
  danger: "#ef4444",
  warning: "#f59e0b",
  success: "#10b981",
  ragRed: "#ef4444",
  ragAmber: "#f59e0b",
  ragGreen: "#10b981",
  dark: "#0f172a",
};

export const spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32,
};

export const radius = {
  sm: 8, md: 12, lg: 16, full: 999,
};

export const font = {
  sm: 13, base: 15, md: 17, lg: 20, xl: 24, "2xl": 28,
};

export function ragColor(rag?: string) {
  if (rag === "red")   return colors.ragRed;
  if (rag === "amber") return colors.ragAmber;
  return colors.ragGreen;
}

// ── Home Automation dark theme ───────────────────────────────────────────────
export const home = {
  bg:            "#0a0f1e",
  card:          "#111827",
  cardElevated:  "#1a2234",
  border:        "#1f2937",
  borderLight:   "#374151",
  text:          "#f1f5f9",
  textMid:       "#64748b",
  textLight:     "#374151",

  solar:         "#fbbf24",
  battery:       "#34d399",
  bitcoin:       "#f97316",
  accent:        "#38bdf8",
  climate:       "#60a5fa",
  security:      "#f43f5e",
  entertainment: "#a78bfa",
  garden:        "#4ade80",
  storage:       "#94a3b8",

  success:       "#22c55e",
  warning:       "#f59e0b",
  danger:        "#ef4444",
};

export const SIDEBAR_WIDTH = 220;
export const BOTTOM_BAR_HEIGHT = 56;
