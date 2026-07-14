"use client";

import { useState } from "react";
import { Search, Plus, RefreshCw, CheckCircle, XCircle, AlertCircle, X, Loader2, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

// ── Types ──────────────────────────────────────────────────────────────────────
export type ConnectionStatus = "synced" | "syncing" | "not-indexed" | "error";

export interface KbDataSource {
  id: string;
  name: string;
  subtitle: string;
  assets: string;
  status: ConnectionStatus;
  lastIndexed: string;
}

// ── Icons ──────────────────────────────────────────────────────────────────────
function PgIcon() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32">
      <ellipse cx="16" cy="7" rx="10" ry="4.5" fill="#336791" />
      <rect x="6" y="7" width="20" height="16" fill="#336791" />
      <ellipse cx="16" cy="23" rx="10" ry="4.5" fill="#285680" />
      <ellipse cx="16" cy="7" rx="10" ry="4.5" fill="#336791" />
      <ellipse cx="16" cy="7" rx="7.5" ry="3" fill="#4a90c4" />
    </svg>
  );
}
function SnowIcon() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="14" fill="#e8f7fd" />
      <g stroke="#29B5E8" strokeWidth="1.6" strokeLinecap="round">
        <line x1="16" y1="4" x2="16" y2="28" />
        <line x1="4" y1="16" x2="28" y2="16" />
        <line x1="7.5" y1="7.5" x2="24.5" y2="24.5" />
        <line x1="24.5" y1="7.5" x2="7.5" y2="24.5" />
        <line x1="12" y1="9" x2="16" y2="13" /><line x1="20" y1="9" x2="16" y2="13" />
        <line x1="12" y1="23" x2="16" y2="19" /><line x1="20" y1="23" x2="16" y2="19" />
        <line x1="9" y1="12" x2="13" y2="16" /><line x1="9" y1="20" x2="13" y2="16" />
        <line x1="23" y1="12" x2="19" y2="16" /><line x1="23" y1="20" x2="19" y2="16" />
      </g>
      <circle cx="16" cy="16" r="2" fill="#29B5E8" />
    </svg>
  );
}
function BqIcon() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32">
      <rect width="32" height="32" rx="6" fill="#4285F4" />
      <path d="M16 6l8 14H8L16 6z" fill="white" opacity="0.9" />
      <rect x="13" y="18" width="6" height="8" rx="1" fill="white" opacity="0.9" />
    </svg>
  );
}

