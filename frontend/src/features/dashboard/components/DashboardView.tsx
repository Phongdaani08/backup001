'use client';

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  RefreshCw,
  Pencil,
  Share2,
  Maximize2,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  LineChart,
  TrendingUp,
  BarChart3,
  BarChartHorizontal,
  PieChart,
  Filter,
  Table,
  Plus,
  Type,
  SlidersHorizontal,
  RotateCcw,
  RotateCw,
  Sparkles,
  Check,
  Palette,
  Globe,
  Map,
  Grid,
  CircleDot,
  Gauge,
  FileText,
  List,
  Activity,
  Workflow,
  Compass,
  MessageSquare,
  HelpCircle,
  Shield,
  Database,
  ScatterChart,
  // Imported 13 new icons to eliminate PBI duplicate icons
  AlignLeft,
  AlignJustify,
  Percent,
  Layers,
  Spline,
  Milestone,
  Columns,
  GitPullRequest,
  Waves,
  Award,
  Layout,
  Radar,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, Modal } from "antd";
import { getDashboardViewById, type FullChartPanel, type DashboardViewData, type FullChartType } from "../services/DashboardViewData";
import ShareDashboardModal from "./ShareDashboardModal";
import MainLayout from "@/layouts/MainLayout";
import { DashboardChartRenderer } from "@/components/ui/charts/DashboardChartRenderer";
import DataRefreshWidget from "@/components/DataRefreshWidget";

// ─── 36 Power BI-Style Visualization Options with Unique IDs and 100% Unique Icons ───
const VISUALIZATION_OPTIONS: { id: string; type: FullChartType; name: string; icon: React.ComponentType<any> }[] = [
  // Row 1
  { id: "stacked-column", type: "stacked-column", name: "Stacked Column Chart", icon: BarChart3 },
  { id: "stacked-bar", type: "stacked-bar", name: "Stacked Bar Chart", icon: BarChartHorizontal },
  { id: "clustered-column", type: "clustered-column", name: "Clustered Column Chart", icon: AlignLeft },
  { id: "clustered-bar", type: "clustered-bar", name: "Clustered Bar Chart", icon: AlignJustify },
  { id: "stacked-column-100", type: "stacked-column-100", name: "100% Stacked Column Chart", icon: Percent },
  { id: "stacked-bar-100", type: "stacked-bar-100", name: "100% Stacked Bar Chart", icon: Layers },
  // Row 2
  { id: "line", type: "line", name: "Line Chart", icon: LineChart },
  { id: "area", type: "area", name: "Area Chart", icon: TrendingUp },
  { id: "stacked-area", type: "stacked-area", name: "Stacked Area Chart", icon: Spline },
  { id: "line-stacked-column", type: "line-stacked-column", name: "Line and Stacked Column Chart", icon: Milestone },
  { id: "line-clustered-column", type: "line-clustered-column", name: "Line and Clustered Column Chart", icon: Columns },
  { id: "ribbon", type: "ribbon", name: "Ribbon Chart", icon: GitPullRequest },
  // Row 3
  { id: "waterfall", type: "waterfall", name: "Waterfall Chart", icon: Waves },
  { id: "funnel", type: "funnel", name: "Funnel Chart", icon: Filter },
  { id: "scatter", type: "scatter", name: "Scatter Chart", icon: ScatterChart },
  { id: "bubble", type: "bubble", name: "Bubble Chart", icon: Award },
  { id: "filled-map", type: "filled-map", name: "Filled Map", icon: Globe },
  { id: "map", type: "map", name: "Map View", icon: Map },
  // Row 4
  { id: "treemap", type: "treemap", name: "Treemap", icon: Grid },
  { id: "pie", type: "pie", name: "Pie Chart", icon: PieChart },
  { id: "donut", type: "donut", name: "Donut Chart", icon: CircleDot },
  { id: "gauge", type: "gauge", name: "Gauge Chart", icon: Gauge },
  { id: "card", type: "card", name: "Card", icon: FileText },
  { id: "multi-row-card", type: "multi-row-card", name: "Multi-row Card", icon: List },
  // Row 5
  { id: "kpi", type: "kpi", name: "KPI Card", icon: Activity },
  { id: "slicer", type: "slicer", name: "Slicer", icon: SlidersHorizontal },
  { id: "table", type: "table", name: "Table View", icon: Table },
  { id: "matrix", type: "matrix", name: "Matrix", icon: Layout },
  { id: "key-influencers", type: "key-influencers", name: "Key Influencers", icon: Workflow },
  { id: "decomposition-tree", type: "decomposition-tree", name: "Decomposition Tree", icon: Compass },
  // Row 6
  { id: "qa", type: "qa", name: "Q&A", icon: MessageSquare },
  { id: "smart-narrative", type: "smart-narrative", name: "Smart Narrative", icon: HelpCircle },
  { id: "radial-bar", type: "radial-bar", name: "Radial Bar Chart", icon: Sparkles },
  { id: "polar-area", type: "polar-area", name: "Polar Area Chart", icon: Radar },
  { id: "radar", type: "radar", name: "Radar Chart", icon: Shield },
  { id: "heatmap", type: "heatmap", name: "Heatmap", icon: Database },
];

