/** Centralised colour system — used by JS (map paint, charts, badges). CSS mirrors these as variables. */
export const COLORS = {
  blue: "#3b82f6",
  deepBlue: "#1e40af",
  cyan: "#06b6d4",
  emerald: "#10b981",
  purple: "#8b5cf6",
  orange: "#f97316",
  amber: "#f59e0b",
  red: "#ef4444",
  green: "#22c55e",
  slate: "#94a3b8",
};

/** Semantic mapping so every screen uses the same colour for the same meaning. */
export const CATEGORY_COLORS = {
  cryosphere: COLORS.cyan,
  glaciers: COLORS.blue,
  hydrology: COLORS.emerald,
  boundaries: COLORS.amber,
  hazards: COLORS.red,
  timeseries: COLORS.purple,
  terrain: COLORS.orange,
};

export const STATUS_COLORS = {
  online: COLORS.emerald,
  checking: COLORS.amber,
  offline: COLORS.red,
  unknown: COLORS.slate,
};
