'use client';

import { useState } from 'react';
import { Button, Card, Typography, Dropdown, message } from 'antd';
import { AppstoreAddOutlined, DownOutlined } from '@ant-design/icons';
import type { DashboardSpec } from '../types/chat.types';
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

const { Text, Title } = Typography;

// ─── all 36 PowerBI visualizations ────────────────────────────────────────────
const POWERBI_CHART_TYPES = [
  { key: 'Stacked Bar Chart', label: 'Stacked Bar Chart (Horizontal)' },
  { key: 'Clustered Bar Chart', label: 'Clustered Bar Chart (Horizontal)' },
  { key: '100% Stacked Bar Chart', label: '100% Stacked Bar Chart (Horizontal)' },
  { key: 'Stacked Column Chart', label: 'Stacked Column Chart (Vertical)' },
  { key: 'Clustered Column Chart', label: 'Clustered Column Chart (Vertical)' },
  { key: '100% Stacked Column Chart', label: '100% Stacked Column Chart (Vertical)' },
  { key: 'Line Chart', label: 'Line Chart' },
  { key: 'Area Chart', label: 'Area Chart' },
  { key: 'Stacked Area Chart', label: 'Stacked Area Chart' },
  { key: 'Line and Stacked Column', label: 'Line and Stacked Column Chart' },
  { key: 'Line and Clustered Column', label: 'Line and Clustered Column Chart' },
  { key: 'Ribbon Chart', label: 'Ribbon Chart' },
  { key: 'Waterfall Chart', label: 'Waterfall Chart' },
  { key: 'Funnel Chart', label: 'Funnel Chart' },
  { key: 'Scatter Chart', label: 'Scatter Chart' },
  { key: 'Bubble Chart', label: 'Bubble Chart' },
  { key: 'Pie Chart', label: 'Pie Chart' },
  { key: 'Donut Chart', label: 'Donut Chart' },
  { key: 'Treemap', label: 'Treemap' },
  { key: 'Basic Map', label: 'Map (Basic Map)' },
  { key: 'Filled Map', label: 'Filled Map (Choropleth)' },
  { key: 'Azure Map', label: 'Azure Map' },
  { key: 'Gauge Chart', label: 'Gauge Chart' },
  { key: 'Single Card', label: 'Card (Single Value)' },
  { key: 'Multi-row Card', label: 'Multi-row Card' },
  { key: 'KPI Visual', label: 'KPI Visual' },
  { key: 'Slicer', label: 'Slicer' },
  { key: 'Table', label: 'Table' },
  { key: 'Matrix', label: 'Matrix' },
  { key: 'Key Influencers', label: 'Key Influencers' },
  { key: 'Decomposition Tree', label: 'Decomposition Tree' },
  { key: 'Q&A Visual', label: 'Q&A Visual' },
  { key: 'Smart Narrative', label: 'Smart Narrative' },
  { key: 'Radial Bar Chart', label: 'Radial Bar Chart' },
  { key: 'Radar Chart', label: 'Radar / Spider Chart' },
  { key: 'Gantt Chart', label: 'Gantt Chart' },
];

const TT_STYLE: React.CSSProperties = {
  borderRadius: 6,
  border: "1px solid #e2e8f0",
  fontSize: 11,
  padding: "4px 8px",
  boxShadow: "0 2px 4px rgba(0,0,0,0.06)",
  background: "#fff",
};

const defaultSeries = [
  { label: "Jan", value: 42, value2: 35 },
  { label: "Feb", value: 48, value2: 40 },
  { label: "Mar", value: 45, value2: 38 },
  { label: "Apr", value: 55, value2: 44 },
  { label: "May", value: 58, value2: 48 },
  { label: "Jun", value: 62, value2: 52 },
  { label: "Jul", value: 70, value2: 55 },
  { label: "Aug", value: 75, value2: 60 },
];

