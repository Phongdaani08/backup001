"use client";

import { useState } from "react";
import { CheckCircle, Clock, AlertCircle, RefreshCw, ChevronRight, X, Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface IndexRun {
  id: string;
  version: string;
  startedAt: string;
  duration: string;
  status: "completed" | "in-progress" | "failed";
  assets: { type: string; count: number }[];
}

const RUNS: IndexRun[] = [
  {
    id: "r1",
    version: "v1.2",
    startedAt: "2 hrs ago",
    duration: "4m 12s",
    status: "completed",
    assets: [{ type: "Metrics", count: 12 }, { type: "Glossaries", count: 55 }, { type: "Embeddings", count: 4280 }],
  },
  {
    id: "r2",
    version: "v1.1",
    startedAt: "1 day ago",
    duration: "3m 48s",
    status: "completed",
    assets: [{ type: "Metrics", count: 10 }, { type: "Glossaries", count: 48 }, { type: "Embeddings", count: 3920 }],
  },
  {
    id: "r3",
    version: "v1.0",
    startedAt: "3 days ago",
    duration: "5m 03s",
    status: "completed",
    assets: [{ type: "Metrics", count: 8 }, { type: "Glossaries", count: 40 }, { type: "Embeddings", count: 3100 }],
  },
  {
    id: "r4",
    version: "v0.9-beta",
    startedAt: "1 week ago",
    duration: "6m 27s",
    status: "failed",
    assets: [{ type: "Metrics", count: 0 }, { type: "Glossaries", count: 0 }, { type: "Embeddings", count: 0 }],
  },
];

const STATUS_CONFIG = {
  completed:    { icon: CheckCircle, color: "text-green-600", bg: "bg-green-100", label: "Completed" },
  "in-progress": { icon: Loader2,    color: "text-blue-600",  bg: "bg-blue-100",  label: "In Progress" },
  failed:       { icon: AlertCircle, color: "text-red-600",   bg: "bg-red-100",   label: "Failed" },
};

export function LastIndexingTab() {
  const [runs, setRuns] = useState<IndexRun[]>(RUNS);
  const [selected, setSelected] = useState<IndexRun | null>(null);
  const [reindexing, setReindexing] = useState(false);

  const handleReindex = () => {
    setReindexing(true);
    setTimeout(() => {
      const newRun: IndexRun = {
        id: "r" + Date.now(),
        version: `v${(1.2 + (runs.length - 3) * 0.01).toFixed(2)}`,
        startedAt: "just now",
        duration: "—",
        status: "in-progress",
        assets: [{ type: "Metrics", count: 12 }, { type: "Glossaries", count: 55 }, { type: "Embeddings", count: 0 }],
      };
      setRuns((prev) => [newRun, ...prev]);
      setReindexing(false);
    }, 1500);
  };

  return (
    <div>
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={15} className="text-blue-500" />
            <span className="text-[12px] text-gray-500">Total Embeddings</span>
          </div>
          <p className="text-[22px] font-bold text-gray-900">4,280</p>
          <p className="text-[11px] text-gray-400 mt-1">across all indexed assets</p>
        </div>
        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle size={15} className="text-green-500" />
            <span className="text-[12px] text-gray-500">Last Successful Run</span>
          </div>
          <p className="text-[22px] font-bold text-gray-900">v1.2</p>
          <p className="text-[11px] text-gray-400 mt-1">2 hrs ago · 4m 12s</p>
        </div>
        <div className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <RefreshCw size={15} className="text-gray-500" />
            <span className="text-[12px] text-gray-500">Total Runs</span>
          </div>
          <p className="text-[22px] font-bold text-gray-900">{runs.length}</p>
          <p className="text-[11px] text-gray-400 mt-1">{runs.filter((r) => r.status === "completed").length} completed</p>
        </div>
      </div>

      {/* Reindex button */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-gray-900">Indexing History</h3>
          <p className="text-[12px] text-gray-500">Track and manage vector embedding runs.</p>
        </div>
        <Button
          size="sm"
          className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5 h-9"
          onClick={handleReindex}
          disabled={reindexing}
        >
          {reindexing ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
          {reindexing ? "Starting..." : "Trigger Reindex"}
        </Button>
      </div>

      {/* Runs list */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-[100px_140px_120px_1fr_120px_40px] bg-gray-50 border-b border-gray-200">
          {["Version", "Started", "Duration", "Assets", "Status", ""].map((h, i) => (
            <div key={h} className="px-4 py-2.5">
              <span className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">{h}</span>
            </div>
          ))}
        </div>
        {runs.map((run, idx) => {
          const cfg = STATUS_CONFIG[run.status];
          return (
            <div
              key={run.id}
              className={`grid grid-cols-[100px_140px_120px_1fr_120px_40px] items-center cursor-pointer hover:bg-gray-50 transition-colors ${
                idx > 0 ? "border-t border-gray-100" : ""
              }`}
              onClick={() => setSelected(run)}
            >
              <div className="px-4 py-3">
                <span className="text-[13px] font-mono font-medium text-gray-900">{run.version}</span>
              </div>
              <div className="px-4 py-3 flex items-center gap-1.5">
                <Clock size={12} className="text-gray-400" />
                <span className="text-[12px] text-gray-600">{run.startedAt}</span>
              </div>
              <div className="px-4 py-3">
                <span className="text-[12px] font-mono text-gray-600">{run.duration}</span>
              </div>
              <div className="px-4 py-3 flex items-center gap-3">
                {run.assets.map((a) => (
                  <span key={a.type} className="text-[11px] text-gray-500">
                    <span className="font-medium text-gray-800">{a.count}</span> {a.type}
                  </span>
                ))}
              </div>
              <div className="px-4 py-3">
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${cfg.color}`}>
                  <cfg.icon size={13} className={run.status === "in-progress" ? "animate-spin" : ""} />
                  {cfg.label}
                </span>
              </div>
              <div className="px-4 py-3">
                <ChevronRight size={14} className="text-gray-300" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-[440px] p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelected(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${STATUS_CONFIG[selected.status].bg}`}>
                {(() => { const Icon = STATUS_CONFIG[selected.status].icon; return <Icon size={18} className={STATUS_CONFIG[selected.status].color} />; })()}
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-gray-900">{selected.version}</h2>
                <p className="text-[12px] text-gray-500">{selected.startedAt} · {selected.duration}</p>
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-[12px] font-medium text-gray-700 uppercase tracking-wider mb-2">Assets Indexed</h3>
              {selected.assets.map((a) => (
                <div key={a.type} className="flex justify-between items-center bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-[13px] text-gray-600">{a.type}</span>
                  <span className="text-[13px] font-mono font-medium text-gray-900">{a.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <Button variant="outline" size="sm" className="text-[12px]" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
