"use client";

import { useState } from "react";
import { Search, Plus, Edit2, Trash2, X, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface SqlEntry {
  id: string;
  title: string;
  thaiSubtitle: string;
  sql: string;
  evalBaseline: boolean;
  performance: {
    execTime: string;
    cost: string;
  };
  status: "Verified" | "Draft" | "Deprecated";
}

const INITIAL_QUERIES: SqlEntry[] = [
  {
    id: "1",
    title: "Top customers by sales past 3 months",
    thaiSubtitle: "ยอดขายลูกค้าแยกรายผู้ใช้งานย้อนหลัง 3 เดือน",
    sql: "SELECT c.customer_name, SUM(o.total_amount) AS total_sales\nFROM customers c\nJOIN orders o ON c.customer_id = o.customer_id\nWHERE o.order_date >= {{ time_range }}\nGROUP BY 1\nORDER BY 2 DESC\nLIMIT {{ Limit }};",
    evalBaseline: true,
    performance: { execTime: "1.2s", cost: "$0.05" },
    status: "Verified",
  },
  {
    id: "2",
    title: "Monthly Active Users (MAU) Growth",
    thaiSubtitle: "การเติบโตของผู้ใช้งานประจำเดือน",
    sql: "WITH monthly_users AS (\n  SELECT DATE_TRUNC('month', login_date) AS mth,\n         COUNT(DISTINCT user_id) AS mau\n  FROM user_sessions\n  WHERE login_date >= {{ start_date }}\n  GROUP BY 1\n)\nSELECT mth, mau,\n       LAG(mau) OVER (ORDER BY mth) AS prev_mau\nFROM monthly_users;",
    evalBaseline: false,
    performance: { execTime: "3.4s", cost: "$0.12" },
    status: "Draft",
  },
  {
    id: "3",
    title: "Average-Order-Value-by-Region",
    thaiSubtitle: "ยอดซื้อเฉลี่ยแบ่งตามภูมิภาค (เก่า)",
    sql: "-- DEPRECATED: Use v2 which includes taxes\nSELECT r.region_name, AVG(o.total_amount)\nFROM orders o\nJOIN regions r ON o.region_id = r.id\nWHERE o.order_date >= {{ time_range }}\nGROUP BY 1;",
    evalBaseline: false,
    performance: { execTime: "0.8s", cost: "$0.02" },
    status: "Deprecated",
  },
];

interface Props {
  search: string;
  setSearch: (v: string) => void;
}

export function SqlCatalogTab({ search, setSearch }: Props) {
  const [queries, setQueries] = useState<SqlEntry[]>(INITIAL_QUERIES);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SqlEntry | null>(null);

  const filtered = queries.filter(
    (q) =>
      q.title.toLowerCase().includes(search.toLowerCase()) ||
      q.thaiSubtitle.toLowerCase().includes(search.toLowerCase()) ||
      q.sql.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = (data: Omit<SqlEntry, "id" | "evalBaseline" | "performance" | "status">) => {
    if (editing) {
      setQueries((prev) =>
        prev.map((q) => (q.id === editing.id ? { ...q, ...data } : q))
      );
    } else {
      setQueries((prev) => [
        {
          ...data,
          id: String(Date.now()),
          evalBaseline: false,
          performance: { execTime: "1.0s", cost: "$0.04" },
          status: "Draft",
        },
        ...prev,
      ]);
    }
    setShowModal(false);
    setEditing(null);
  };

  const handleToggleEval = (id: string) => {
    setQueries((prev) =>
      prev.map((q) => (q.id === id ? { ...q, evalBaseline: !q.evalBaseline } : q))
    );
  };

  const handleVerify = (id: string) => {
    setQueries((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: "Verified" } : q))
    );
  };

  const handleRevert = (id: string) => {
    setQueries((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: "Draft" } : q))
    );
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <div className="relative w-[340px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search golden queries by Intent or SQL..."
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
          Add Golden Query
        </Button>
      </div>

      {/* Table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
        <ScrollArea className="w-full">
          <div className="min-w-[900px]">
            {/* Header */}
            <div className="grid grid-cols-[1.2fr_1.8fr_100px_140px_120px_1fr] bg-gray-50 border-b border-gray-200">
              {["Question / Intent", "SQL Code", "Eval Baseline", "Performance", "Status", "Actions"].map((h, i) => (
                <div key={h} className={`px-4 py-2.5 ${i === 5 ? "flex justify-end" : ""}`}>
                  <span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{h}</span>
                </div>
              ))}
            </div>

            {/* Rows */}
            {filtered.map((q, idx) => (
              <div
                key={q.id}
                className={`grid grid-cols-[1.2fr_1.8fr_100px_140px_120px_1fr] items-start py-3 ${
                  idx > 0 ? "border-t border-gray-100" : ""
                }`}
              >
                {/* Question / Intent */}
                <div className="px-4">
                  <h4 className="text-[13px] font-bold text-gray-900 leading-snug">{q.title}</h4>
                  <p className="text-[11px] text-gray-400 mt-1">{q.thaiSubtitle}</p>
                </div>

                {/* SQL Code Box */}
                <div className="px-4">
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-150 font-mono text-[11px] text-gray-700 whitespace-pre overflow-x-auto max-h-[160px] overflow-y-auto leading-normal">
                    {q.sql}
                  </div>
                </div>

                {/* Eval Baseline Checkbox */}
                <div className="px-10 py-1.5 flex justify-start">
                  <input
                    type="checkbox"
                    checked={q.evalBaseline}
                    onChange={() => handleToggleEval(q.id)}
                    className="w-4 h-4 rounded text-blue-900 focus:ring-blue-900 border-gray-300 cursor-pointer"
                  />
                </div>

                {/* Performance */}
                <div className="px-4 text-[12px] text-gray-650 space-y-0.5 py-1">
                  <div>Avg. Exec Time: <span className="font-semibold">{q.performance.execTime}</span></div>
                  <div>Cost: <span className="font-semibold">{q.performance.cost}</span></div>
                </div>

                {/* Status */}
                <div className="px-4 py-1">
                  {q.status === "Verified" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      <span className="w-1 h-1 rounded-full bg-blue-500" />
                      Verified
                    </span>
                  )}
                  {q.status === "Draft" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-gray-50 text-gray-500 border border-gray-200">
                      <span className="w-1 h-1 rounded-full bg-gray-400" />
                      Draft
                    </span>
                  )}
                  {q.status === "Deprecated" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                      <span className="w-1 h-1 rounded-full bg-red-500" />
                      Deprecated
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex justify-end px-4 gap-2.5 py-1">
                  {q.status === "Draft" ? (
                    <>
                      <button
                        onClick={() => handleVerify(q.id)}
                        className="text-gray-500 hover:text-blue-900 flex items-center gap-1 text-[11px] font-semibold cursor-pointer border border-gray-250 px-2 py-1 rounded bg-white hover:bg-slate-50"
                      >
                        <Check size={11} strokeWidth={3} /> Verify
                      </button>
                      <button
                        onClick={() => {
                          setEditing(q);
                          setShowModal(true);
                        }}
                        className="text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                      >
                        <Edit2 size={13} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditing(q);
                          setShowModal(true);
                        }}
                        className="text-gray-500 hover:text-gray-700 flex items-center gap-1 text-[11px] font-semibold cursor-pointer border border-gray-250 px-2 py-1 rounded bg-white hover:bg-slate-50"
                      >
                        <Edit2 size={11} /> Edit
                      </button>
                      <button
                        onClick={() => handleRevert(q.id)}
                        className="text-gray-400 hover:text-blue-900 p-1 cursor-pointer flex items-center gap-1 border border-gray-250 px-2 py-1 rounded bg-white hover:bg-slate-50 text-[11px]"
                        title="Revert to Draft"
                      >
                        <RotateCcw size={11} /> Revert
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-12 text-center text-gray-400 text-[13px]">No golden queries found.</div>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {showModal && (
        <SqlModal
          entry={editing}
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

interface SqlModalProps {
  entry: SqlEntry | null;
  onClose: () => void;
  onSave: (data: { title: string; thaiSubtitle: string; sql: string }) => void;
}

function SqlModal({ entry, onClose, onSave }: SqlModalProps) {
  const [title, setTitle] = useState(entry?.title ?? "");
  const [sub, setSub] = useState(entry?.thaiSubtitle ?? "");
  const [sql, setSql] = useState(entry?.sql ?? "");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[520px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-[15px] font-bold text-gray-900 mb-4">
          {entry ? "Edit Golden Query" : "Add Golden Query"}
        </h2>
        <div className="space-y-4">
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Question / Intent (EN)</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 text-[13px]" placeholder="e.g. Top customers by sales past 3 months" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Subtitle (TH)</label>
            <Input value={sub} onChange={(e) => setSub(e.target.value)} className="h-9 text-[13px]" placeholder="e.g. ยอดขายลูกค้าแยกรายผู้ใช้งานย้อนหลัง 3 เดือน" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">SQL Query</label>
            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              className="w-full text-[12px] font-mono border border-gray-300 rounded-md px-3 py-2 min-h-[120px] focus:outline-none focus:ring-1 focus:ring-gray-400 bg-gray-50"
              placeholder="SELECT ... FROM ...;"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Cancel</Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]"
            onClick={() => onSave({ title, thaiSubtitle: sub, sql })}
            disabled={!title || !sql}
          >
            {entry ? "Save Changes" : "Add Query"}
          </Button>
        </div>
      </div>
    </div>
  );
}
