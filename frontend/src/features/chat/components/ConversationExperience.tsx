'use client';

import { useMemo, useState, useRef, useEffect } from 'react';
import { Button, Input, Layout, Typography } from 'antd';
import { BarChartOutlined, SearchOutlined } from '@ant-design/icons';
import { useChatStore } from '../stores/chat.store';

import { getDashboardViewById, type FullChartPanel } from '@/features/dashboard/services/DashboardViewData';
import { EditDashboardModal } from '@/features/dashboard/components/EditDashboardModal';
import ShareDashboardModal from '@/features/dashboard/components/ShareDashboardModal';
import { DashboardChartRenderer } from '@/components/ui/charts/DashboardChartRenderer';
import {
  Share2,
  RefreshCw,
  Pencil,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

const { Content } = Layout;
const { Text } = Typography;

import { createConversation, listConversations, sendMessageStreaming } from "@/lib/api";
import type { AgentStep, ToolProgress } from "@/lib/types";
import AgentTrace from "@/components/AgentTrace";

type Turn = {
  question: string;
  steps: AgentStep[];
  answer: string;
  reasoning: string;
  tool_progress: ToolProgress[];
  done: boolean;
};

// Cache of the last conversation id used on this device, so a page reload
// doesn't need a round trip to resume. The backend list is still the
// source of truth — see bootstrapConversation below — since the user's
// identity now comes from their session cookie, not a client-supplied id.
//
// Security note: Only the conversation UUID is cached here — not any auth
// token, user data, or query result. The backend validates the session
// cookie on every request, so a tampered cache value at worst causes a
// "conversation not found" error, not an auth bypass.
const STORAGE_KEY = "text2sql_conversation_id";

/** Read and validate the cached conversation ID (must be a UUID). */
function readCachedConversationId(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  // Accept only UUID-shaped strings to prevent cache-poisoning with
  // arbitrary values that could confuse the backend routing.
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return UUID_RE.test(raw) ? raw : null;
}




// Reusable chart rendering is now handled by DashboardChartRenderer

export function ConversationExperience() {

  const [dashboardOpen, setDashboardOpen] = useState(false);
  // Still read from the mock chat store: `messages`/`currentSessionId` feed
  // the dashboard-preview detection below (a message with an
  // artifacts.dashboardSpec, or a mock session id, picks what the aside
  // panel shows). The actual conversation thread below this point is real,
  // driven by `turns` + the backend, not this store.
  const messages = useChatStore((state) => state.messages);
  const currentSessionId = useChatStore((state) => state.currentSessionId);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [authError, setAuthError] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hasConversation = turns.length > 0;

  // Resolve which conversation this session should continue. The backend
  // now scopes conversations to the authenticated user (derived from the
  // session cookie, not a client-supplied user_id), so GET
  // /api/conversations is the source of truth for "which threads are
  // mine" — localStorage is only a fast-path cache to skip that round
  // trip when we already know the id and it's still valid.
  useEffect(() => {
    let cancelled = false;

    async function bootstrapConversation() {
      const cachedId = readCachedConversationId();

      try {
        const conversations = await listConversations();
        if (cancelled) return;

        if (cachedId && conversations.some((c) => c.id === cachedId)) {
          setConversationId(cachedId);
          return;
        }

        if (conversations.length > 0) {
          // Cached id was missing/stale (cleared cookies, different
          // browser, conversation deleted, etc.) — resume the most
          // recently updated thread instead of silently starting a new one.
          const mostRecent = conversations[0];
          localStorage.setItem(STORAGE_KEY, mostRecent.id);
          setConversationId(mostRecent.id);
          return;
        }

        const id = await createConversation([]);
        if (cancelled) return;
        localStorage.setItem(STORAGE_KEY, id);
        setConversationId(id);
      } catch (err: any) {
        if (cancelled) return;
        if (err?.status === 401) {
          // No valid session — every conversation route requires one now,
          // so bounce to login rather than leaving the composer silently
          // disabled with no explanation.
          window.location.href = '/login';
          return;
        }
        console.error('Failed to load or create conversation', err);
        setAuthError(true);
      }
    }

    bootstrapConversation();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  // Sidebar Dashboard Integration
  const [refreshKey, setRefreshKey] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [customPanels, setCustomPanels] = useState<FullChartPanel[] | null>(null);

  const latestDashboardSpec = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((message) => message.artifacts?.dashboardSpec)
        ?.artifacts?.dashboardSpec,
    [messages],
  );

  const dashboardId = useMemo(() => {
    if (currentSessionId === 'mock-1') return 'revenue-growth';
    if (currentSessionId === 'mock-2') return 'revenue-growth';
    if (currentSessionId === 'mock-3') return 'sales-performance';
    if (currentSessionId === 'mock-4') return 'marketing-campaign';
    if (currentSessionId === 'mock-5') return 'it-operations';
    if (currentSessionId === 'mock-6') return 'revenue-growth';
    return 'revenue-growth';
  }, [currentSessionId]);

  const dashboardData = useMemo(() => {
    // 1. Dynamic check: if conversation has an LLM-generated dashboard spec, display it!
    if (latestDashboardSpec) {
      const specPanels = (latestDashboardSpec.panels as any[]) || [];
      const specKpis = (latestDashboardSpec.kpis as any[]) || [
        { label: "Total Revenue (This Year)", value: "8.02M USD", change: "+22.4% vs previous period", changeUp: true },
        { label: "YoY Growth", value: "22.4%", change: "+22.4% vs previous period", changeUp: true },
        { label: "Latest MoM Growth", value: "5.6%", change: "+6.6% vs previous period", changeUp: true },
        { label: "Next Quarter Forecast", value: "+9.1%", change: "+9.1% vs previous period", changeUp: true },
      ];

      const formattedPanels = specPanels.map((p: any, idx: number) => ({
        id: p.id || `gen-panel-${idx}`,
        title: p.title || "Visualization",
        chartType: p.chartType || p.type || "bar",
        series: p.series || [],
        slices: p.slices || [],
        tableHeaders: p.tableHeaders || [],
        tableRows: p.tableRows || [],
        accent: p.accent || "#2563eb",
      }));

      if (formattedPanels.length === 0 && latestDashboardSpec.visualization) {
        const vis = latestDashboardSpec.visualization as any;
        formattedPanels.push({
          id: "gen-panel-single",
          title: vis.title || latestDashboardSpec.title || "Generated Chart",
          chartType: vis.type || "bar",
          series: (latestDashboardSpec.data as any[]) || [],
          slices: [],
          tableHeaders: [],
          tableRows: [],
          accent: "#2563eb",
        });
      }

      return {
        id: "dynamic-dashboard",
        title: latestDashboardSpec.title || "Revenue Growth Trend Dashboard",
        subtitle: latestDashboardSpec.description || "Overview of revenue growth trends for the current fiscal year",
        accent: "#2563eb",
        kpis: specKpis,
        panels: formattedPanels,
      };
    }

    // 2. Fall back to mockData by session ID
    return getDashboardViewById(dashboardId);
  }, [dashboardId, latestDashboardSpec]);

  const activePanels = customPanels ?? dashboardData?.panels ?? [];

  // Reset custom panels when dashboard changes
  const [lastDashboardId, setLastDashboardId] = useState(dashboardId);
  if (dashboardId !== lastDashboardId) {
    setLastDashboardId(dashboardId);
    setCustomPanels(null);
  }

  // Listen to add-to-dashboard custom events from Chat messages
  useEffect(() => {
    const handleAddPanel = (e: Event) => {
      const customEvent = e as CustomEvent;
      const newPanel = customEvent.detail?.panel;
      if (newPanel) {
        setCustomPanels((prev) => {
          const baseList = prev ?? dashboardData?.panels ?? [];
          if (baseList.some((p) => p.title === newPanel.title)) {
            return prev;
          }
          return [...baseList, newPanel];
        });
      }
    };

    window.addEventListener('add-to-dashboard', handleAddPanel);
    return () => window.removeEventListener('add-to-dashboard', handleAddPanel);
  }, [dashboardData]);

  async function handleSend() {
    const question = input.trim();
    if (!question || !conversationId || sending) return;

    setInput("");
    setSending(true);
    setTurns((prev) => [
      ...prev,
      { question, steps: [], tool_progress: [], answer: "", reasoning: "", done: false },
    ]);

    try {
      await sendMessageStreaming(conversationId, question, {
        onStep: (step) => {
          setTurns((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, steps: [...last.steps, step] };
            return next;
          });
        },
        onToken: (token) => {
          setTurns((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, answer: last.answer + token };
            return next;
          });
        },
        onReasoning: (token) => {
          setTurns((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];

            next[next.length - 1] = {
              ...last,
              reasoning: last.reasoning + token,
            };

            return next;
          });
        },
        onToolProgress: (tool_progress) => {
          setTurns((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];

            next[next.length - 1] = {
              ...last,
              tool_progress: [
                ...last.tool_progress,
                tool_progress
              ]
            };

            return next;
          });
        },
        onDone: () => {
          setTurns((prev) => {
            const next = [...prev];
            next[next.length - 1] = { ...next[next.length - 1], done: true };
            return next;
          });
        },
      });
    } catch (err: any) {
      if (err?.status === 401) {
        window.location.href = '/login';
        return;
      }
      console.error(err);
    } finally {
      setSending(false);
    }
  }


  return (
    <>
      <Content className="flex min-h-screen flex-col !bg-[#f7f9fc]">
        <div className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3">
          <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(280px,720px)_minmax(0,1fr)] items-center gap-4">
            <div>
              {hasConversation && (
                <>
                  <Text strong className="text-base text-slate-800">
                    AI GenBI
                  </Text>
                  <div>
                    <Text type="secondary" className="text-xs">
                      Conversation Experience
                    </Text>
                  </div>
                </>
              )}
            </div>
            <Input
              aria-label="Search conversations"
              prefix={<SearchOutlined />}
              placeholder="Find..."
              className="w-full !rounded-full"
            />
            <div className="flex justify-end">
              <Button
                icon={<BarChartOutlined />}
                onClick={() => setDashboardOpen((open) => !open)}
                type={dashboardOpen ? 'primary' : 'default'}
                className={dashboardOpen ? '!bg-[#071a36]' : undefined}
              >
                Dashboard
              </Button>
            </div>
          </div>
        </div>

        <div className="flex h-[calc(100vh-85px)] min-h-0">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="max-w-3xl mx-auto space-y-8">
                {authError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    Couldn't load your conversations. Check your connection and reload the page.
                  </div>
                )}

                {!hasConversation && !authError && (
                  <p className="text-slate-400 text-sm pt-20 text-center">
                    Ask a question about your data. The agent will retrieve schema context, write SQL, and run it for you.
                  </p>
                )}

                {turns.map((turn, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex justify-end">
                      <div className="bg-white border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 max-w-lg shadow-sm">
                        {turn.question}
                      </div>
                    </div>
                    <AgentTrace steps={turn.steps} live={!turn.done && !turn.answer} />
                    {turn.answer && (
                      <p className="text-slate-800 leading-relaxed pl-3">
                        {turn.answer}
                        {!turn.done && (
                          <span className="inline-block w-1.5 h-4 bg-amber/70 ml-0.5 align-middle animate-pulse" />
                        )}
                      </p>
                    )}
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white px-6 py-4">
              <div className="max-w-3xl mx-auto flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="e.g. Which customers had the highest order volume last quarter?"
                  disabled={sending}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-amber/60 disabled:opacity-50"
                />
                <button
                  onClick={handleSend}
                  disabled={sending || !input.trim() || !conversationId}
                  className="px-4 py-2.5 rounded-lg bg-amber text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
                >
                  Ask
                </button>
              </div>
            </div>
          </div>

          {dashboardOpen && (
            <aside className="w-1/2 min-w-0 border-l border-slate-200 bg-white flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 flex-shrink-0">
                <span className="text-2xl font-bold text-slate-900">
                  Dashboard
                </span>
                <div className="flex items-center gap-2">
                  <ShareDashboardModal
                    trigger={
                      <button
                        type="button"
                        className="flex items-center gap-1.5 rounded-lg bg-[#091b39] hover:bg-[#0d2a4f] text-white px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </button>
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setRefreshKey((k) => k + 1)}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#091b39] hover:bg-[#0d2a4f] text-white px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                </div>
              </div>

              {/* Scrollable Dashboard Body */}
              <div key={refreshKey} className="flex-1 overflow-y-auto px-6 py-6 bg-slate-50/50">
                {dashboardData ? (
                  <div className="flex flex-col gap-6">
                    {/* title & subtitle */}
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 leading-tight">{dashboardData.title}</h2>
                      <p className="mt-1 text-xs text-slate-500">{dashboardData.subtitle}</p>
                    </div>

                    {/* KPI Tiles (4 columns as shown in the requested image) */}
                    <div className="grid grid-cols-4 gap-3">
                      {dashboardData.kpis.map((kpi) => (
                        <div key={kpi.label} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm p-4 flex flex-col gap-1">
                          <span className="text-[11px] text-slate-400 font-medium leading-tight">{kpi.label}</span>
                          <span className="text-lg font-bold text-slate-900 leading-none mt-1">{kpi.value}</span>
                          {kpi.change && (
                            <span className={`text-[10px] font-semibold flex items-center gap-0.5 mt-2 ${kpi.changeUp ? "text-emerald-500" : "text-red-400"}`}>
                              {kpi.changeUp ? <ArrowUpRight className="h-3 w-3 shrink-0" /> : <ArrowDownRight className="h-3 w-3 shrink-0" />}
                              {kpi.change}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Chart Grid (2 columns as shown in the requested image) */}
                    <div className="grid grid-cols-2 gap-4">
                      {activePanels.map((panel) => (
                        <div key={panel.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 bg-slate-50/50">
                            <h3 className="text-xs font-semibold text-slate-700 truncate">{panel.title}</h3>
                          </div>
                          <div className="h-[240px] p-3">
                            <DashboardChartRenderer panel={panel} accent={dashboardData.accent} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <p className="text-sm text-slate-500">No dashboard linked to this conversation.</p>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </Content>

      {/* Edit Modal */}
      {editOpen && dashboardData && (
        <EditDashboardModal
          dashboardTitle={dashboardData.title}
          panels={dashboardData.panels}
          onClose={() => setEditOpen(false)}
          onSave={(updated) => {
            setCustomPanels(updated);
            setEditOpen(false);
          }}
        />
      )}
    </>
  );
}