interface ChartPanelCardProps {
  panel: FullChartPanel;
  accent: string;
  isEditing?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  onDelete?: () => void;
  onRename?: (title: string) => void;
  onExpand?: () => void;
}

function ChartPanelCard({
  panel,
  accent,
  isEditing = false,
  isSelected = false,
  onClick,
  onDelete,
  onRename,
  onExpand,
}: ChartPanelCardProps) {
  const panelAccent = panel.accent ?? accent;

  return (
    <Card
      onClick={isEditing ? onClick : undefined}
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
        isEditing ? 'cursor-pointer hover:border-blue-400 hover:shadow-lg hover:-translate-y-0.5' : ''
      } ${
        isSelected ? 'ring-3 ring-blue-500 border-transparent shadow-xl shadow-blue-500/10' : 'border-slate-200/80 shadow-xs'
      }`}
    >
      <div 
        className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5"
        onClick={isEditing ? (e) => e.stopPropagation() : undefined}
      >
        {isEditing ? (
          <input
            type="text"
            value={panel.title}
            onChange={(e) => onRename?.(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="text-sm font-bold text-slate-800 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none rounded-xl px-3 py-1.5 w-full max-w-[280px] transition-all"
            placeholder="Chart Title"
          />
        ) : (
          <h3 className="text-sm font-bold text-slate-800 truncate">{panel.title}</h3>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {isEditing ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.();
              }}
              aria-label="Delete widget"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          ) : (
            <button 
              type="button" 
              onClick={(e) => {
                e.stopPropagation();
                onExpand?.();
              }}
              aria-label="Expand" 
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      
      <div className={`h-[240px] p-4 ${isEditing ? 'pointer-events-none' : ''}`}>
        <DashboardChartRenderer panel={panel} accent={panelAccent} />
      </div>
    </Card>
  );
}

// ─── KPI tile ─────────────────────────────────────────────────────────────────
interface KpiTileProps {
  kpi: {
    label: string;
    value: string;
    change?: string;
    changeUp?: boolean;
  };
  accent: string;
  isEditing?: boolean;
  onDelete?: () => void;
  onRename?: (val: string) => void;
  onValueChange?: (val: string) => void;
}

function KpiTile({
  kpi,
  accent,
  isEditing = false,
  onDelete,
  onRename,
  onValueChange
}: KpiTileProps) {
  return (
    <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs relative group transition-all duration-300">
      {isEditing && (
        <button
          type="button"
          onClick={onDelete}
          className="absolute top-2 right-2 p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
      <CardContent className="flex flex-col gap-1 p-5">
        {isEditing ? (
          <input
            type="text"
            value={kpi.label}
            onChange={(e) => onRename?.(e.target.value)}
            className="text-[11px] font-bold text-slate-400 bg-slate-50 border border-slate-200/60 rounded-lg px-2 py-1 focus:outline-none focus:bg-white focus:border-blue-500 w-full"
          />
        ) : (
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{kpi.label}</span>
        )}

        {isEditing ? (
          <input
            type="text"
            value={kpi.value}
            onChange={(e) => onValueChange?.(e.target.value)}
            className="text-lg font-bold text-slate-800 bg-slate-50 border border-slate-200/60 rounded-lg px-2 py-1 focus:outline-none focus:bg-white focus:border-blue-500 mt-1 w-full max-w-[150px]"
          />
        ) : (
          <span className="text-2xl font-bold text-slate-800 mt-0.5">{kpi.value}</span>
        )}

        {kpi.change && (
          <span className={`flex items-center gap-1 text-xs font-bold ${kpi.changeUp ? "text-emerald-500" : "text-red-400"} mt-0.5`}>
            {kpi.changeUp ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {kpi.change}
          </span>
        )}
        <div className="mt-2 h-1 w-full rounded-full" style={{ backgroundColor: `${accent}20` }}>
          <div className="h-1 rounded-full" style={{ width: "70%", backgroundColor: accent }} />
        </div>
      </CardContent>
    </Card>
  );
}

// ─── props ────────────────────────────────────────────────────────────────────
interface DashboardViewProps {
  dashboardId: string;
  onBack: () => void;
  startInEditMode?: boolean;
}

// ─── main component ───────────────────────────────────────────────────────────
export function DashboardView({ dashboardId, onBack, startInEditMode = false }: DashboardViewProps) {
  const dashboard = useMemo(() => {
    return getDashboardViewById(dashboardId);
  }, [dashboardId]);

  const [editOpen, setEditOpen] = useState(startInEditMode);
  const [panels, setPanels] = useState<FullChartPanel[] | null>(() => {
    if (startInEditMode && dashboard) return dashboard.panels;
    return null;
  });
  const [panelsBackup, setPanelsBackup] = useState<FullChartPanel[] | null>(() => {
    if (startInEditMode && dashboard) return dashboard.panels;
    return null;
  });
  const [kpis, setKpis] = useState<DashboardViewData["kpis"] | null>(() => {
    if (startInEditMode && dashboard) return dashboard.kpis;
    return null;
  });
  const [kpisBackup, setKpisBackup] = useState<DashboardViewData["kpis"] | null>(() => {
    if (startInEditMode && dashboard) return dashboard.kpis;
    return null;
  });
  const [accentColor, setAccentColor] = useState<string | null>(() => {
    if (startInEditMode && dashboard) return dashboard.accent;
    return null;
  });
  const [accentColorBackup, setAccentColorBackup] = useState<string | null>(() => {
    if (startInEditMode && dashboard) return dashboard.accent;
    return null;
  });

  const [history, setHistory] = useState<FullChartPanel[][]>(() => {
    if (startInEditMode && dashboard) return [dashboard.panels];
    return [];
  });
  const [historyIndex, setHistoryIndex] = useState<number>(() => {
    if (startInEditMode && dashboard) return 0;
    return -1;
  });

  const [selectedPanelId, setSelectedPanelId] = useState<string | null>(null);
  const [expandedPanelId, setExpandedPanelId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const activePanels = panels ?? dashboard?.panels ?? [];
  const activeKpis = kpis ?? dashboard?.kpis ?? [];
  const activeAccent = accentColor ?? dashboard?.accent ?? "#2563eb";

  if (!dashboard) {
    return (
      <MainLayout currentPath="/dashboard">
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="text-center">
            <p className="text-lg font-medium text-slate-700">Dashboard not found</p>
            <button
              type="button"
              onClick={onBack}
              className="mt-4 rounded-lg bg-[#091b39] px-4 py-2 text-sm font-medium text-white hover:bg-[#0d2a4f]"
            >
              Back to Library
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  // ─── Handlers for Edit Mode ──────────────────────────────────────────────────
  const updatePanelsWithHistory = (newPanels: FullChartPanel[]) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    setHistory([...nextHistory, newPanels]);
    setHistoryIndex(nextHistory.length);
    setPanels(newPanels);
  };

  const handleStartEdit = () => {
    const initialPanels = panels ?? dashboard.panels;
    setPanelsBackup(initialPanels);
    setKpisBackup(kpis ?? dashboard.kpis);
    setAccentColorBackup(accentColor ?? dashboard.accent);
    
    setHistory([initialPanels]);
    setHistoryIndex(0);
    setEditOpen(true);
  };

  const handleCancelEdit = () => {
    setPanels(panelsBackup);
    setKpis(kpisBackup);
    setAccentColor(accentColorBackup);
    setSelectedPanelId(null);
    setEditOpen(false);
  };

  const handleSave = () => {
    setSelectedPanelId(null);
    setEditOpen(false);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setPanels(history[prevIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setPanels(history[nextIndex]);
    }
  };

  const handleAddChart = () => {
    const currentPanels = [...activePanels];
    const newChart: FullChartPanel = {
      id: `chart-${Date.now()}`,
      title: `Chart ${currentPanels.length + 1}`,
      chartType: "bar",
      series: [
        { label: "Category A", value: 45 },
        { label: "Category B", value: 75 },
        { label: "Category C", value: 30 },
      ],
    };
    updatePanelsWithHistory([...currentPanels, newChart]);
    setSelectedPanelId(newChart.id);
  };

  const handleAddKpi = () => {
    const currentKpis = [...activeKpis];
    const newKpi = {
      label: `Indicator ${currentKpis.length + 1}`,
      value: "0.00",
      change: "+0.0% vs previous period",
      changeUp: true
    };
    setKpis([...currentKpis, newKpi]);
  };

  const handleDeleteKpi = (idx: number) => {
    const updated = activeKpis.filter((_, i) => i !== idx);
    setKpis(updated);
  };

  const handleRenameKpi = (idx: number, val: string) => {
    const updated = activeKpis.map((k, i) => i === idx ? { ...k, label: val } : k);
    setKpis(updated);
  };

  const handleValueChangeKpi = (idx: number, val: string) => {
    const updated = activeKpis.map((k, i) => i === idx ? { ...k, value: val } : k);
    setKpis(updated);
  };

  const handleToggleAccent = () => {
    const colors = ["#2563eb", "#16a34a", "#7c3aed", "#d97706", "#ef4444"];
    const currentIdx = colors.indexOf(activeAccent);
    const nextIdx = (currentIdx + 1) % colors.length;
    setAccentColor(colors[nextIdx]);
  };

  const handleAutoLayout = () => {
    const currentPanels = [...activePanels];
    currentPanels.sort((a, b) => a.title.localeCompare(b.title));
    updatePanelsWithHistory(currentPanels);
  };

  const handleDeleteChart = (id: string) => {
    const updated = activePanels.filter((p) => p.id !== id);
    updatePanelsWithHistory(updated);
    if (selectedPanelId === id) {
      setSelectedPanelId(null);
    }
  };

  const handleRenameChart = (id: string, newTitle: string) => {
    const updated = activePanels.map((p) =>
      p.id === id ? { ...p, title: newTitle } : p
    );
    updatePanelsWithHistory(updated);
  };

  const handleUpdateChartType = (type: FullChartType) => {
    if (!selectedPanelId) return;
    const updated = activePanels.map((p) =>
      p.id === selectedPanelId ? { ...p, chartType: type } : p
    );
    updatePanelsWithHistory(updated);
  };

  return (
    <MainLayout currentPath="/dashboard">
      <div className="flex min-h-screen bg-slate-50/50">
        
        {/* Left Sidebars for Power BI-Style Edit Mode */}
        {editOpen && (
          <div className="w-[300px] bg-white border-r border-slate-200/80 flex flex-col p-5 shrink-0 gap-6 select-none shadow-xl shadow-slate-100 animate-in slide-in-from-left duration-250 relative z-10">
            {/* Tool Bar Section */}
            <div className="bg-slate-50/50 border border-slate-100 p-4 rounded-2xl shadow-xs">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3.5">Tool Bar</h3>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handleAddChart}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-white hover:shadow-xs transition-all text-left font-semibold border border-transparent hover:border-slate-200/60 cursor-pointer"
                >
                  <Plus className="h-4.5 w-4.5 text-blue-500" />
                  Add Widget
                </button>
                <button
                  type="button"
                  onClick={handleAddKpi}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-white hover:shadow-xs transition-all text-left font-semibold border border-transparent hover:border-slate-200/60 cursor-pointer"
                >
                  <Type className="h-4.5 w-4.5 text-emerald-500" />
                  Add KPI Tile
                </button>
                <button
                  type="button"
                  onClick={handleToggleAccent}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-white hover:shadow-xs transition-all text-left font-semibold border border-transparent hover:border-slate-200/60 cursor-pointer"
                >
                  <Palette className="h-4.5 w-4.5 text-purple-500" />
                  Change Theme Accent
                </button>
                
                <div className="h-px bg-slate-200/60 my-1.5" />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={historyIndex <= 0}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer ${
                      historyIndex <= 0
                        ? 'text-slate-300 border-transparent bg-slate-100/50 cursor-not-allowed'
                        : 'text-slate-600 border-slate-200 hover:bg-white hover:shadow-xs hover:border-slate-300'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={historyIndex >= history.length - 1}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer ${
                      historyIndex >= history.length - 1
                        ? 'text-slate-300 border-transparent bg-slate-100/50 cursor-not-allowed'
                        : 'text-slate-600 border-slate-200 hover:bg-white hover:shadow-xs hover:border-slate-300'
                    }`}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Redo
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAutoLayout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold text-slate-600 border border-slate-200 hover:bg-white hover:shadow-xs hover:border-slate-300 transition-all mt-1.5 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Auto Layout (A-Z)
                </button>
              </div>
            </div>

            {/* Visualizations Section */}
            <div className="bg-slate-50/50 border border-slate-100 p-4 rounded-2xl shadow-xs">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Visualizations</h3>
                <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">36 Types</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5 bg-white p-3 rounded-2xl border border-slate-200/60 shadow-xs">
                {VISUALIZATION_OPTIONS.map((opt, index) => {
                  const Icon = opt.icon;
                  const isSelected = selectedPanelId && activePanels.find(p => p.id === selectedPanelId)?.chartType === opt.id;
                  return (
                    <Tooltip key={`${opt.id}-${index}`} title={opt.name} placement="top">
                      <button
                        type="button"
                        onClick={() => handleUpdateChartType(opt.id as FullChartType)}
                        disabled={!selectedPanelId}
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                          !selectedPanelId 
                            ? 'bg-slate-50 text-slate-300 border-transparent cursor-not-allowed'
                            : isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 scale-105'
                            : 'bg-white text-slate-600 border-slate-200/70 hover:bg-slate-50 hover:text-slate-950 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="h-5 w-5 shrink-0" />
                      </button>
                    </Tooltip>
                  );
                })}
              </div>
              {!selectedPanelId && (
                <p className="text-[11px] text-slate-400 mt-3 text-center leading-normal font-semibold">
                  Select any chart panel to unlock all 36 visualization types
                </p>
              )}
            </div>
          </div>
        )}

        {/* Main Dashboard Display area */}
        <div className="flex-1 flex flex-col min-w-0">
          
          {/* top toolbar */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shrink-0 shadow-xs">
            {/* left: breadcrumb */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Library</span>
              </button>
              <span className="text-slate-300">/</span>
              <h2 className="truncate text-sm font-bold text-slate-800">{dashboard.title}</h2>
            </div>

            {/* right: action buttons */}
            <div className="flex items-center gap-2">
              {editOpen ? (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-6 py-2 text-sm font-bold text-white transition-all hover:bg-emerald-700 shadow-lg shadow-emerald-600/10 cursor-pointer"
                  >
                    <Check className="h-4.5 w-4.5" />
                    SAVE
                  </button>
                </>
              ) : (
                <>
                  <ShareDashboardModal
                    trigger={
                      <button
                        type="button"
                        aria-label="Share"
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </button>
                    }
                  />

                  <button
                    type="button"
                    aria-label="Refresh"
                    onClick={() => setRefreshKey((k) => k + 1)}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                  </button>

                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="flex items-center gap-1.5 rounded-xl bg-[#091b39] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0d2a4f] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </>
              )}
            </div>
          </div>

          {/* dashboard body */}
          <section key={refreshKey} className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
            <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">

              {/* title */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">{dashboard.title}</h1>
                  <p className="mt-1 text-sm text-slate-500 font-medium">{dashboard.subtitle}</p>
                </div>
                <DataRefreshWidget
                  refreshKey={refreshKey}
                  onRefresh={() => setRefreshKey((k) => k + 1)}
                />
              </div>

              {/* KPI tiles */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {activeKpis.map((kpi, idx) => (
                  <KpiTile 
                    key={`${kpi.label}-${idx}`} 
                    kpi={kpi} 
                    accent={activeAccent} 
                    isEditing={editOpen}
                    onDelete={() => handleDeleteKpi(idx)}
                    onRename={(val) => handleRenameKpi(idx, val)}
                    onValueChange={(val) => handleValueChangeKpi(idx, val)}
                  />
                ))}
              </div>

              {/* chart grid */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {activePanels.map((panel) => (
                  <ChartPanelCard
                    key={panel.id}
                    panel={panel}
                    accent={activeAccent}
                    isEditing={editOpen}
                    isSelected={editOpen && selectedPanelId === panel.id}
                    onClick={() => setSelectedPanelId(panel.id)}
                    onDelete={() => handleDeleteChart(panel.id)}
                    onRename={(newTitle) => handleRenameChart(panel.id, newTitle)}
                    onExpand={() => setExpandedPanelId(panel.id)}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Expanded Chart Modal */}
      {expandedPanelId && (
        <Modal
          open={!!expandedPanelId}
          onCancel={() => setExpandedPanelId(null)}
          footer={null}
          width={800}
          title={
            <div className="flex flex-col gap-1 pr-6 border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-850">
                {activePanels.find(p => p.id === expandedPanelId)?.title}
              </h3>
              <p className="text-xs text-slate-400 font-semibold">
                Expanded Visualization View
              </p>
            </div>
          }
          centered
        >
          <div className="h-[450px] mt-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-inner">
            {activePanels.find(p => p.id === expandedPanelId) && (
              <DashboardChartRenderer
                panel={activePanels.find(p => p.id === expandedPanelId)!}
                accent={activeAccent}
              />
            )}
          </div>
        </Modal>
      )}
    </MainLayout>
  );
}
