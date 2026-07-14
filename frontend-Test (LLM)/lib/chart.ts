
import type { QueryResult } from "./types";

// Kept loose rather than importing echarts' own EChartsOption type — the
// option objects built below are plain data, and pulling in echarts' full
// type surface here isn't worth it for a heuristic that intentionally stays
// simple.
export type ChartOption = Record<string, unknown>;

function isNumericCell(v: unknown): boolean {
  if (typeof v === "number") return Number.isFinite(v);
  if (typeof v === "string" && v.trim() !== "") return !Number.isNaN(Number(v));
  return false;
}

function toNumber(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Infers a chart from a generic {columns, rows} result set:
 *   - one label column + one numeric column  -> bar
 *   - one label column + 2+ numeric columns  -> multi-series line
 *   - two numeric columns, no label column   -> scatter
 *   - anything else (all-text, single column, too sparse) -> null,
 *     caller falls back to the table view
 *
 * This is deliberately a heuristic, not a general charting engine — SQL
 * result sets are unpredictable, so the goal is "looks right most of the
 * time and never renders something misleading," not universal coverage.
 */
export function buildChartOption(result: QueryResult): ChartOption | null {
  const { columns, rows } = result;
  if (rows.length < 2 || columns.length < 2) return null;

  const sampleSize = Math.min(rows.length, 25);
  const numericCols: number[] = [];
  const labelCols: number[] = [];

  columns.forEach((_, colIdx) => {
    const sample = rows.slice(0, sampleSize).map((r) => r[colIdx]);
    const numericCount = sample.filter(isNumericCell).length;
    if (numericCount / sample.length >= 0.8) {
      numericCols.push(colIdx);
    } else {
      labelCols.push(colIdx);
    }
  });

  if (numericCols.length === 0) return null; // nothing plottable

  // Cap how many numeric series we draw and how many categories we show —
  // a 500-row result becomes an unreadable chart either way, so past this
  // point the table view is genuinely the better answer.
  if (rows.length > 200) return null;

  const seriesCols = numericCols.slice(0, 6);

  // Two numeric columns, no usable label -> scatter (e.g. price vs. rating)
  if (labelCols.length === 0 && numericCols.length === 2) {
    const [xIdx, yIdx] = numericCols;
    return {
      tooltip: { trigger: "item" },
      xAxis: { type: "value", name: columns[xIdx], nameGap: 28, nameLocation: "middle" },
      yAxis: { type: "value", name: columns[yIdx], nameGap: 40, nameLocation: "middle" },
      grid: { left: 56, right: 24, top: 24, bottom: 48 },
      series: [
        {
          type: "scatter",
          symbolSize: 8,
          data: rows.map((r) => [toNumber(r[xIdx]), toNumber(r[yIdx])]),
        },
      ],
    };
  }

  const labelColIdx = labelCols[0];
  if (labelColIdx === undefined) return null; // 3+ numeric cols, no label — ambiguous, let the table handle it

  const categories = rows.map((r) => String(r[labelColIdx] ?? ""));
  const multiSeries = seriesCols.length > 1;

  return {
    tooltip: { trigger: "axis" },
    legend: multiSeries ? { top: 0, textStyle: {} } : undefined,
    grid: { left: 48, right: 24, top: multiSeries ? 36 : 16, bottom: categories.length > 8 ? 64 : 40 },
    xAxis: {
      type: "category",
      data: categories,
      axisLabel: { rotate: categories.length > 8 ? 30 : 0, interval: 0 },
    },
    yAxis: { type: "value" },
    series: seriesCols.map((colIdx) => ({
      name: columns[colIdx],
      type: multiSeries ? "line" : "bar",
      smooth: multiSeries,
      barMaxWidth: 40,
      data: rows.map((r) => toNumber(r[colIdx])),
    })),
  };
}
