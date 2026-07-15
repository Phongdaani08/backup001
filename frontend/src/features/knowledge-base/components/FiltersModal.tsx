"use client";

import { useState } from "react";
import { X, Filter, RotateCcw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface FilterState {
  status: string[];
  categories: string[];
  dateRange: string;
  sortBy: string;
}

interface FiltersModalProps {
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  initial?: FilterState;
}

const STATUS_OPTIONS  = ["Synced", "Syncing...", "Not Indexed", "Error"];
const CATEGORY_OPTIONS = ["Financial", "Customer", "Product", "Revenue", "Retention", "Engagement"];
const DATE_RANGES      = ["Last 24 hours", "Last 7 days", "Last 30 days", "All time"];
const SORT_OPTIONS     = ["Newest first", "Oldest first", "Name (A–Z)", "Name (Z–A)"];

export function FiltersModal({ onClose, onApply, initial }: FiltersModalProps) {
  const [status, setStatus] = useState<string[]>(initial?.status ?? []);
  const [categories, setCategories] = useState<string[]>(initial?.categories ?? []);
  const [dateRange, setDateRange] = useState<string>(initial?.dateRange ?? "All time");
  const [sortBy, setSortBy] = useState<string>(initial?.sortBy ?? "Newest first");

  const toggle = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((s) => s !== val) : [...arr, val]);
  };

  const reset = () => {
    setStatus([]);
    setCategories([]);
    setDateRange("All time");
    setSortBy("Newest first");
  };

  const activeCount = status.length + categories.length + (dateRange !== "All time" ? 1 : 0);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[480px] relative">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-600" />
            <h2 className="text-[15px] font-bold text-gray-900">Filters</h2>
            {activeCount > 0 && (
              <span className="text-[10px] bg-blue-100 text-blue-700 rounded-full px-2 py-0.5 font-medium">
                {activeCount} active
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-4 space-y-5 max-h-[60vh] overflow-y-auto">
          {/* Status */}
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-2 block uppercase tracking-wider">Status</label>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => toggle(status, s, setStatus)}
                  className={`text-[12px] rounded-lg px-3 py-1.5 border transition-colors ${
                    status.includes(s)
                      ? "bg-[#1a2744] text-white border-[#1a2744]"
                      : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-2 block uppercase tracking-wider">Categories</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c}
                  onClick={() => toggle(categories, c, setCategories)}
                  className={`text-[12px] rounded-lg px-3 py-1.5 border transition-colors ${
                    categories.includes(c)
                      ? "bg-[#1a2744] text-white border-[#1a2744]"
                      : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Date range */}
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-2 block uppercase tracking-wider">Date Range</label>
            <div className="flex flex-wrap gap-2">
              {DATE_RANGES.map((d) => (
                <button
                  key={d}
                  onClick={() => setDateRange(d)}
                  className={`text-[12px] rounded-lg px-3 py-1.5 border transition-colors ${
                    dateRange === d
                      ? "bg-[#1a2744] text-white border-[#1a2744]"
                      : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div>
            <label className="text-[12px] font-medium text-gray-700 mb-2 block uppercase tracking-wider">Sort By</label>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`text-[12px] rounded-lg px-3 py-1.5 border transition-colors ${
                    sortBy === s
                      ? "bg-[#1a2744] text-white border-[#1a2744]"
                      : "bg-white text-gray-600 border-gray-300 hover:border-gray-400"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100">
          <Button variant="ghost" size="sm" className="text-[12px] text-gray-500 hover:text-gray-700 flex items-center gap-1.5" onClick={reset}>
            <RotateCcw size={12} /> Reset
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-[12px]" onClick={onClose}>Cancel</Button>
            <Button
              size="sm"
              className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5"
              onClick={() => { onApply({ status, categories, dateRange, sortBy }); onClose(); }}
            >
              <Check size={13} /> Apply Filters
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
