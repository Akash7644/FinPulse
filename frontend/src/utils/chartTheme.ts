import { useTheme } from "@/contexts/ThemeContext";

export function useChartTheme() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return {
    isDark,
    gridColor: isDark ? "#1E293B" : "#E2E8F0",
    axisColor: isDark ? "#94A3B8" : "#64748B",
    labelColor: isDark ? "#CBD5E1" : "#334155",
    tooltipStyle: {
      backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
      borderColor: isDark ? "#1E293B" : "#E2E8F0",
      borderRadius: "12px",
      color: isDark ? "#F8FAFC" : "#0F172A",
      boxShadow: isDark
        ? "0 10px 25px rgba(0, 0, 0, 0.45)"
        : "0 10px 25px rgba(15, 23, 42, 0.08)",
      fontSize: "12px",
    },
    tooltipItemStyle: {
      color: isDark ? "#F8FAFC" : "#0F172A",
    },
    legendColor: isDark ? "#94A3B8" : "#475569",
    treemapStroke: isDark ? "#070B14" : "#F6F8FB",
    trackColor: isDark ? "#1E293B" : "#E2E8F0",
    mutedBar: isDark ? "#334155" : "#CBD5E1",
  };
}
