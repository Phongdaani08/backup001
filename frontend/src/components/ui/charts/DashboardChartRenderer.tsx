'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  LineChart,
  Scatter,
  ScatterChart,
  CartesianGrid,
} from 'recharts';
import type { FullChartPanel } from '@/features/dashboard/services/DashboardViewData';

const TT_STYLE: React.CSSProperties = {
  borderRadius: 6,
  border: "1px solid #e2e8f0",
  fontSize: 11,
  padding: "4px 8px",
  boxShadow: "0 2px 4px rgba(0,0,0,0.06)",
  background: "#fff",
};

interface DashboardChartRendererProps {
  panel: FullChartPanel;
  accent: string;
}

function renderArea(panel: FullChartPanel, accent: string) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={panel.series} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
        <defs>
          <linearGradient id={`area-${panel.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={0.35} />
            <stop offset="100%" stopColor={accent} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} />
        <Area type="monotone" dataKey="value" stroke={accent} strokeWidth={1.5} fill={`url(#area-${panel.id})`} dot={false} />
        {panel.series?.[0]?.value2 !== undefined && (
          <Area type="monotone" dataKey="value2" stroke={`${accent}80`} strokeWidth={1} fill="none" dot={false} strokeDasharray="4 3" />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function renderLine(panel: FullChartPanel, accent: string) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={panel.series} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} />
        <Line type="monotone" dataKey="value" stroke={accent} strokeWidth={1.5} dot={{ r: 2.5, fill: accent }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function renderBar(panel: FullChartPanel, accent: string) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={panel.series} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} cursor={{ fill: `${accent}10` }} />
        <Bar dataKey="value" fill={accent} radius={[2, 2, 0, 0]} maxBarSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function renderHorizontalBar(panel: FullChartPanel, accent: string) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart layout="vertical" data={panel.series} margin={{ top: 2, right: 6, left: -10, bottom: 0 }}>
        <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} width={60} />
        <Tooltip contentStyle={TT_STYLE} cursor={{ fill: `${accent}10` }} />
        <Bar dataKey="value" fill={accent} radius={[0, 2, 2, 0]} maxBarSize={12} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function renderPie(panel: FullChartPanel) {
  const slices = panel.slices ?? [];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
        <Tooltip contentStyle={TT_STYLE} formatter={(v, _n, e: { payload?: { name?: string } }) => [`${v}%`, e?.payload?.name ?? ""]} />
        <Pie data={slices} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="35%" outerRadius="65%" paddingAngle={2}>
          {slices.map((s, i) => (
            <Cell key={i} fill={s.color ?? "#94a3b8"} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}

function renderFunnel(panel: FullChartPanel, accent: string) {
  const max = panel.series?.[0]?.value ?? 1;
  const colors = [accent, `${accent}cc`, `${accent}99`, `${accent}66`];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 py-1">
      {panel.series?.map((s, i) => {
        const pct = (s.value / max) * 100;
        return (
          <div key={i} className="flex w-full flex-col items-center">
            <div className="flex h-6 items-center justify-center rounded text-[10px] font-medium text-white" style={{ width: `${pct}%`, backgroundColor: colors[i % colors.length] }}>
              {s.label} ({s.value})
            </div>
          </div>
        );
      })}
    </div>
  );
}

function renderScatter(panel: FullChartPanel, accent: string) {
  const data = panel.series?.map((s, i) => ({ x: i * 12 + 8, y: s.value, name: s.label })) ?? [];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
        <XAxis type="number" dataKey="x" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis type="number" dataKey="y" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} cursor={{ strokeDasharray: "3 3" }} />
        <Scatter data={data} fill={accent} opacity={0.75} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

function renderTable(panel: FullChartPanel) {
  const headers = panel.tableHeaders ?? [];
  const rows = panel.tableRows ?? [];
  return (
    <div className="h-full overflow-auto">
      <table className="w-full text-xs text-left">
        <thead>
          <tr className="border-b border-slate-200">
            {headers.map((h) => (
              <th key={h} className="px-2 py-1.5 text-slate-500 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
              {headers.map((h) => {
                const cellValue = row[h];
                if (h === "Growth" && typeof cellValue === "string") {
                  const isPositive = cellValue.startsWith("+");
                  const numVal = parseFloat(cellValue.replace(/[+%]/g, '')) || 0;
                  const barWidth = Math.min(Math.abs(numVal) * 3, 100);
                  return (
                    <td key={h} className="px-2 py-2 text-slate-700">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 bg-slate-100 rounded-full overflow-hidden shrink-0">
                          <div
                            className={`h-full rounded-full ${isPositive ? 'bg-emerald-500' : 'bg-rose-500'}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className={`font-semibold ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {cellValue}
                        </span>
                      </div>
                    </td>
                  );
                }
                return (
                  <td key={h} className="px-2 py-2 text-slate-700">{cellValue}</td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DashboardChartRenderer({ panel, accent }: DashboardChartRendererProps) {
  const type = panel.chartType;

  if (
    type === "stacked-column" ||
    type === "clustered-column" ||
    type === "stacked-column-100" ||
    type === "waterfall" ||
    type === "kpi" ||
    type === "gauge" ||
    type === "bar"
  ) {
    return renderBar(panel, accent);
  }

  if (
    type === "stacked-bar" ||
    type === "clustered-bar" ||
    type === "stacked-bar-100" ||
    type === "horizontalBar"
  ) {
    return renderHorizontalBar(panel, accent);
  }

  if (
    type === "line" ||
    type === "line-stacked-column" ||
    type === "line-clustered-column" ||
    type === "ribbon" ||
    type === "key-influencers" ||
    type === "decomposition-tree" ||
    type === "qa" ||
    type === "radar"
  ) {
    return renderLine(panel, accent);
  }

  if (
    type === "area" ||
    type === "stacked-area"
  ) {
    return renderArea(panel, accent);
  }

  if (
    type === "pie" ||
    type === "donut" ||
    type === "radial-bar" ||
    type === "polar-area" ||
    type === "treemap"
  ) {
    return renderPie(panel);
  }

  if (
    type === "funnel"
  ) {
    return renderFunnel(panel, accent);
  }

  if (
    type === "scatter" ||
    type === "bubble"
  ) {
    return renderScatter(panel, accent);
  }

  if (
    type === "table" ||
    type === "matrix" ||
    type === "card" ||
    type === "multi-row-card" ||
    type === "slicer" ||
    type === "smart-narrative" ||
    type === "heatmap" ||
    type === "map" ||
    type === "filled-map"
  ) {
    return renderTable(panel);
  }

  switch (type) {
    case "area": return renderArea(panel, accent);
    case "line": return renderLine(panel, accent);
    case "bar": return renderBar(panel, accent);
    case "horizontalBar": return renderHorizontalBar(panel, accent);
    case "pie": return renderPie(panel);
    case "funnel": return renderFunnel(panel, accent);
    case "scatter": return renderScatter(panel, accent);
    case "table": return renderTable(panel);
    default: return null;
  }
}
