"use client";

import { useState } from "react";
import { Plus, X, Tag, ArrowRight, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SynonymGroup {
  id: string;
  primary: string;
  synonyms: string[];
  linkedTerm: string;
}

const INITIAL: SynonymGroup[] = [
  { id: "1", primary: "Revenue",       synonyms: ["Sales", "Gross Income", "Turnover"],            linkedTerm: "Revenue" },
  { id: "2", primary: "Churn Rate",    synonyms: ["Attrition", "Cancellations"],                   linkedTerm: "Churn Rate" },
  { id: "3", primary: "Active User",   synonyms: ["MAU", "Monthly Active", "Logged-in User"],      linkedTerm: "Active User" },
  { id: "4", primary: "ACV",           synonyms: ["Annual Revenue", "Contract Value"],             linkedTerm: "ACV" },
];

export function SynonymManager({ onClose }: { onClose: () => void }) {
  const [groups, setGroups] = useState<SynonymGroup[]>(INITIAL);
  const [newPrimary, setNewPrimary] = useState("");
  const [newSyn, setNewSyn] = useState("");
  const [addingTo, setAddingTo] = useState<string | null>(null);

  const addGroup = () => {
    if (!newPrimary.trim()) return;
    setGroups((prev) => [...prev, {
      id: String(Date.now()),
      primary: newPrimary.trim(),
      synonyms: newSyn.split(",").map((s) => s.trim()).filter(Boolean),
      linkedTerm: newPrimary.trim(),
    }]);
    setNewPrimary("");
    setNewSyn("");
  };

  const addSynonym = (groupId: string, syn: string) => {
    if (!syn.trim()) return;
    setGroups((prev) => prev.map((g) =>
      g.id === groupId ? { ...g, synonyms: [...g.synonyms, syn.trim()] } : g
    ));
    setAddingTo(null);
  };

  const removeSynonym = (groupId: string, syn: string) => {
    setGroups((prev) => prev.map((g) =>
      g.id === groupId ? { ...g, synonyms: g.synonyms.filter((s) => s !== syn) } : g
    ));
  };

  const removeGroup = (id: string) => setGroups((prev) => prev.filter((g) => g.id !== id));

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[560px] max-h-[80vh] flex flex-col relative">
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100">
          <div>
            <h2 className="text-[15px] font-bold text-gray-900">Manage Synonyms</h2>
            <p className="text-[12px] text-gray-500">Map alternate terms to glossary entries</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-4 flex-1">
          {/* Add new group */}
          <div className="border border-gray-200 rounded-lg p-3 mb-4 bg-gray-50">
            <div className="grid grid-cols-2 gap-2 mb-2">
              <Input
                placeholder="Primary term"
                value={newPrimary}
                onChange={(e) => setNewPrimary(e.target.value)}
                className="h-8 text-[13px] bg-white"
              />
              <Input
                placeholder="Synonyms (comma-separated)"
                value={newSyn}
                onChange={(e) => setNewSyn(e.target.value)}
                className="h-8 text-[13px] bg-white"
              />
            </div>
            <Button size="sm" className="w-full h-8 text-[12px] bg-[#1a2744] hover:bg-[#243460] text-white" onClick={addGroup}>
              <Plus size={12} /> Add Synonym Group
            </Button>
          </div>

          {/* Groups */}
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.id} className="border border-gray-200 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Tag size={13} className="text-blue-500" />
                    <span className="text-[13px] font-semibold text-gray-900">{g.primary}</span>
                    <ArrowRight size={11} className="text-gray-300" />
                    <span className="text-[11px] text-gray-500">{g.linkedTerm}</span>
                  </div>
                  <button onClick={() => removeGroup(g.id)} className="text-gray-300 hover:text-red-500">
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {g.synonyms.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[11px] rounded px-2 py-1">
                      {s}
                      <button onClick={() => removeSynonym(g.id, s)} className="text-blue-400 hover:text-blue-700">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                  {addingTo === g.id ? (
                    <input
                      autoFocus
                      placeholder="add synonym..."
                      className="text-[11px] border border-blue-300 rounded px-2 py-1 h-[24px] w-[120px] focus:outline-none focus:ring-1 focus:ring-blue-400"
                      onBlur={(e) => addSynonym(g.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addSynonym(g.id, (e.target as HTMLInputElement).value);
                        if (e.key === "Escape") setAddingTo(null);
                      }}
                    />
                  ) : (
                    <button
                      onClick={() => setAddingTo(g.id)}
                      className="text-[11px] text-gray-400 hover:text-gray-700 border border-dashed border-gray-300 rounded px-2 py-1"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-6 py-3 border-t border-gray-100">
          <Button size="sm" className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5" onClick={onClose}>
            <Check size={13} /> Done
          </Button>
        </div>
      </div>
    </div>
  );
}