const defaultSlices = [
  { name: "Software / Services", value: 38, color: "#1d4ed8" },
  { name: "Consumer Goods", value: 27, color: "#16a34a" },
  { name: "Hardware", value: 20, color: "#f59e0b" },
  { name: "Other", value: 15, color: "#ef4444" },
];

const defaultTableRows = [
  { Region: "Bangkok & Metro", "Revenue ($K)": 6200, Growth: "+18.4%" },
  { Region: "Eastern Region", "Revenue ($K)": 4600, Growth: "+24.1%" },
  { Region: "Northern Region", "Revenue ($K)": 3100, Growth: "+9.0%" },
  { Region: "Northeastern Region", "Revenue ($K)": 3900, Growth: "-4.2%" },
];

const defaultTableHeaders = ["Region", "Revenue ($K)", "Growth"];

interface DashboardSpecPreviewProps {
  dashboardSpec?: DashboardSpec;
}

export function DashboardSpecPreview({ dashboardSpec }: DashboardSpecPreviewProps) {
  const [selectedType, setSelectedType] = useState<string>('');

  if (!dashboardSpec) return null;

  // Extract panel values dynamically from spec, supporting both panels array format and flat visualization format
  const panel = (dashboardSpec.panels as any[])?.[0];

  const title =
    dashboardSpec.title ??
    panel?.title ??
    dashboardSpec.visualization?.title ??
    'Generated Visualization';

  const subtitle =
    dashboardSpec.description ??
    panel?.description ??
    dashboardSpec.visualization?.subtitle ??
    'Ready to add to a dashboard';

  const initialChartType = 
    dashboardSpec.visualization?.type ?? 
    panel?.chartType ?? 
    'bar';

  const currentChartType = selectedType || initialChartType;

  // Map 36 PowerBI types to local render types
  const getMappedType = (typeStr: string): string => {
    const lower = typeStr.toLowerCase();
    if (lower.includes('horizontal') || lower.includes('bar chart')) return 'horizontalBar';
    if (lower.includes('column') || lower.includes('bar') || lower.includes('vertical')) return 'bar';
    if (lower.includes('line')) return 'line';
    if (lower.includes('area')) return 'area';
    if (lower.includes('pie') || lower.includes('donut')) return 'pie';
    if (lower.includes('table') || lower.includes('matrix')) return 'table';
    if (lower.includes('scatter') || lower.includes('bubble')) return 'scatter';
    if (lower.includes('funnel')) return 'funnel';
    return 'bar';
  };

  const mappedType = getMappedType(currentChartType);
  const dataSeries = (dashboardSpec.series as any[]) ?? (panel?.series as any[]) ?? defaultSeries;
  const dataSlices = (dashboardSpec.slices as any[]) ?? (panel?.slices as any[]) ?? defaultSlices;
  const dataTableHeaders = (dashboardSpec.tableHeaders as any[]) ?? (panel?.tableHeaders as any[]) ?? defaultTableHeaders;
  const dataTableRows = (dashboardSpec.tableRows as any[]) ?? (panel?.tableRows as any[]) ?? defaultTableRows;

  const handleMenuClick = (info: any) => {
    setSelectedType(info.key);
    message.success(`Switched visualization style to ${info.key}`);
  };

  const handleAddToDashboard = () => {
    const mappedType = getMappedType(currentChartType);
    
    const panelToPin = {
      id: `pinned-chart-${Date.now()}`,
      title: title,
      chartType: mappedType,
      series: dataSeries,
      slices: dataSlices,
      tableHeaders: dataTableHeaders,
      tableRows: dataTableRows,
      accent: "#2563eb",
    };

    // Dispatch event to allow ConversationExperience to update its right sidebar dashboard state
    const event = new CustomEvent('add-to-dashboard', { detail: { panel: panelToPin } });
    window.dispatchEvent(event);

    message.success(`Successfully added "${title}" to your active dashboard!`);
  };

  // Explicit label styling to override global color rules
  const menuItems = POWERBI_CHART_TYPES.map(t => ({
    key: t.key,
    label: (
      <span className="text-slate-700 hover:text-[#091b39] font-medium block w-full text-left py-0.5">
        {t.label}
      </span>
    ),
  }));

  const currentTypeLabel = POWERBI_CHART_TYPES.find(t => t.key === currentChartType)?.label || `Chart Type: ${currentChartType}`;

  // Chart Rendering Logics
  const renderChart = () => {
    if (!dataSeries || dataSeries.length === 0) {
      return (
        <div className="flex h-full items-center justify-center text-slate-400 text-sm font-medium">
          No visualization data available for this chart type.
        </div>
      );
    }

    switch (mappedType) {
      case 'area':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dataSeries} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TT_STYLE} />
              <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} fill="url(#areaGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'line':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dataSeries} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TT_STYLE} />
              <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={{ r: 3, fill: "#2563eb" }} />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dataSeries} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TT_STYLE} />
              <Bar dataKey="value" fill="#2563eb" radius={[3, 3, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'horizontalBar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={dataSeries} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
              <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={TT_STYLE} />
              <Bar dataKey="value" fill="#2563eb" radius={[0, 3, 3, 0]} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip contentStyle={TT_STYLE} formatter={(v) => [`${v}%`, '']} />
              <Pie data={dataSlices} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="35%" outerRadius="60%" paddingAngle={2}>
                {dataSlices.map((s, i) => (
                  <Cell key={i} fill={s.color ?? '#2563eb'} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        );

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <XAxis type="number" dataKey="x" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis type="number" dataKey="y" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TT_STYLE} />
              <Scatter data={dataSeries.map((s, i) => ({ x: i * 15 + 10, y: s.value, name: s.label }))} fill="#2563eb" opacity={0.8} />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case 'funnel':
        return (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 py-2">
            {dataSeries.slice(0, 4).map((s, i) => {
              const max = dataSeries[0]?.value || 100;
              const pct = (s.value / max) * 100;
              const colors = ["#2563eb", "#3b82f6", "#60a5fa", "#93c5fd"];
              return (
                <div key={i} className="flex h-7 items-center justify-center rounded text-xs font-semibold text-white" style={{ width: `${pct}%`, backgroundColor: colors[i % colors.length] }}>
                  {s.label} ({s.value})
                </div>
              );
            })}
          </div>
        );

      case 'table':
        return (
          <div className="h-full overflow-auto pr-1">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200">
                  {dataTableHeaders.map((h) => (
                    <th key={h} className="px-2 py-1.5 text-slate-500 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataTableRows.map((row, i) => (
                  <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                    {dataTableHeaders.map((h) => {
                      const val = row[h as keyof typeof row];
                      if (h === "Growth") {
                        const isPositive = String(val).startsWith("+");
                        return (
                          <td key={h} className="px-2 py-2">
                            <span className={`font-semibold ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {val}
                            </span>
                          </td>
                        );
                      }
                      return <td key={h} className="px-2 py-2 text-slate-700">{val}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="!rounded-lg !border-slate-300">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Title level={4} className="!mb-1 !text-slate-950">
            {title}
          </Title>
          <Text type="secondary">{subtitle}</Text>
        </div>
        <Dropdown
          menu={{ items: menuItems, onClick: handleMenuClick }}
          trigger={['click']}
          dropdownRender={(menuElement) => (
            <div className="max-h-[280px] overflow-y-auto bg-white border border-slate-200 shadow-xl rounded-md">
              {menuElement}
            </div>
          )}
        >
          <Button className="flex items-center gap-1">
            <span>{currentTypeLabel}</span>
            <DownOutlined className="text-[10px]" />
          </Button>
        </Dropdown>
      </div>

      <div className="mt-6 h-52 bg-slate-50/50 rounded-lg border border-slate-200 p-4 w-full">
        {renderChart()}
      </div>

      <div className="mt-5 flex justify-end">
        <Button onClick={handleAddToDashboard} type="primary" icon={<AppstoreAddOutlined />} className="!bg-[#071a36]">
          Add to Dashboard
        </Button>
      </div>
    </Card>
  );
}
