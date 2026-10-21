import { CircleCheck, Info, TriangleAlert, CircleX } from "lucide-react";

export const ALERT_META = {
  info: { icon: Info, color: "#3b82f6" },
  success: { icon: CircleCheck, color: "#10b981" },
  warning: { icon: TriangleAlert, color: "#f59e0b" },
  error: { icon: CircleX, color: "#ef4444" },
};

export const timeAgo = (t) => {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
