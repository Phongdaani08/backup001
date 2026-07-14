"use client";

import { useState } from "react";
import { Search, Plus, Edit2, Trash2, X, Database, Table, Columns3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface SchemaEntry {
  id: string;
  table: string;
  column: string;
  dataType: string;
  description: string;
  updatedAt: string;
}

const INITIAL: SchemaEntry[] = [
  { id: "1", table: "orders",        column: "revenue",        dataType: "numeric(12,2)", description: "Total order value before tax and discounts.", updatedAt: "2 hrs ago" },
  { id: "2", table: "orders",        column: "created_at",     dataType: "timestamptz",   description: "Timestamp when the order was placed.", updatedAt: "1 day ago" },
  { id: "3", table: "subscriptions", column: "status",         dataType: "varchar(20)",   description: "Subscription state: active, cancelled, trial.", updatedAt: "3 days ago" },
  { id: "4", table: "events",        column: "user_id",        dataType: "uuid",          description: "Foreign key to users.id of the acting user.", updatedAt: "5 days ago" },
  { id: "5", table: "contracts",     column: "amount",         dataType: "numeric(10,2)", description: "Annualized contract amount in USD.", updatedAt: "1 week ago" },
  { id: "6", table: "surveys",       column: "nps_score",      dataType: "integer",       description: "NPS score from 0–10 submitted by customer.", updatedAt: "2 weeks ago" },
];

interface Props {
  search: string;
  setSearch: (v: string) => void;
}

export function SchemaContextTab({ search, setSearch }: Props) {
  const [entries, setEntries] = useState<SchemaEntry[]>(INITIAL);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SchemaEntry | null>(null);

  const filtered = entries.filter(
    (e) =>
      e.table.toLowerCase().includes(search.toLowerCase()) ||
      e.column.toLowerCase().includes(search.toLowerCase()) ||
      e.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = (data: Omit<SchemaEntry, "id" | "updatedAt">) => {
    if (editing) {
      setEntries((prev) => prev.map((e) => (e.id === editing.id ? { ...e, ...data } : e)));
    } else {
      setEntries((prev) => [{ ...data, id: String(Date.now()), updatedAt: "just now" }, ...prev]);
    }
    setShowModal(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => setEntries((prev) => prev.filter((e) => e.id !== id));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="relative w-[280px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search tables, columns..."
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
          Add Context
        </Button>
      </div>

      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <ScrollArea className="w-full">
          <div className="min-w-[800px]">
            <div className="grid grid-cols-[140px_160px_160px_1fr_100px] bg-gray-50 border-b border-gray-200">
              {["Table", "Column", "Data Type", "Description", "Actions"].map((h, i) => (
                <div key={h} className={`px-4 py-2.5 ${i === 4 ? "flex justify-end" : ""}`}>
                  <span className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">{h}</span>
                </div>
              ))}
            </div>
            {filtered.map((e, idx) => (
              <div key={e.id} className={`grid grid-cols-[140px_160px_160px_1fr_100px] items-center ${idx > 0 ? "border-t border-gray-100" : ""}`}>
                <div className="px-4 py-3 flex items-center gap-1.5">
                  <Table size={12} className="text-gray-400 shrink-0" />
                  <span className="text-[12px] font-mono text-gray-800">{e.table}</span>
                </div>
                <div className="px-4 py-3 flex items-center gap-1.5">
                  <Columns3 size={12} className="text-gray-400 shrink-0" />
                  <span className="text-[12px] font-mono text-gray-800">{e.column}</span>
                </div>
                <div className="px-4 py-3">
                  <span className="text-[11px] font-mono text-blue-700 bg-blue-50 rounded px-1.5 py-0.5">{e.dataType}</span>
                </div>
                <div className="px-4 py-3">
                  <span className="text-[12px] text-gray-600">{e.description}</span>
                </div>
                <div className="flex justify-end px-4 py-3 gap-1.5">
                  <button onClick={() => { setEditing(e); setShowModal(true); }} className="text-gray-400 hover:text-gray-700 p-1">
                    <Edit2 size={13} />
                  </button>
                  <button onClick={() => handleDelete(e.id)} className="text-gray-400 hover:text-red-600 p-1">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-12 text-center text-gray-400 text-[13px]">No entries found.</div>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {showModal && (
        <SchemaModal entry={editing} onClose={() => { setShowModal(false); setEditing(null); }} onSave={handleSave} />
      )}
    </div>
  );
}

function SchemaModal({
  entry,
  onClose,
  onSave,
}: {
  entry: SchemaEntry | null;
  onClose: () => void;
  onSave: (data: Omit<SchemaEntry, "id" | "updatedAt">) => void;
}) {
  const [table, setTable] = useState(entry?.table ?? "");
  const [col, setCol] = useState(entry?.column ?? "");
  const [type, setType] = useState(entry?.dataType ?? "");
  const [desc, setDesc] = useState(entry?.description ?? "");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[440px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-[15px] font-bold text-gray-900 mb-4">{entry ? "Edit Context" : "Add Schema Context"}</h2>
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Table</label>
              <Input value={table} onChange={(e) => setTable(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="orders" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Column</label>
              <Input value={col} onChange={(e) => setCol(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="revenue" />
            </div>
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Data Type</label>
            <Input value={type} onChange={(e) => setType(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="numeric(12,2)" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Description</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full text-[13px] border border-gray-300 rounded-md px-3 py-2 min-h-[70px] focus:outline-none focus:ring-1 focus:ring-gray-400"
              placeholder="Describe what this column means..."
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Cancel</Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]"
            disabled={!table || !col}
            onClick={() => onSave({ table, column: col, dataType: type, description: desc })}
          >
            {entry ? "Save Changes" : "Add Context"}
          </Button>
        </div>
      </div>
    </div>
  );
}
