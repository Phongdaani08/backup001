import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartPanel, DashboardCardData, PieSlice, SeriesPoint } from "../services/mockData";

// ─── shared tooltip style ─────────────────────────────────────────────────────

const TT_STYLE: React.CSSProperties = {
  borderRadius: 6,
  border: "1px solid #e2e8f0",
  fontSize: 10,
  padding: "4px 8px",
  boxShadow: "0 2px 4px rgba(0,0,0,0.06)",
  background: "#fff",
};

// ─── individual panel charts ──────────────────────────────────────────────────

function MiniArea({ series, accent }: { series: SeriesPoint[]; accent: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={series} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
        <defs>
          <linearGradient id={`ag-${accent}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={0.4} />
            <stop offset="100%" stopColor={accent} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} />
        <Area type="monotone" dataKey="value" stroke={accent} strokeWidth={1.5} fill={`url(#ag-${accent})`} dot={false} />
        {series[0]?.value2 !== undefined && (
          <Area type="monotone" dataKey="value2" stroke={`${accent}99`} strokeWidth={1} fill="none" dot={false} strokeDasharray="3 2" />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function MiniBar({ series, accent }: { series: SeriesPoint[]; accent: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={series} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} cursor={{ fill: `${accent}15` }} />
        <Bar dataKey="value" fill={accent} radius={[2, 2, 0, 0]} maxBarSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function MiniHorizBar({ series, accent }: { series: SeriesPoint[]; accent: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart layout="vertical" data={series} margin={{ top: 2, right: 4, left: 0, bottom: 0 }}>
        <XAxis type="number" tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="label" tick={{ fontSize: 8, fill: "#64748b" }} axisLine={false} tickLine={false} width={42} />
        <Tooltip contentStyle={TT_STYLE} cursor={{ fill: `${accent}15` }} />
        <Bar dataKey="value" fill={accent} radius={[0, 2, 2, 0]} maxBarSize={10} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function MiniPie({ slices }: { slices: PieSlice[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
        <Tooltip contentStyle={TT_STYLE} formatter={(value: any, name: any, item: any) => [`${value}%`, item?.payload?.name ?? name]} />
        <Pie data={slices} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="35%" outerRadius="62%" paddingAngle={2}>
          {slices.map((s, i) => (
            <Cell key={i} fill={s.color ?? "#94a3b8"} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}

function MiniFunnel({ series, accent }: { series: SeriesPoint[]; accent: string }) {
  const max = series[0]?.value ?? 1;
  const COLORS = [`${accent}`, `${accent}cc`, `${accent}99`, `${accent}66`];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[2px] px-2 py-1">
      {series.map((s, i) => {
        const pct = (s.value / max) * 100;
        return (
          <div key={i} className="flex w-full flex-col items-center">
            <div
              className="flex h-[18px] items-center justify-center rounded-sm"
              style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }}
            >
              <span className="truncate text-[7px] font-medium text-white">{s.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MiniScatter({ series, accent }: { series: SeriesPoint[]; accent: string }) {
  const scatterData = series.map((s, i) => ({ x: i * 14 + 10, y: s.value, name: s.label }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
        <XAxis type="number" dataKey="x" tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis type="number" dataKey="y" tick={{ fontSize: 8, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TT_STYLE} cursor={{ strokeDasharray: "3 3" }} />
        <Scatter data={scatterData} fill={accent} opacity={0.8} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

// ─── panel dispatcher ─────────────────────────────────────────────────────────

function Panel({ panel, fallbackAccent }: { panel: ChartPanel; fallbackAccent: string }) {
  const accent = panel.accent ?? fallbackAccent;
  const renderChart = () => {
    switch (panel.chartType) {
      case "area":       return <MiniArea series={panel.series} accent={accent} />;
      case "bar":        return <MiniBar series={panel.series} accent={accent} />;
      case "horizontalBar": return <MiniHorizBar series={panel.series} accent={accent} />;
      case "pie":        return <MiniPie slices={panel.slices ?? []} />;
      case "funnel":     return <MiniFunnel series={panel.series} accent={accent} />;
      case "scatter":    return <MiniScatter series={panel.series} accent={accent} />;
      default:           return null;
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded border border-slate-200 bg-white">
      <p className="shrink-0 truncate border-b border-slate-100 px-2 py-[3px] text-[8px] font-medium text-slate-500">
        {panel.title}
      </p>
      <div className="min-h-0 flex-1">{renderChart()}</div>
    </div>
  );
}

// ─── KPI row ──────────────────────────────────────────────────────────────────

function KpiRow({ card }: { card: DashboardCardData }) {
  return (
    <div className="flex gap-2 border-b border-slate-100 px-3 py-2">
      {card.kpis.map((kpi) => (
        <div key={kpi.label} className="flex flex-1 flex-col">
          <span className="text-[8px] text-slate-400">{kpi.label}</span>
          <span className="text-[11px] font-semibold text-slate-800">{kpi.value}</span>
          {kpi.change && (
            <span
              className={`text-[8px] font-medium ${kpi.changeUp ? "text-emerald-500" : "text-red-400"}`}
            >
              {kpi.change}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── public component ─────────────────────────────────────────────────────────

/**
 * Renders a scaled-down, multi-panel dashboard preview inside a card.
 * When wired to a real backend, replace the `data` prop's series/slices/kpis
 * with live API values — the rendering logic is purely presentational.
 */
export function DashboardChartPreview({ data }: { data: DashboardCardData }) {
  const [p0, p1, p2, p3] = data.panels;

  return (
    <div className="flex h-full flex-col">
      <KpiRow card={data} />
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-1 p-2">
        {p0 && <Panel panel={p0} fallbackAccent={data.accent} />}
        {p1 && <Panel panel={p1} fallbackAccent={data.accent} />}
        {p2 && <Panel panel={p2} fallbackAccent={data.accent} />}
        {p3 && <Panel panel={p3} fallbackAccent={data.accent} />}
      </div>
    </div>
  );
}
