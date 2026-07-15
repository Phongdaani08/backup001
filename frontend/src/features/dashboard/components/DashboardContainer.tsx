'use client';

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  MoreVertical,
  Eye,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  dashboardCards,
  filterItems,
  type FilterValue,
} from "../services/mockData";
import { DashboardChartPreview } from "./DashboardChartPreview";
import MainLayout from "@/layouts/MainLayout";
import ShareDashboardModal from "./ShareDashboardModal";
import { DashboardView } from "./DashboardView";

// ─── per-card dropdown menu ───────────────────────────────────────────────────

import { Modal } from "antd";

type MenuAction = "view" | "edit" | "share" | "delete";

function CardMenu({
  cardId,
  onView,
  onEdit,
  onShare,
  onDelete,
}: {
  cardId: string;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onShare: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleAction = (action: MenuAction) => {
    if (action === "view") {
      onView(cardId);
    } else if (action === "edit") {
      onEdit(cardId);
    } else if (action === "share") {
      onShare(cardId);
    } else if (action === "delete") {
      onDelete(cardId);
    }
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Card options"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-8 z-50 min-w-[140px] overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xl py-1 animate-in fade-in slide-in-from-top-2 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          {/* View action */}
          <button
            type="button"
            onMouseEnter={() => setHoveredItem("view")}
            onMouseLeave={() => setHoveredItem(null)}
            onClick={() => handleAction("view")}
            className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-left cursor-pointer transition-all ${
              hoveredItem === "view"
                ? "bg-slate-200 text-slate-950 font-bold"
                : "text-slate-700 bg-white"
            }`}
          >
            <Eye className={`h-4 w-4 transition-colors ${hoveredItem === "view" ? "text-slate-800" : "text-slate-400"}`} />
            View
          </button>

          {/* Edit action */}
          <button
            type="button"
            onMouseEnter={() => setHoveredItem("edit")}
            onMouseLeave={() => setHoveredItem(null)}
            onClick={() => handleAction("edit")}
            className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-left cursor-pointer transition-all ${
              hoveredItem === "edit"
                ? "bg-slate-200 text-slate-950 font-bold"
                : "text-slate-700 bg-white"
            }`}
          >
            <Pencil className={`h-4 w-4 transition-colors ${hoveredItem === "edit" ? "text-slate-800" : "text-slate-400"}`} />
            Edit
          </button>

          {/* Share action */}
          <button
            type="button"
            onMouseEnter={() => setHoveredItem("share")}
            onMouseLeave={() => setHoveredItem(null)}
            onClick={() => handleAction("share")}
            className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-left cursor-pointer transition-all ${
              hoveredItem === "share"
                ? "bg-slate-200 text-slate-950 font-bold"
                : "text-slate-700 bg-white"
            }`}
          >
            <Share2 className={`h-4 w-4 transition-colors ${hoveredItem === "share" ? "text-slate-800" : "text-slate-400"}`} />
            Share
          </button>

          <div className="h-px bg-slate-100 my-1" />

          {/* Delete action */}
          <button
            type="button"
            onMouseEnter={() => setHoveredItem("delete")}
            onMouseLeave={() => setHoveredItem(null)}
            onClick={() => handleAction("delete")}
            className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-left cursor-pointer transition-all ${
              hoveredItem === "delete"
                ? "bg-red-500 text-white font-bold"
                : "text-red-500 bg-white"
            }`}
          >
            <Trash2 className={`h-4 w-4 transition-colors ${hoveredItem === "delete" ? "text-white" : "text-red-400"}`} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Dashboard Container ──────────────────────────────────────────────────────

export function DashboardContainer() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");
  const [viewingDashboardId, setViewingDashboardId] = useState<string | null>(null);
  const [startInEditMode, setStartInEditMode] = useState(false);
  const [sharingCardId, setSharingCardId] = useState<string | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [cards, setCards] = useState(dashboardCards);

  const filteredCards = useMemo(
    () =>
      cards.filter((card) =>
        card.title.toLowerCase().includes(search.toLowerCase()),
      ),
    [search, cards],
  );

  const handleDeleteDashboard = (id: string) => {
    Modal.confirm({
      title: "ยืนยันการลบแดชบอร์ด",
      content: "คุณแน่ใจหรือไม่ว่าต้องการลบแดชบอร์ดนี้? การดำเนินการนี้ไม่สามารถยกเลิกได้ในภายหลัง",
      okText: "ลบ",
      cancelText: "ยกเลิก",
      okButtonProps: { danger: true },
      onOk: () => {
        setCards((prev) => prev.filter((c) => c.id !== id));
      },
    });
  };

  // ── If a dashboard is selected, show the full DashboardView ──────────────
  if (viewingDashboardId) {
    return (
      <DashboardView
        dashboardId={viewingDashboardId}
        startInEditMode={startInEditMode}
        onBack={() => {
          setViewingDashboardId(null);
          setStartInEditMode(false);
        }}
      />
    );
  }

  return (
    <MainLayout currentPath="/dashboard">
      <section className="px-6 pb-16 pt-8 sm:px-12 lg:pt-12">
        <div className="mx-auto flex w-full max-w-[1552px] flex-col gap-8">
          
          {/* Header left-aligned matching the max-w-[1552px] width */}
          <header className="flex w-full flex-col items-start gap-4">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-slate-800">
              Dashboard Library
            </h2>

            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search Dashboard"
                placeholder="Search Dashboard..."
                className="h-11 rounded-full border-slate-200/80 bg-slate-50 pl-12 pr-4 text-sm font-medium text-slate-700 transition-colors placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-blue-500/20"
              />
            </div>

            <ToggleGroup
              type="single"
              value={filter}
              onValueChange={(value) => value && setFilter(value as FilterValue)}
              className="justify-start gap-3"
              aria-label="Dashboard filters"
            >
              {filterItems.map((item) => (
                <ToggleGroupItem
                  key={item.value}
                  value={item.value}
                  className="h-auto rounded-full px-5 py-2 text-sm font-semibold leading-normal text-[#001f3f] shadow-xs border border-slate-200/60 transition-all data-[state=on]:bg-blue-600 data-[state=on]:text-white data-[state=on]:border-blue-600"
                >
                  {item.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </header>

          <div className="grid grid-cols-1 gap-7 xl:grid-cols-2">
            {filteredCards.length > 0 ? (
              filteredCards.map((card) => (
                <Card
                  key={card.id}
                  onMouseEnter={() => setHoveredCardId(card.id)}
                  onMouseLeave={() => setHoveredCardId(null)}
                  className={`group/card cursor-pointer overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
                    hoveredCardId === card.id
                      ? "-translate-y-1.5 shadow-xl border-blue-500 ring-4 ring-blue-500/5"
                      : "border-slate-200/80 shadow-sm"
                  }`}
                  onClick={() => {
                    setViewingDashboardId(card.id);
                    setStartInEditMode(false);
                  }}
                >
                  <CardContent className="p-0">
                    {/* title row with options dropdown */}
                    <div
                      className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className={`truncate text-base font-bold leading-normal transition-colors ${
                          hoveredCardId === card.id ? "text-slate-950 font-black" : "text-slate-800"
                        }`}>
                          {card.title}
                        </h3>
                        <p className="truncate text-xs font-semibold text-slate-400 mt-0.5">
                          Updated {card.updatedAt}
                        </p>
                      </div>
                      <CardMenu
                        cardId={card.id}
                        onView={(id) => {
                          setViewingDashboardId(id);
                          setStartInEditMode(false);
                        }}
                        onEdit={(id) => {
                          setViewingDashboardId(id);
                          setStartInEditMode(true);
                        }}
                        onShare={(id) => {
                          setSharingCardId(id);
                        }}
                        onDelete={handleDeleteDashboard}
                      />
                    </div>

                    {/* mini-dashboard preview */}
                    <div className="h-[340px] bg-slate-50/30 px-2 py-2 transition-all group-hover:bg-white">
                      <DashboardChartPreview data={card} />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <Search className="h-10 w-10 text-slate-300" />
                <p className="mt-4 text-base font-semibold text-slate-600">
                  No dashboards found
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-400">
                  Try a different search term.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Share Modal Rendered at Root Level to avoid dropdown-unmount bugs */}
      {sharingCardId && (
        <ShareDashboardModal
          open={sharingCardId !== null}
          onOpenChange={(open) => {
            if (!open) setSharingCardId(null);
          }}
        />
      )}
    </MainLayout>
  );
}
