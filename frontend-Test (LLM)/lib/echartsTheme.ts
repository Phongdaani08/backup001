
import * as echarts from "echarts";

export const CHART_THEME_NAME = "text2sql-dark";

// Mirrors the CSS custom properties in tailwind.config.ts so charts don't
// look like a bolted-on default theme. Registered once, reused everywhere.
const theme = {
  color: ["#E8AA5E", "#9C8CF0", "#5FB8A6", "#E07A6B", "#8296A0", "#C7D2D6"],
  backgroundColor: "transparent",
  textStyle: { fontFamily: "var(--font-sans)" },
  title: { textStyle: { color: "#C7D2D6" } },
  legend: { textStyle: { color: "#8296A0" } },
  tooltip: {
    backgroundColor: "#12181C",
    borderColor: "#1F2A2F",
    textStyle: { color: "#C7D2D6" },
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#1F2A2F" } },
    axisTick: { lineStyle: { color: "#1F2A2F" } },
    axisLabel: { color: "#8296A0" },
    splitLine: { show: false },
  },
  valueAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: "#8296A0" },
    splitLine: { lineStyle: { color: "#1F2A2F", type: "dashed" } },
  },
};

let registered = false;

/** Idempotent — safe to call from every chart instance's mount effect. */
export function ensureChartThemeRegistered() {
  if (registered) return;
  echarts.registerTheme(CHART_THEME_NAME, theme);
  registered = true;
}
