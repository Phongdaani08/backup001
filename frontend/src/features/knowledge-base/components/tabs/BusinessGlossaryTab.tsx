"use client";

import { useState } from "react";
import { Search, Plus, Edit2, Trash2, X, ChevronDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  synonyms: string[];
  category: string;
  sourceColumn: string;
  updatedAt: string;
}

const INITIAL: GlossaryTerm[] = [
  { id: "1", term: "Revenue", definition: "Total income from sales before deductions.", synonyms: ["Sales", "Gross Income", "Turnover"], category: "Financial", sourceColumn: "orders.revenue", updatedAt: "2 hrs ago" },
  { id: "2", term: "Churn Rate", definition: "Percentage of customers who cancel in a period.", synonyms: ["Attrition", "Cancellations"], category: "Customer", sourceColumn: "subscriptions.status", updatedAt: "1 day ago" },
  { id: "3", term: "Active User", definition: "A user with at least one session in the last 30 days.", synonyms: ["MAU", "Monthly Active"], category: "Product", sourceColumn: "events.user_id", updatedAt: "3 days ago" },
  { id: "4", term: "ACV", definition: "Annual Contract Value — normalized yearly revenue per contract.", synonyms: ["Annual Revenue", "Contract Value"], category: "Financial", sourceColumn: "contracts.amount", updatedAt: "5 days ago" },
  { id: "5", term: "NPS", definition: "Net Promoter Score — customer satisfaction metric.", synonyms: ["Satisfaction", "Loyalty Score"], category: "Customer", sourceColumn: "surveys.nps_score", updatedAt: "1 week ago" },
];

interface Props {
  search: string;
  setSearch: (v: string) => void;
  onShowSynonyms?: () => void;
}

