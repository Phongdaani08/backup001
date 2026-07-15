"use client";

import { useState } from "react";
import { Search, Plus, Trash2, ArrowRight, X, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface JoinMeta {
  id: string;
  sourceTable: string;
  sourceCol: string;
  targetTable: string;
  targetCol: string;
  status: "Verified" | "Draft";
}

const INITIAL_JOINS: JoinMeta[] = [
  { id: "1", sourceTable: "orders", sourceCol: "customer_id", targetTable: "customers", targetCol: "id", status: "Verified" },
  { id: "2", sourceTable: "contracts", sourceCol: "customer_id", targetTable: "customers", targetCol: "id", status: "Verified" },
  { id: "3", sourceTable: "subscriptions", sourceCol: "user_id", targetTable: "users", targetCol: "id", status: "Draft" },
  { id: "4", sourceTable: "events", sourceCol: "user_id", targetTable: "users", targetCol: "id", status: "Verified" },
];

interface Props {
  search: string;
  setSearch: (v: string) => void;
}

export function JoinRelationshipTab({ search, setSearch }: Props) {
  const [joins, setJoins] = useState<JoinMeta[]>(INITIAL_JOINS);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<JoinMeta | null>(null);

  const filtered = joins.filter(
    (j) =>
      j.sourceTable.toLowerCase().includes(search.toLowerCase()) ||
      j.targetTable.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = (data: Omit<JoinMeta, "id" | "status">) => {
    if (editing) {
      setJoins((prev) =>
        prev.map((j) => (j.id === editing.id ? { ...j, ...data } : j))
      );
    } else {
      setJoins((prev) => [
        { ...data, id: String(Date.now()), status: "Draft" },
        ...prev,
      ]);
    }
    setShowModal(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setJoins((prev) => prev.filter((j) => j.id !== id));
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <div className="relative w-[280px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search join tables..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9 text-[12px] border-gray-300 focus-visible:ring-0"
          />
        </div>
        <Button
          size="sm"
          className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5 h-9"
          onClick={() => {
            setEditing(null);
            setShowModal(true);
          }}
        >
          <Plus size={13} strokeWidth={2.5} />
          Add Join Relationship
        </Button>
      </div>

      {/* Table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <ScrollArea className="w-full">
          <div className="min-w-[800px]">
            {/* Header */}
            <div className="grid grid-cols-[200px_80px_200px_140px_1fr] bg-gray-50 border-b border-gray-200">
              {["Source Key", "", "Target Key", "Status", "Actions"].map((h, idx) => (
                <div key={h} className={`px-4 py-2.5 ${idx === 4 ? "flex justify-end" : ""}`}>
                  <span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{h}</span>
                </div>
              ))}
            </div>

            {/* Rows */}
            {filtered.map((j, idx) => (
              <div
                key={j.id}
                className={`grid grid-cols-[200px_80px_200px_140px_1fr] items-center ${
                  idx > 0 ? "border-t border-gray-100" : ""
                }`}
              >
                {/* Source Key */}
                <div className="px-4 py-3">
                  <span className="text-[13px] font-semibold text-gray-900">{j.sourceTable}</span>
                  <span className="text-gray-400 font-mono text-[11px] ml-1.5">({j.sourceCol})</span>
                </div>

                {/* Arrow */}
                <div className="px-4 py-3 flex justify-center text-gray-300">
                  <ArrowRight size={14} />
                </div>

                {/* Target Key */}
                <div className="px-4 py-3">
                  <span className="text-[13px] font-semibold text-gray-900">{j.targetTable}</span>
                  <span className="text-gray-400 font-mono text-[11px] ml-1.5">({j.targetCol})</span>
                </div>

                {/* Status */}
                <div className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    j.status === "Verified"
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-blue-50 text-blue-700 border border-blue-200"
                  }`}>
                    {j.status}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex justify-end px-4 py-3 gap-2">
                  <button
                    onClick={() => {
                      setEditing(j);
                      setShowModal(true);
                    }}
                    className="text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(j.id)}
                    className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-12 text-center text-gray-400 text-[13px]">No join relationships defined.</div>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {showModal && (
        <JoinModal
          item={editing}
          onClose={() => {
            setShowModal(false);
            setEditing(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function JoinModal({
  item,
  onClose,
  onSave,
}: {
  item: JoinMeta | null;
  onClose: () => void;
  onSave: (data: Omit<JoinMeta, "id" | "status">) => void;
}) {
  const [sTable, setSTable] = useState(item?.sourceTable ?? "");
  const [sCol, setSCol] = useState(item?.sourceCol ?? "");
  const [tTable, setTTable] = useState(item?.targetTable ?? "");
  const [tCol, setTCol] = useState(item?.targetCol ?? "");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[460px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-[15px] font-bold text-gray-900 mb-4">
          {item ? "Edit Join Relationship" : "Add Join Relationship"}
        </h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Source Table</label>
              <Input value={sTable} onChange={(e) => setSTable(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="orders" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Source Column</label>
              <Input value={sCol} onChange={(e) => setSCol(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="customer_id" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Target Table</label>
              <Input value={tTable} onChange={(e) => setTTable(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="customers" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Target Column</label>
              <Input value={tCol} onChange={(e) => setTCol(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="id" />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Cancel</Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]"
            onClick={() =>
              onSave({
                sourceTable: sTable,
                sourceCol: sCol,
                targetTable: tTable,
                targetCol: tCol,
              })
            }
            disabled={!sTable || !sCol || !tTable || !tCol}
          >
            {item ? "Save Changes" : "Add Relationship"}
          </Button>
        </div>
      </div>
    </div>
  );
}
