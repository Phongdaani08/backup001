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
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { getDashboardViewById, type FullChartPanel, type DashboardViewData } from "../services/DashboardViewData";
import { EditDashboardModal } from "./EditDashboardModal";
import ShareDashboardModal from "./ShareDashboardModal";
import MainLayout from "@/layouts/MainLayout";
import { DashboardChartRenderer } from "@/components/ui/charts/DashboardChartRenderer";
import DataRefreshWidget from "@/components/DataRefreshWidget";

function ChartPanelCard({ panel, accent }: { panel: FullChartPanel; accent: string }) {
  const panelAccent = panel.accent ?? accent;

  return (
    <Card className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-medium text-slate-700">{panel.title}</h3>
        <button type="button" aria-label="Expand" className="rounded p-1 text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-500">
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="h-[240px] p-3">
        <DashboardChartRenderer panel={panel} accent={panelAccent} />
      </div>
    </Card>
  );
}

// ─── KPI tile ─────────────────────────────────────────────────────────────────

function KpiTile({ kpi, accent }: { kpi: DashboardViewData["kpis"][number]; accent: string }) {
  return (
    <Card className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <CardContent className="flex flex-col gap-1 p-4">
        <span className="text-xs text-slate-400">{kpi.label}</span>
        <span className="text-xl font-semibold text-slate-900">{kpi.value}</span>
        {kpi.change && (
          <span className={`flex items-center gap-1 text-xs font-medium ${kpi.changeUp ? "text-emerald-500" : "text-red-400"}`}>
            {kpi.changeUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {kpi.change}
          </span>
        )}
        <div className="mt-1 h-1 w-full rounded-full" style={{ backgroundColor: `${accent}20` }}>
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
}

// ─── main component ───────────────────────────────────────────────────────────

export function DashboardView({ dashboardId, onBack }: DashboardViewProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [panels, setPanels] = useState<FullChartPanel[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const dashboard = useMemo(() => {
    return getDashboardViewById(dashboardId);
  }, [dashboardId]);

  const activePanels = panels ?? dashboard?.panels ?? [];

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

  return (
    <MainLayout currentPath="/dashboard">
      <div className="flex min-h-screen flex-col bg-slate-50">

        {/* top toolbar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          {/* left: breadcrumb */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Library</span>
            </button>
            <span className="text-slate-300">/</span>
            <h2 className="truncate text-sm font-medium text-slate-800">{dashboard.title}</h2>
          </div>

          {/* right: action buttons */}
          <div className="flex items-center gap-2">
            {/* Share button — opens ShareDashboardModal */}
            <ShareDashboardModal
              trigger={
                <button
                  type="button"
                  aria-label="Share"
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Share2 className="h-4 w-4" />
                  Share
                </button>
              }
            />

            {/* Refresh button */}
            <button
              type="button"
              aria-label="Refresh"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>

            {/* Edit button */}
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-[#091b39] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#0d2a4f]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          </div>
        </div>

        {/* dashboard body */}
        <section key={refreshKey} className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">

            {/* title */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{dashboard.title}</h1>
                <p className="mt-1 text-sm text-slate-500">{dashboard.subtitle}</p>
              </div>
              <DataRefreshWidget
                refreshKey={refreshKey}
                onRefresh={() => setRefreshKey((k) => k + 1)}
              />
            </div>

            {/* KPI tiles */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {dashboard.kpis.map((kpi) => (
                <KpiTile key={kpi.label} kpi={kpi} accent={dashboard.accent} />
              ))}
            </div>

            {/* chart grid */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {activePanels.map((panel) => (
                <ChartPanelCard key={panel.id} panel={panel} accent={dashboard.accent} />
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Edit Modal */}
      {editOpen && (
        <EditDashboardModal
          dashboardTitle={dashboard.title}
          panels={dashboard.panels}
          onClose={() => setEditOpen(false)}
          onSave={(updated) => {
            setPanels(updated);
            setEditOpen(false);
          }}
        />
      )}
    </MainLayout>
  );
}
