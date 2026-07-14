'use client';

import { useState } from "react";
import {
  X,
  BarChart3,
  LineChart,
  PieChart,
  Table,
  TrendingUp,
  Trash2,
  Plus,
  ChevronRight,
} from "lucide-react";
import type { FullChartPanel } from "../services/DashboardViewData";

interface EditDashboardModalProps {
  dashboardTitle: string;
  panels: FullChartPanel[];
  onClose: () => void;
  onSave: (panels: FullChartPanel[]) => void;
}

const chartIcon: Record<string, React.ElementType> = {
  line: LineChart,
  area: TrendingUp,
  bar: BarChart3,
  horizontalBar: BarChart3,
  pie: PieChart,
  funnel: TrendingUp,
  scatter: LineChart,
  table: Table,
};

export function EditDashboardModal({
  dashboardTitle,
  panels,
  onClose,
  onSave,
}: EditDashboardModalProps) {
  const [chartList, setChartList] = useState<FullChartPanel[]>(panels);

  const handleRename = (id: string, newTitle: string) => {
    setChartList((prev) =>
      prev.map((p) => (p.id === id ? { ...p, title: newTitle } : p)),
    );
  };

  const handleDelete = (id: string) => {
    setChartList((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddChart = () => {
    const newChart: FullChartPanel = {
      id: `chart-${Date.now()}`,
      title: "New Chart",
      chartType: "bar",
      series: [
        { label: "A", value: 40 },
        { label: "B", value: 60 },
        { label: "C", value: 35 },
      ],
    };
    setChartList((prev) => [...prev, newChart]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="mx-4 flex max-h-[85vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold text-slate-900">Edit Dashboard</h2>
            <p className="truncate text-sm text-slate-500">{dashboardTitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* chart list */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-700">
              Charts ({chartList.length})
            </h3>
            <button
              type="button"
              onClick={handleAddChart}
              className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200"
            >
              <Plus className="h-4 w-4" />
              Add Chart
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {chartList.map((chart, idx) => {
              const Icon = chartIcon[chart.chartType] ?? BarChart3;
              return (
                <div
                  key={chart.id}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition-colors hover:border-slate-300"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">{idx + 1}.</span>
                  <input
                    type="text"
                    value={chart.title}
                    onChange={(e) => handleRename(chart.id, e.target.value)}
                    className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm text-slate-700 transition-colors hover:border-slate-200 focus:border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-300"
                  />
                  <button
                    type="button"
                    aria-label="Delete chart"
                    onClick={() => handleDelete(chart.id)}
                    className="shrink-0 rounded-md p-1.5 text-slate-300 transition-colors hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}

            {chartList.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <BarChart3 className="h-10 w-10 text-slate-200" />
                <p className="mt-3 text-sm text-slate-500">No charts yet</p>
                <p className="text-xs text-slate-400">Click &quot;Add Chart&quot; to get started</p>
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(chartList)}
            className="flex items-center gap-1.5 rounded-lg bg-[#091b39] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0d2a4f]"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