export function BusinessGlossaryTab({ search, setSearch, onShowSynonyms }: Props) {
  const [terms, setTerms] = useState<GlossaryTerm[]>(INITIAL);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<GlossaryTerm | null>(null);
  const [filterCat, setFilterCat] = useState<string>("All");
  const [showFilter, setShowFilter] = useState(false);

  const categories = ["All", ...Array.from(new Set(terms.map((t) => t.category)))];
  const filtered = terms.filter(
    (t) =>
      (filterCat === "All" || t.category === filterCat) &&
      (t.term.toLowerCase().includes(search.toLowerCase()) ||
        t.definition.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSave = (data: Omit<GlossaryTerm, "id" | "updatedAt">) => {
    if (editing) {
      setTerms((prev) => prev.map((t) => (t.id === editing.id ? { ...t, ...data } : t)));
    } else {
      setTerms((prev) => [
        { ...data, id: String(Date.now()), updatedAt: "just now" },
        ...prev,
      ]);
    }
    setShowModal(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setTerms((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="relative w-[260px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search glossary terms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-9 text-[12px] border-gray-300 focus-visible:ring-0"
            />
          </div>
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="h-9 text-[12px] border-gray-300 flex items-center gap-1.5"
              onClick={() => setShowFilter(!showFilter)}
            >
              <Filter size={12} />
              {filterCat}
              <ChevronDown size={12} />
            </Button>
            {showFilter && (
              <div className="absolute top-11 left-0 z-10 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[140px]">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setFilterCat(c); setShowFilter(false); }}
                    className={`w-full text-left px-3 py-1.5 text-[12px] hover:bg-gray-100 ${
                      filterCat === c ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-[12px] border-gray-300 flex items-center gap-1.5 bg-white text-slate-800 hover:bg-slate-50"
            onClick={onShowSynonyms}
          >
            Manage Synonyms
          </Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5 h-9"
            onClick={() => { setEditing(null); setShowModal(true); }}
          >
            <Plus size={13} strokeWidth={2.5} />
            Add Term
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <ScrollArea className="w-full">
          <div className="min-w-[800px]">
            <div className="grid grid-cols-[150px_1fr_180px_140px_100px] bg-gray-50 border-b border-gray-200">
              {["Term", "Definition", "Synonyms", "Category", "Actions"].map((h, i) => (
                <div key={h} className={`px-4 py-2.5 ${i === 4 ? "flex justify-end" : ""}`}>
                  <span className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">{h}</span>
                </div>
              ))}
            </div>
            {filtered.map((t, idx) => (
              <div
                key={t.id}
                className={`grid grid-cols-[150px_1fr_180px_140px_100px] items-center ${idx > 0 ? "border-t border-gray-100" : ""}`}
              >
                <div className="px-4 py-3">
                  <span className="text-[13px] font-medium text-gray-900">{t.term}</span>
                  <div className="text-[10px] font-mono text-gray-400 mt-0.5">{t.sourceColumn}</div>
                </div>
                <div className="px-4 py-3">
                  <span className="text-[12px] text-gray-600">{t.definition}</span>
                </div>
                <div className="px-4 py-3 flex flex-wrap gap-1">
                  {t.synonyms.map((s) => (
                    <span key={s} className="text-[10px] bg-blue-50 text-blue-700 rounded px-1.5 py-0.5">{s}</span>
                  ))}
                </div>
                <div className="px-4 py-3">
                  <span className="text-[12px] text-gray-600">{t.category}</span>
                </div>
                <div className="flex justify-end px-4 py-3 gap-1.5">
                  <button
                    onClick={() => { setEditing(t); setShowModal(true); }}
                    className="text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-12 text-center text-gray-400 text-[13px]">No terms found.</div>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {showModal && (
        <GlossaryModal
          term={editing}
          onClose={() => { setShowModal(false); setEditing(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function GlossaryModal({
  term,
  onClose,
  onSave,
}: {
  term: GlossaryTerm | null;
  onClose: () => void;
  onSave: (data: Omit<GlossaryTerm, "id" | "updatedAt">) => void;
}) {
  const [t, setT] = useState(term?.term ?? "");
  const [def, setDef] = useState(term?.definition ?? "");
  const [syns, setSyns] = useState(term?.synonyms.join(", ") ?? "");
  const [cat, setCat] = useState(term?.category ?? "");
  const [col, setCol] = useState(term?.sourceColumn ?? "");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[480px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer">
          <X size={18} />
        </button>
        <h2 className="text-[15px] font-bold text-gray-900 mb-4">
          {term ? "Edit Term" : "Add Term"}
        </h2>
        <div className="space-y-3.5">
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Term</label>
            <Input value={t} onChange={(e) => setT(e.target.value)} className="h-9 text-[13px]" placeholder="e.g. Revenue" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Definition</label>
            <textarea
              value={def}
              onChange={(e) => setDef(e.target.value)}
              className="w-full text-[13px] border border-gray-300 rounded-md px-3 py-2 min-h-[70px] focus:outline-none focus:ring-1 focus:ring-gray-400"
              placeholder="Describe the meaning..."
            />
          </div>
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-1 block">Synonyms (comma-separated)</label>
            <Input value={syns} onChange={(e) => setSyns(e.target.value)} className="h-9 text-[13px]" placeholder="Sales, Gross Income" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Category</label>
              <Input value={cat} onChange={(e) => setCat(e.target.value)} className="h-9 text-[13px]" placeholder="Financial" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-gray-700 mb-1 block">Source Column</label>
              <Input value={col} onChange={(e) => setCol(e.target.value)} className="h-9 text-[13px] font-mono" placeholder="table.column" />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px]">Cancel</Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]"
            onClick={() => onSave({
              term: t,
              definition: def,
              synonyms: syns.split(",").map((s) => s.trim()).filter(Boolean),
              category: cat,
              sourceColumn: col,
            })}
            disabled={!t || !def}
          >
            {term ? "Save Changes" : "Add Term"}
          </Button>
        </div>
      </div>
    </div>
  );
}
