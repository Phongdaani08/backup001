"use client";

import { useState } from "react";
import { Search, Plus, Edit2, Trash2, X, ChevronRight, FunctionSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface MetricDef {
  id: string;
  name: string;
  type: "sum" | "avg" | "count" | "ratio" | "custom";
  sql: string;
  unit: string;
  description: string;
  updatedAt: string;
}

const INITIAL: MetricDef[] = [
  { id: "1", name: "Total Revenue",   type: "sum",   sql: "SUM(orders.revenue)",                                          unit: "USD",   description: "Sum of all order revenue.", updatedAt: "2 hrs ago" },
  { id: "2", name: "Avg Order Value", type: "avg",   sql: "AVG(orders.revenue)",                                          unit: "USD",   description: "Average revenue per order.", updatedAt: "1 day ago" },
  { id: "3", name: "Daily Active Users", type: "count", sql: "COUNT(DISTINCT events.user_id) WHERE events.created_at >= NOW() - INTERVAL '1 day'", unit: "users", description: "Unique users active in last 24h.", updatedAt: "3 days ago" },
  { id: "4", name: "Churn Rate",      type: "ratio", sql: "COUNT(CASE WHEN status='cancelled' THEN 1 END) / COUNT(*)",     unit: "%",     description: "Percentage of cancelled subscriptions.", updatedAt: "5 days ago" },
  { id: "5", name: "Net Revenue",     type: "custom", sql: "SUM(orders.revenue) - SUM(orders.refund_amount)",             unit: "USD",   description: "Revenue after refunds.", updatedAt: "1 week ago" },
];

const TYPE_COLORS: Record<MetricDef["type"], string> = {
  sum:    "bg-blue-50 text-blue-700",
  avg:    "bg-green-50 text-green-700",
  count:  "bg-amber-50 text-amber-700",
  ratio:  "bg-purple-50 text-purple-700",
  custom: "bg-slate-100 text-slate-700",
};

interface Props {
  search: string;
  setSearch: (v: string) => void;
}

export function MetricDefinitionsTab({ search, setSearch }: Props) {
  const [metrics, setMetrics] = useState<MetricDef[]>(INITIAL);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<MetricDef | null>(null);

  const filtered = metrics.filter(
    (m) => m.name.toLowerCase().includes(search.toLowerCase()) || m.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = (data: Omit<MetricDef, "id" | "updatedAt">) => {
    if (editing) {
      setMetrics((prev) => prev.map((m) => (m.id === editing.id ? { ...m, ...data } : m)));
    } else {
      setMetrics((prev) => [{ ...data, id: String(Date.now()), updatedAt: "just now" }, ...prev]);
    }
    setShowModal(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => setMetrics((prev) => prev.filter((m) => m.id !== id));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="relative w-[280px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search metrics..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9 text-[12px] border-gray-300 focus-visible:ring-0"
          />
        </div>
        <Button
          size="sm"
          className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5 h-9"
          onClick={() => { setEditing(null); setShowModal(true); }}
        >
          <Plus size={13} strokeWidth={2.5} />
          Add Metric
        </Button>
      </div>

      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <ScrollArea className="w-full">
          <div className="min-w-[820px]">
            <div className="grid grid-cols-[180px_80px_1fr_80px_100px] bg-gray-50 border-b border-gray-200">
              {["Name", "Type", "SQL Expression", "Unit", "Actions"].map((h, i) => (
                <div key={h} className={`px-4 py-2.5 ${i === 4 ? "flex justify-end" : ""}`}>
                  <span className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">{h}</span>
                </div>
              ))}
            </div>
            {filtered.map((m, idx) => (
              <div key={m.id} className={`grid grid-cols-[180px_80px_1fr_80px_100px] items-center ${idx > 0 ? "border-t border-gray-100" : ""}`}>
                <div className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <FunctionSquare size={13} className="text-gray-400 shrink-0" />
                    <span className="text-[13px] font-medium text-gray-900">{m.name}</span>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{m.description}</div>
                </div>
                <div className="px-4 py-3">
                  <span className={`text-[10px] rounded px-1.5 py-0.5 font-medium ${TYPE_COLORS[m.type]}`}>{m.type}</span>
                </div>
                <div className="px-4 py-3">
                  <code className="text-[11px] font-mono text-gray-700 bg-gray-50 rounded px-2 py-1 block">{m.sql}</code>
                </div>
                <div className="px-4 py-3">
                  <span className="text-[12px] text-gray-600">{m.unit}</span>
                </div>
                <div className="flex justify-end px-4 py-3 gap-1.5">
                  <button onClick={() => { setEditing(m); setShowModal(true); }} className="text-gray-400 hover:text-gray-700 p-1">
                    <Edit2 size={13} />
                  </button>
                  <button onClick={() => handleDelete(m.id)} className="text-gray-400 hover:text-red-600 p-1">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-12 text-center text-gray-400 text-[13px]">No metrics found.</div>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {showModal && (
        <MetricModal metric={editing} onClose={() => { setShowModal(false); setEditing(null); }} onSave={handleSave} />
      )}
    </div>
  );
}

function MetricModal({
  metric,
  onClose,
  onSave,
}: {
  metric: MetricDef | null;
  onClose: () => void;
  onSave: (data: Omit<MetricDef, "id" | "updatedAt">) => void;
}) {
  const [name, setName] = useState(metric?.name ?? "");
  const [type, setType] = useState<MetricDef["type"]>(metric?.type ?? "sum");
  const [sql, setSql] = useState(metric?.sql ?? "");
  const [unit, setUnit] = useState(metric?.unit ?? "");
  const [desc, setDesc] = useState(metric?.description ?? "");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[500px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-[15px] font-bold text-gray-900 mb-4">{metric ? "Edit Metric" : "Add Metric"}</h2>
        <div className="space-y-3.5">
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Metric Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9 text-[13px]" placeholder="Total Revenue" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as MetricDef["type"])}
                className="w-full h-9 text-[13px] border border-gray-300 rounded-md px-3 bg-white focus:outline-none focus:ring-1 focus:ring-gray-400"
              >
                {["sum", "avg", "count", "ratio", "custom"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Unit</label>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} className="h-9 text-[13px]" placeholder="USD, %, users" />
            </div>
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">SQL Expression</label>
            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              className="w-full text-[12px] font-mono border border-gray-300 rounded-md px-3 py-2 min-h-[60px] focus:outline-none focus:ring-1 focus:ring-gray-400 bg-gray-50"
              placeholder="SUM(orders.revenue)"
            />
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Description</label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} className="h-9 text-[13px]" placeholder="Sum of all order revenue." />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Cancel</Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]"
            disabled={!name || !sql}
            onClick={() => onSave({ name, type, sql, unit, description: desc })}
          >
            {metric ? "Save Changes" : "Add Metric"}
          </Button>
        </div>
      </div>
    </div>
  );
}
