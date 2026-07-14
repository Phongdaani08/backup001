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

type MenuAction = "view" | "edit" | "share" | "delete";

function CardMenu({
  cardId,
  onView,
}: {
  cardId: string;
  onView: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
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
    } else {
      console.log(action, cardId);
    }
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Card options"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-8 z-50 min-w-[130px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {/* View action */}
          <button
            type="button"
            onClick={() => handleAction("view")}
            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50 text-left"
          >
            <Eye className="h-4 w-4" />
            View
          </button>

          {/* Edit action */}
          <button
            type="button"
            onClick={() => handleAction("edit")}
            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50 text-left"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>

          {/* Share action - Integrated with real ShareDashboardModal */}
          <ShareDashboardModal
            trigger={
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50 text-left"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
            }
          />

          {/* Delete action */}
          <button
            type="button"
            onClick={() => handleAction("delete")}
            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-500 transition-colors hover:bg-red-50 text-left"
          >
            <Trash2 className="h-4 w-4" />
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

  const filteredCards = useMemo(
    () =>
      dashboardCards.filter((card) =>
        card.title.toLowerCase().includes(search.toLowerCase()),
      ),
    [search],
  );

  // ── If a dashboard is selected, show the full DashboardView ──────────────
  if (viewingDashboardId) {
    return (
      <DashboardView
        dashboardId={viewingDashboardId}
        onBack={() => setViewingDashboardId(null)}
      />
    );
  }

  return (
    <MainLayout currentPath="/dashboard">
      <section className="px-6 pb-16 pt-8 sm:px-12 lg:pt-12">
        <div className="mx-auto flex w-full max-w-[1552px] flex-col">
          <header className="mx-auto flex w-full max-w-[832px] flex-col items-start gap-4">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-black">
              Dashboard Library
            </h2>

            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search Dashboard"
                placeholder="Search Dashboard..."
                className="h-10 rounded-full border-slate-300 bg-slate-50 pl-11 pr-4 text-sm font-normal text-slate-700 transition-colors placeholder:text-slate-400 focus-visible:border-[#091b39] focus-visible:ring-[#091b39]/30"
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
                  className="h-auto rounded-[20px] px-4 py-2 text-base font-normal leading-6 text-[#001f3f] shadow-[0px_4px_4px_#00000040] transition-all data-[state=on]:bg-white data-[state=on]:text-[#001f3f]"
                >
                  {item.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </header>

          <div className="mt-10 grid grid-cols-1 gap-7 xl:grid-cols-2">
            {filteredCards.length > 0 ? (
              filteredCards.map((card) => (
                <Card
                   key={card.id}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  onClick={() => setViewingDashboardId(card.id)}
                >
                  <CardContent className="p-0">
                    {/* title row with triangle dropdown */}
                    <div
                      className="flex items-center justify-between border-b border-slate-100 px-5 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-medium leading-6 text-slate-900">
                          {card.title}
                        </h3>
                        <p className="truncate text-xs text-slate-400">
                          Updated {card.updatedAt}
                        </p>
                      </div>
                      <CardMenu
                        cardId={card.id}
                        onView={(id) => setViewingDashboardId(id)}
                      />
                    </div>

                    {/* mini-dashboard preview */}
                    <div className="h-[340px] bg-slate-50/50 px-2 py-2">
                      <DashboardChartPreview data={card} />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <Search className="h-10 w-10 text-slate-300" />
                <p className="mt-4 text-base font-medium text-slate-600">
                  No dashboards found
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Try a different search term.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