// ── Status badge ───────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: ConnectionStatus }) {
  const map: Record<ConnectionStatus, { label: string; cls: string; dot: string }> = {
    synced:      { label: "Synced",      cls: "bg-green-100 text-green-800", dot: "bg-green-600" },
    syncing:     { label: "Syncing...",  cls: "bg-blue-100 text-blue-800",   dot: "bg-blue-500" },
    "not-indexed": { label: "Not Indexed", cls: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
    error:       { label: "Error",       cls: "bg-red-100 text-red-700",     dot: "bg-red-500" },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-mono ${cfg.cls}`}>
      {status === "syncing"
        ? <Loader2 size={12} className="animate-spin text-blue-500" />
        : <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      }
      {cfg.label}
    </span>
  );
}

// ── Processing Pipeline modal ─────────────────────────────────────────────────
function ProcessingPipelineModal({ onClose }: { onClose: () => void }) {
  const steps = [
    { label: "Connect to Source", done: true },
    { label: "Schema Discovery", done: true },
    { label: "Chunk & Embed Documents", done: true, active: false },
    { label: "Build Vector Index", done: false, active: true },
    { label: "Sync Glossary Terms", done: false },
    { label: "Finalize & Publish", done: false },
  ];
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[420px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-[15px] font-bold text-gray-900 mb-1">Processing Knowledge Pipeline</h2>
        <p className="text-[12px] text-gray-500 mb-5">Snowflake · Marketing</p>
        <div className="space-y-3">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                s.done ? "bg-green-500" : s.active ? "bg-blue-500" : "bg-gray-200"
              }`}>
                {s.done ? <CheckCircle size={14} className="text-white" strokeWidth={2.5} /> :
                 s.active ? <Loader2 size={12} className="text-white animate-spin" /> :
                 <span className="w-2 h-2 rounded-full bg-gray-400" />}
              </div>
              <span className={`text-[13px] ${s.done ? "text-gray-700" : s.active ? "text-blue-700 font-medium" : "text-gray-400"}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Cancel</Button>
        </div>
      </div>
    </div>
  );
}

// ── Ingestion Complete modal ───────────────────────────────────────────────────
function IngestionCompleteModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[400px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle size={28} className="text-green-600" />
          </div>
          <h2 className="text-[16px] font-bold text-gray-900 mb-2">Ingestion Complete</h2>
          <p className="text-[12px] text-gray-500 mb-1">PostgreSQL · Sales DW</p>
          <p className="text-[12px] text-gray-600 mt-2">
            Successfully indexed <span className="font-semibold text-gray-900">12 metrics</span> and{" "}
            <span className="font-semibold text-gray-900">55 glossary terms</span>.
          </p>
          <div className="mt-4 bg-gray-50 rounded-lg p-3 w-full text-left space-y-1.5">
            <div className="flex justify-between text-[12px]">
              <span className="text-gray-500">Version</span>
              <span className="font-mono text-gray-800">v1.2</span>
            </div>
            <div className="flex justify-between text-[12px]">
              <span className="text-gray-500">Indexed at</span>
              <span className="font-mono text-gray-800">2 hrs ago</span>
            </div>
            <div className="flex justify-between text-[12px]">
              <span className="text-gray-500">Duration</span>
              <span className="font-mono text-gray-800">4m 12s</span>
            </div>
          </div>
        </div>
        <div className="mt-4 flex justify-center">
          <Button size="sm" className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] px-6" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Ingestion Failed modal ─────────────────────────────────────────────────────
function IngestionFailedModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[420px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <div className="flex gap-3 mb-4">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shrink-0">
            <XCircle size={20} className="text-red-600" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-gray-900">Ingestion Failed</h2>
            <p className="text-[12px] text-gray-500">BigQuery · Product Analytics</p>
          </div>
        </div>
        <div className="space-y-2 mb-5">
          {[
            { msg: "Connection timeout: host unreachable after 30s", t: "12:04:31" },
            { msg: "Schema scan failed: permission denied on table `events`", t: "12:04:35" },
            { msg: "Vector embedding job aborted due to upstream error", t: "12:04:36" },
          ].map((e, i) => (
            <div key={i} className="flex items-start gap-2.5 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              <AlertCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-[12px] text-red-800">{e.msg}</p>
                <p className="text-[10px] text-red-400 font-mono mt-0.5">{e.t}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Dismiss</Button>
          <Button size="sm" className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5" onClick={onClose}>
            <RefreshCw size={12} /> Retry Ingestion
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
const DEFAULT_SOURCES: KbDataSource[] = [
  { id: "postgresql", name: "PostgreSQL", subtitle: "Sales DW",          assets: "12 Metrics, 55 Glossaries", status: "synced",       lastIndexed: "v1.2 • 2 hrs ago" },
  { id: "snowflake",  name: "Snowflake",  subtitle: "Marketing",         assets: "8 Metrics, 24 Glossaries",  status: "syncing",      lastIndexed: "v0.9 • In progress" },
  { id: "bigquery",   name: "BigQuery",   subtitle: "Product Analytics", assets: "0 Metrics, 0 Glossaries",   status: "not-indexed",  lastIndexed: "--" },
];

const ICONS: Record<string, React.ReactNode> = {
  postgresql: <PgIcon />,
  snowflake:  <SnowIcon />,
  bigquery:   <BqIcon />,
};

interface KbMainListProps {
  onManageKnowledge?: (source: KbDataSource) => void;
  onShowFilters?: () => void;
}

export function KbMainList({ onManageKnowledge, onShowFilters }: KbMainListProps) {
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"pipeline" | "complete" | "failed" | null>(null);

  const filtered = DEFAULT_SOURCES.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.subtitle.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Topbar */}
      <header className="flex items-center h-[46px] border-b border-slate-200 px-6 shrink-0">
        <span className="text-[13px] text-gray-800">Knowledge Base</span>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8">
        {/* Title row */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[26px] font-bold text-gray-900 tracking-tight leading-tight">
              Knowledge Base &amp; Semantic Layer
            </h1>
            <p className="text-[13px] text-gray-500 mt-1 max-w-lg">
              Manage business glossary, schema contexts, and vector embeddings for GenBI Agent.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* demo buttons to open modals */}
            <Button
              variant="outline"
              size="sm"
              className="text-[11px] border-gray-300"
              onClick={() => setModal("pipeline")}
            >
              Pipeline Demo
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-[11px] border-gray-300"
              onClick={() => setModal("complete")}
            >
              Complete Demo
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-[11px] border-gray-300 text-red-600 hover:text-red-700"
              onClick={() => setModal("failed")}
            >
              Failed Demo
            </Button>
            <Button
              size="sm"
              className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5 h-9 px-4"
            >
              <Plus size={13} strokeWidth={2.5} />
              New Connection
            </Button>
          </div>
        </div>

        {/* Card / Table */}
        <div className="border border-[#c6c6cd] rounded-2xl overflow-hidden shadow-sm">
          {/* Search row */}
          <div className="flex items-center justify-between gap-4 bg-[#f7f9fb] border-b border-[#c6c6cd] px-4 py-3">
            <div className="relative max-w-md flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <Input
                  placeholder="Search data sources..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pl-9 text-[12px] border-[#c6c6cd] bg-white focus-visible:ring-0"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-[12px] border-[#c6c6cd] bg-white text-slate-800 hover:bg-slate-50 flex items-center gap-1.5 shrink-0"
                onClick={onShowFilters}
              >
                <Filter size={13} />
                Filters
              </Button>
            </div>
          </div>

          {/* Table */}
          <ScrollArea className="w-full">
            <div className="min-w-[900px]">
              {/* Header */}
              <div className="grid grid-cols-[190px_220px_170px_190px_1fr] bg-white border-b border-[#c6c6cd]">
                {["Data Source", "Knowledge Assets", "Vector Index Status", "Last Indexed", "Actions"].map((h, i) => (
                  <div key={h} className={`px-4 py-3 ${i === 4 ? "flex justify-end" : ""}`}>
                    <span className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">{h}</span>
                  </div>
                ))}
              </div>
              {/* Rows */}
              {filtered.map((src, idx) => (
                <div
                  key={src.id}
                  className={`grid grid-cols-[190px_220px_170px_190px_1fr] items-center ${idx > 0 ? "border-t border-[#c6c6cd]/50" : ""}`}
                >
                  {/* Source */}
                  <div className="flex items-center gap-3 px-4 py-4">
                    <div className="shrink-0">{ICONS[src.id]}</div>
                    <div>
                      <div className="text-[13px] text-gray-900">{src.name}</div>
                      <div className="text-[11px] text-gray-500">{src.subtitle}</div>
                    </div>
                  </div>
                  {/* Assets */}
                  <div className="px-8 py-4">
                    <span className="text-[13px] text-gray-600">{src.assets}</span>
                  </div>
                  {/* Status */}
                  <div className="px-4 py-4">
                    <StatusBadge status={src.status} />
                  </div>
                  {/* Last indexed */}
                  <div className="px-4 py-4">
                    <span className="text-[12px] font-mono text-gray-600">{src.lastIndexed}</span>
                  </div>
                  {/* Actions */}
                  <div className="flex justify-end px-4 py-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-[12px] border-[#c6c6cd] text-slate-800 hover:bg-slate-50"
                      onClick={() => onManageKnowledge?.(src)}
                    >
                      Manage Knowledge
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      {/* Modals */}
      {modal === "pipeline"  && <ProcessingPipelineModal onClose={() => setModal(null)} />}
      {modal === "complete"  && <IngestionCompleteModal  onClose={() => setModal(null)} />}
      {modal === "failed"    && <IngestionFailedModal    onClose={() => setModal(null)} />}
    </div>
  );
}
