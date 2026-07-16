'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/features/auth/components/SessionProvider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Modal } from 'antd';
import {
  LayoutDashboard,
  Clock,
  Settings,
  Plus,
  PanelLeft,
  HelpCircle,
  MessageSquarePlus,
  MoreVertical,
  Share2,
  Pin,
  Pencil,
  Trash2,
  BookOpen,
  Users,
  Shield,
  Bot,
  FileText,
  BarChart,
  Database,
  LogOut
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import SettingsModal from '@/components/SettingsModal';
import { useChatStore } from '@/features/chat/stores/chat.store';

interface SidebarProps {
  collapsed: boolean;
  onCollapse: (collapsed: boolean) => void;
  currentPath: string;
}

interface HistoryItem {
  id: string;
  title: string;
  pinned: boolean;
}

// ---------------------------------------------------------------------------
// Chat-history localStorage helpers
// Security note: Only conversation titles and IDs are stored here — no SQL
// results, no user data, no auth tokens. This is a UI convenience cache so
// the sidebar can render instantly without a round trip. The backend is the
// authoritative source; this cache is always validated/merged on load.
// Max 50 items and 200 chars per title to prevent unbounded storage growth.
// ---------------------------------------------------------------------------
const CHAT_HISTORY_KEY = 'genbi_chat_history';
const CHAT_HISTORY_MAX_ITEMS = 50;
const CHAT_HISTORY_MAX_TITLE_LEN = 200;

function sanitizeHistoryItem(item: any): HistoryItem | null {
  if (!item || typeof item.id !== 'string' || typeof item.title !== 'string') return null;
  return {
    id: item.id.slice(0, 128),
    title: item.title.slice(0, CHAT_HISTORY_MAX_TITLE_LEN),
    pinned: Boolean(item.pinned),
  };
}

function loadChatHistory(): HistoryItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CHAT_HISTORY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .map(sanitizeHistoryItem)
      .filter((x): x is HistoryItem => x !== null)
      .slice(0, CHAT_HISTORY_MAX_ITEMS);
  } catch {
    return null;
  }
}

function saveChatHistory(items: HistoryItem[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(items.slice(0, CHAT_HISTORY_MAX_ITEMS)));
}

const INITIAL_MOCK_HISTORY: HistoryItem[] = [
  { id: "mock-1", title: "Monthly Revenue", pinned: false },
  { id: "mock-2", title: "Top Growth region", pinned: false },
  { id: "mock-3", title: "Margin 5 Years ago", pinned: false },
  { id: "mock-4", title: "Marketing ROI Q3", pinned: false },
  { id: "mock-5", title: "IT Ops Downtime", pinned: false },
  { id: "mock-6", title: "Customer Segment Share", pinned: false },
];

const MOCK_MONTHLY_REVENUE_MESSAGES = [
  {
    id: "user-1",
    role: "user" as const,
    content: "Show me monthly revenue",
    createdAt: new Date().toISOString(),
    progress: []
  },
  {
    id: "assistant-1",
    role: "assistant" as const,
    content: "Found it. Here is the SQL and the monthly revenue trend for the fiscal year.",
    createdAt: new Date().toISOString(),
    artifacts: {
      assumptions: ["Using default public schema", "Revenue calculated as sum of gross sales"],
      sql: "SELECT month, SUM(revenue) FROM sales GROUP BY month ORDER BY month;",
      dashboardSpec: {
        title: "Monthly Revenue Dashboard",
        panels: [
          {
            title: "Monthly Revenue — Year on Year",
            chartType: "area" as const,
            series: [
              { label: "Jan", value: 42 },
              { label: "Feb", value: 48 },
              { label: "Mar", value: 45 },
              { label: "Apr", value: 55 }
            ]
          }
        ]
      }
    },
    progress: []
  }
];

const MOCK_TOP_GROWTH_MESSAGES = [
  {
    id: "user-2",
    role: "user" as const,
    content: "Show me Top Growth Region.",
    createdAt: new Date().toISOString(),
    progress: []
  },
  {
    id: "assistant-2",
    role: "assistant" as const,
    content: "Found it. Here is the SQL and the revenue trend for the fiscal year 2023.",
    createdAt: new Date().toISOString(),
    artifacts: {
      assumptions: ["Grouped by geographic regions", "Sorted by Year-over-Year growth percentage"],
      sql: "SELECT region, growth_pct FROM regional_growth ORDER BY growth_pct DESC;",
      dashboardSpec: {
        title: "Regional Growth Dashboard",
        panels: [
          {
            title: "Top Growth Regions",
            chartType: "horizontalBar" as const,
            series: [
              { label: "North", value: 80 },
              { label: "West", value: 66 },
              { label: "South", value: 54 }
            ]
          }
        ]
      }
    },
    progress: []
  }
];

const MOCK_MARGIN_MESSAGES = [
  {
    id: "user-3",
    role: "user" as const,
    content: "Margin 5 Years ago",
    createdAt: new Date().toISOString(),
    progress: []
  },
  {
    id: "assistant-3",
    role: "assistant" as const,
    content: "Here is the gross margin trend analysis from 5 years ago.",
    createdAt: new Date().toISOString(),
    artifacts: {
      assumptions: ["Based on historical audited financials", "Margin = (Revenue - COGS) / Revenue"],
      sql: "SELECT year, margin_pct FROM historical_margins WHERE year = 2021;",
      dashboardSpec: {
        title: "Historical Margin Dashboard",
        panels: [
          {
            title: "Gross Margin %",
            chartType: "bar" as const,
            series: [
              { label: "2021", value: 34 }
            ]
          }
        ]
      }
    },
    progress: []
  }
];

const MOCK_MARKETING_ROI_MESSAGES = [
  {
    id: "user-4",
    role: "user" as const,
    content: "Show me Marketing ROI Q3",
    createdAt: new Date().toISOString(),
    progress: []
  },
  {
    id: "assistant-4",
    role: "assistant" as const,
    content: "Here is the Marketing ROI analysis for campaigns run in Q3.",
    createdAt: new Date().toISOString(),
    artifacts: {
      assumptions: ["ROI = (Revenue generated - Campaign Cost) / Campaign Cost", "Active campaigns only"],
      sql: "SELECT campaign_name, roi_pct FROM campaigns WHERE quarter = 'Q3' ORDER BY roi_pct DESC;",
      dashboardSpec: {
        title: "Marketing Campaign Performance Dashboard",
        panels: [
          {
            title: "Q3 Campaign ROI %",
            chartType: "bar" as const,
            series: [
              { label: "Email Campaign", value: 45 },
              { label: "Search Ads", value: 32 },
              { label: "Social Media", value: 28 },
              { label: "Influencer Prog", value: 18 }
            ]
          }
        ]
      }
    },
    progress: []
  }
];

const MOCK_IT_OPS_MESSAGES = [
  {
    id: "user-5",
    role: "user" as const,
    content: "IT Ops Downtime",
    createdAt: new Date().toISOString(),
    progress: []
  },
  {
    id: "assistant-5",
    role: "assistant" as const,
    content: "Here is the server downtime analysis for IT Operations.",
    createdAt: new Date().toISOString(),
    artifacts: {
      assumptions: ["Downtime calculated in minutes", "Includes unscheduled downtime incidents"],
      sql: "SELECT server_name, downtime_minutes FROM server_logs ORDER BY downtime_minutes DESC;",
      dashboardSpec: {
        title: "IT Operations Dashboard",
        panels: [
          {
            title: "Server Downtime (Min)",
            chartType: "horizontalBar" as const,
            series: [
              { label: "Database Server", value: 120 },
              { label: "Web Portal API", value: 90 },
              { label: "BFF Proxy Server", value: 35 }
            ]
          }
        ]
      }
    },
    progress: []
  }
];

const MOCK_CUSTOMER_SEGMENT_MESSAGES = [
  {
    id: "user-6",
    role: "user" as const,
    content: "Customer Segment Share",
    createdAt: new Date().toISOString(),
    progress: []
  },
  {
    id: "assistant-6",
    role: "assistant" as const,
    content: "Here is the customer segment distribution analysis.",
    createdAt: new Date().toISOString(),
    artifacts: {
      assumptions: ["Based on active paying accounts in fiscal Q2", "Segments self-selected by organization size"],
      sql: "SELECT segment, percentage FROM customer_segments;",
      dashboardSpec: {
        title: "Revenue Growth Trend Dashboard",
        panels: [
          {
            title: "Customer Segment Share %",
            chartType: "pie" as const,
            slices: [
              { name: "Enterprise", value: 45, color: "#1d4ed8" },
              { name: "Mid-Market", value: 30, color: "#16a34a" },
              { name: "SMB", value: 25, color: "#f59e0b" }
            ],
            series: []
          }
        ]
      }
    },
    progress: []
  }
];

export default function Sidebar({ collapsed, onCollapse, currentPath }: SidebarProps) {
  const router = useRouter();
  const { user, logout } = useSession();
  const t = useTranslations('sidebar');
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = React.useState(false);

  const [history, setHistory] = React.useState<HistoryItem[]>([]);
  const [activeMenuId, setActiveMenuId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [hoveredItemId, setHoveredItemId] = React.useState<string | null>(null);
  const [hoveredMenuPath, setHoveredMenuPath] = React.useState<string | null>(null);

  const chatMessages = useChatStore((state) => state.messages);
  const chatSessionId = useChatStore((state) => state.currentSessionId);
  const lastProcessedMessagesLength = React.useRef(0);

  // การเช็ก Role เพื่อประมวลผลการ Render
  const isAdmin = user?.roles?.includes('admin');

  React.useEffect(() => {
    const saved = loadChatHistory();
    if (saved) {
      // Keep all initial mockup items, then merge user sessions that don't
      // duplicate default mock IDs or titles.
      const merged = [...INITIAL_MOCK_HISTORY];
      saved.forEach((item) => {
        const isDefaultMock = INITIAL_MOCK_HISTORY.some(
          (m) => m.id === item.id || m.title.toLowerCase() === item.title.toLowerCase()
        );
        if (!isDefaultMock) merged.push(item);
      });
      setHistory(merged);
      saveChatHistory(merged);
    } else {
      setHistory(INITIAL_MOCK_HISTORY);
      saveChatHistory(INITIAL_MOCK_HISTORY);
    }
  }, []);

  React.useEffect(() => {
    if (chatMessages.length > 0 && lastProcessedMessagesLength.current === 0) {
      const firstUserMsg = chatMessages.find(m => m.role === 'user');
      if (firstUserMsg) {
        const title = firstUserMsg.content;
        const newSessionId = chatSessionId || `session-${Date.now()}`;
        
        setHistory(prev => {
          if (prev.some(item => item.id === newSessionId || item.title === title)) {
            return prev;
          }
          const newItem: HistoryItem = {
            id: newSessionId,
            title: title.slice(0, CHAT_HISTORY_MAX_TITLE_LEN),
            pinned: false
          };
          const updated = [newItem, ...prev];
          saveChatHistory(updated);
          return updated;
        });
      }
    }
    lastProcessedMessagesLength.current = chatMessages.length;
  }, [chatMessages, chatSessionId]);

  React.useEffect(() => {
    if (!activeMenuId) return;
    const handler = () => setActiveMenuId(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [activeMenuId]);

  const saveHistory = (newList: HistoryItem[]) => {
    setHistory(newList);
    saveChatHistory(newList);
  };

  const handleSelectSession = (item: HistoryItem) => {
    router.push('/chat');
    
    let mockMessages: any[] = [];
    if (item.id === 'mock-1') {
      mockMessages = MOCK_MONTHLY_REVENUE_MESSAGES;
    } else if (item.id === 'mock-2') {
      mockMessages = MOCK_TOP_GROWTH_MESSAGES;
    } else if (item.id === 'mock-3') {
      mockMessages = MOCK_MARGIN_MESSAGES;
    } else if (item.id === 'mock-4') {
      mockMessages = MOCK_MARKETING_ROI_MESSAGES;
    } else if (item.id === 'mock-5') {
      mockMessages = MOCK_IT_OPS_MESSAGES;
    } else if (item.id === 'mock-6') {
      mockMessages = MOCK_CUSTOMER_SEGMENT_MESSAGES;
    } else {
      mockMessages = [
        {
          id: `user-${Date.now()}`,
          role: 'user' as const,
          content: item.title,
          createdAt: new Date().toISOString(),
          progress: []
        }
      ];
    }
    
    useChatStore.setState({
      messages: mockMessages,
      currentSessionId: item.id,
      error: undefined,
      isProcessing: false,
      streamStatus: 'idle'
    });
  };

  const handleTogglePin = (id: string) => {
    const updated = history.map(item =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    );
    saveHistory(updated);
    setActiveMenuId(null);
  };

  const handleRenameSave = (id: string) => {
    if (!editTitle.trim()) {
      setEditingId(null);
      return;
    }
    const updated = history.map(item =>
      item.id === id ? { ...item, title: editTitle.trim() } : item
    );
    saveHistory(updated);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    const updated = history.filter(item => item.id !== id);
    saveHistory(updated);
    setActiveMenuId(null);
    
    const activeSessionId = useChatStore.getState().currentSessionId;
    if (activeSessionId === id) {
      useChatStore.getState().resetConversation();
    }
  };

  const sortedHistory = React.useMemo(() => {
    return [...history].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0;
    });
  }, [history]);

  const userName = user?.name || user?.email?.split('@')[0] || 'User';
  const userFallback = userName.substring(0, 2).toUpperCase();

  // Determine user role label
  const userRole = isAdmin ? (t('administrator') || 'ADMINISTRATOR') : (t('userRole') || 'USER');

  const getLinkClass = (path: string) => {
    const isActive = currentPath === path || (path !== '/dashboard' && currentPath.startsWith(path));
    const isHovered = hoveredMenuPath === path;
    return `flex w-full items-center gap-3 rounded-lg py-3 transition-colors group ${
      collapsed ? 'px-0 justify-center' : 'px-4'
    } ${
      isActive
        ? 'bg-slate-100 font-semibold text-[#091b39]'
        : isHovered
        ? 'bg-slate-100/70 text-[#091b39]'
        : 'text-slate-600'
    }`;
  };

  const getIconClass = (path: string) => {
    const isActive = currentPath === path || (path !== '/dashboard' && currentPath.startsWith(path));
    const isHovered = hoveredMenuPath === path;
    return `h-5 w-5 shrink-0 transition-colors ${
      isActive || isHovered ? 'text-[#091b39]' : 'text-slate-500'
    }`;
  };

  return (
    <aside
      className={`h-screen sticky top-0 z-40 flex flex-col border-r border-slate-300 bg-white transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-[280px]'
      }`}
    >
      {/* Header: Brand name & collapse button */}
      <header className={`flex h-[88px] items-center justify-between pt-6 pb-6 ${collapsed ? 'px-4 justify-center' : 'px-6'}`}>
        {!collapsed && (
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-normal leading-7 tracking-[-0.5px] text-[#091b39] font-semibold">
              AI GenBI
            </h1>
            <p className="text-xs font-normal leading-4 tracking-[0.6px] text-slate-500">
              {t('enterpriseTier') || 'Enterprise Tier'}
            </p>
          </div>
        )}
        <button
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          onClick={() => onCollapse(!collapsed)}
        >
          <PanelLeft className="h-5 w-5 text-slate-500" />
        </button>
      </header>

      {/* Main navigation area */}
      <div className="flex-1 overflow-y-auto px-2">
        <section className="flex flex-col gap-3" aria-label="Primary navigation">
          {/* New Chat Button */}
          {!collapsed ? (
            <Link
              href="/chat"
              onClick={() => {
                useChatStore.getState().resetConversation();
              }}
              className="h-auto w-full justify-start gap-2 rounded-lg py-3 pl-3 pr-4 shadow-[0px_1px_2px_#0000000d] hover:bg-[#0d2a4f] text-white flex items-center transition-all bg-[#091b39]"
            >
              <Plus className="h-4 w-4 shrink-0 text-white" />
              <span className="text-base font-normal leading-6 text-white">
                {(t('newChat') || 'New Chat').replace(/^\+\s*/, '')}
              </span>
            </Link>
          ) : (
            <Link
              href="/chat"
              onClick={() => {
                useChatStore.getState().resetConversation();
              }}
              className="flex w-full items-center justify-center rounded-lg py-3 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <MessageSquarePlus className="h-5 w-5 shrink-0 text-slate-500" />
            </Link>
          )}

         {/* Navigation Links */}
          <nav className="flex flex-col gap-1">

            {/* ---------------- SHARED MENU (Dashboard เห็นทุกคน) ---------------- */}
            <Link
              href="/dashboard"
              className={getLinkClass('/dashboard')}
              onMouseEnter={() => setHoveredMenuPath('/dashboard')}
              onMouseLeave={() => setHoveredMenuPath(null)}
            >
              <LayoutDashboard className={getIconClass('/dashboard')} />
              {!collapsed && <span className="text-base font-normal leading-6">{t('dashboards') || 'Dashboards'}</span>}
            </Link>
            
            {/* ---------------- ADMIN SPECIFIC MENU (เห็นเฉพาะ Admin) ---------------- */}
            {isAdmin && (
              <>
                <Link
                  href="/knowledge-base"
                  className={getLinkClass('/knowledge-base')}
                  onMouseEnter={() => setHoveredMenuPath('/knowledge-base')}
                  onMouseLeave={() => setHoveredMenuPath(null)}
                >
                  <BookOpen className={getIconClass('/knowledge-base')} />
                  {!collapsed && <span className="text-base font-normal leading-6">{t('knowledgeBase') || 'Knowledge Base'}</span>}
                </Link>

                <Link
                  href="/users"
                  className={getLinkClass('/users')}
                  onMouseEnter={() => setHoveredMenuPath('/users')}
                  onMouseLeave={() => setHoveredMenuPath(null)}
                >
                  <Users className={getIconClass('/users')} />
                  {!collapsed && <span className="text-base font-normal leading-6">{t('users') || 'User Management'}</span>}
                </Link>

                <Link
                  href="/roles"
                  className={getLinkClass('/roles')}
                  onMouseEnter={() => setHoveredMenuPath('/roles')}
                  onMouseLeave={() => setHoveredMenuPath(null)}
                >
                  <Shield className={getIconClass('/roles')} />
                  {!collapsed && <span className="text-base font-normal leading-6">{t('roles') || 'Roles'}</span>}
                </Link>

                <Link
                  href="/ai-models"
                  className={getLinkClass('/ai-models')}
                  onMouseEnter={() => setHoveredMenuPath('/ai-models')}
                  onMouseLeave={() => setHoveredMenuPath(null)}
                >
                  <Bot className={getIconClass('/ai-models')} />
                  {!collapsed && <span className="text-base font-normal leading-6">{t('aiModels') || 'AI Models'}</span>}
                </Link>

                <Link
                  href="/audit-logs"
                  className={getLinkClass('/audit-logs')}
                  onMouseEnter={() => setHoveredMenuPath('/audit-logs')}
                  onMouseLeave={() => setHoveredMenuPath(null)}
                >
                  <FileText className={getIconClass('/audit-logs')} />
                  {!collapsed && <span className="text-base font-normal leading-6">{t('auditLogs') || 'Audit Logs'}</span>}
                </Link>

                <Link
                  href="/usage-analytics"
                  className={getLinkClass('/usage-analytics')}
                  onMouseEnter={() => setHoveredMenuPath('/usage-analytics')}
                  onMouseLeave={() => setHoveredMenuPath(null)}
                >
                  <BarChart className={getIconClass('/usage-analytics')} />
                  {!collapsed && <span className="text-base font-normal leading-6">{t('usageAnalytics') || 'Usage Analytics'}</span>}
                </Link>
              </>
            )}

            {/* ---------------- SHARED: HISTORY MENU (Visible to Both User and Admin) ---------------- */}
            {collapsed ? (
              <Link
                href="/history"
                className={`flex w-full items-center justify-center rounded-lg py-3 text-slate-600 hover:bg-slate-50 transition-colors ${
                  currentPath === '/history' ? 'bg-slate-100 font-medium text-slate-900' : ''
                }`}
              >
                <Clock className="h-5 w-5 shrink-0 text-slate-500" />
              </Link>
            ) : (
              <div className="flex flex-col gap-1">
                <div className="border-t border-slate-200 my-2" />
                <div className="px-4 py-1 text-base font-normal leading-6 text-slate-400 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  {t('history') || 'History'}
                </div>
                
                {/* History List */}
                <div className="flex flex-col gap-1">
                  {sortedHistory.map((item) => {
                    const isActive = currentPath === '/chat' && chatSessionId === item.id;
                    const isEditing = editingId === item.id;
                    const isHighlighted = isActive || activeMenuId === item.id;

                    const isHovered = hoveredItemId === item.id;

                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setHoveredItemId(item.id)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        className={`relative flex w-full items-center justify-between rounded-lg py-2 px-4 transition-colors ${
                          isHighlighted
                            ? 'bg-slate-100 font-semibold text-[#091b39]'
                            : isHovered
                            ? 'bg-slate-100/70 text-[#091b39]'
                            : 'text-slate-600'
                        }`}
                      >
                        {isEditing ? (
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => handleRenameSave(item.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleRenameSave(item.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            className="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs font-normal focus:outline-none"
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectSession(item)}
                            className="flex-1 truncate text-left text-sm font-normal pr-6 cursor-pointer"
                          >
                            {item.title}
                          </button>
                        )}

                        {/* 3-dot dropdown trigger */}
                        {!isEditing && (isHovered || activeMenuId === item.id) && (
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 z-10">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(activeMenuId === item.id ? null : item.id);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>
                        )}

                        {/* Actions Menu */}
                        {activeMenuId === item.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-2 top-8 z-50 min-w-[150px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg py-1"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                alert(`Sharing session: ${item.title}`);
                                setActiveMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 text-left"
                            >
                              <Share2 className="h-4 w-4 text-slate-500" />
                              {t('shareChat') || 'Share'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePin(item.id)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 text-left"
                            >
                              <Pin className="h-4 w-4 text-slate-500" />
                              {item.pinned ? (t('unpin') || 'Unpin') : (t('pin') || 'Pin')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(item.id);
                                setEditTitle(item.title);
                                setActiveMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 text-left"
                            >
                              <Pencil className="h-4 w-4 text-slate-500" />
                              {t('rename') || 'Rename'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 text-left"
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                              {t('delete') || 'Delete'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>
        </section>

        {/* Footer/Settings & Profile Area */}
        <section className="flex flex-col gap-1 mt-4" aria-label="Secondary navigation">
          {/* Language Switcher */}
          <div className="mb-2 px-2">
            <LanguageSwitcher collapsed={collapsed} />
          </div>

          {/* Settings Popup Trigger */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            onMouseEnter={() => setHoveredMenuPath('/settings')}
            onMouseLeave={() => setHoveredMenuPath(null)}
            className={`flex w-full items-center gap-3 rounded-lg py-3 transition-colors group border-t border-slate-200 cursor-pointer ${
              collapsed ? 'px-0 justify-center' : 'px-4'
            } ${
              settingsOpen
                ? 'bg-slate-100 font-semibold text-[#091b39]'
                : hoveredMenuPath === '/settings'
                ? 'bg-slate-100/70 text-[#091b39]'
                : 'text-slate-600'
            }`}
          >
            <Settings className={`h-5 w-5 shrink-0 transition-colors ${
              settingsOpen || hoveredMenuPath === '/settings' ? 'text-[#091b39]' : 'text-slate-500'
            }`} />
            {!collapsed && (
              <span className="text-base font-normal leading-6 text-left">
                {t('settings') || 'Settings'}
              </span>
            )}
          </button>

          {/* Admin Specific: Data Sources */}
          {isAdmin && (
            <Link
              href="/data-sources"
              className={getLinkClass('/data-sources')}
              onMouseEnter={() => setHoveredMenuPath('/data-sources')}
              onMouseLeave={() => setHoveredMenuPath(null)}
            >
              <Database className={getIconClass('/data-sources')} />
              {!collapsed && <span className="text-base font-normal leading-6">{t('dataSources') || 'Data Sources'}</span>}
            </Link>
          )}

          {/* Support */}
          <button
            type="button"
            onMouseEnter={() => setHoveredMenuPath('/support')}
            onMouseLeave={() => setHoveredMenuPath(null)}
            className={`flex w-full items-center gap-3 rounded-lg py-3 transition-colors group cursor-pointer ${
              collapsed ? 'px-0 justify-center' : 'px-4'
            } ${
              hoveredMenuPath === '/support'
                ? 'bg-slate-100/70 text-[#091b39]'
                : 'text-slate-600'
            }`}
          >
            <HelpCircle className={`h-5 w-5 shrink-0 transition-colors ${
              hoveredMenuPath === '/support' ? 'text-[#091b39]' : 'text-slate-500'
            }`} />
            {!collapsed && (
              <span className="text-base font-normal leading-6">
                {t('support') || 'Support'}
              </span>
            )}
          </button>

        </section>
      </div>

      {/* Fixed User Profile footer area */}
      <div className={`border-t border-slate-300 bg-white ${collapsed ? 'py-4 px-0 flex justify-center' : 'p-4'}`}>
        <div className={`flex items-center gap-3 ${collapsed ? 'flex-col justify-center px-0 gap-2' : 'px-2'}`}>
          {collapsed ? (
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              title={t('logout') || 'Sign Out'}
              className="group relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-slate-200 hover:border-red-300 hover:bg-red-50 transition-all cursor-pointer"
            >
              <Avatar className="h-full w-full">
                <AvatarFallback className="bg-transparent text-slate-800 font-semibold group-hover:hidden">
                  {userFallback}
                </AvatarFallback>
              </Avatar>
              <LogOut className="absolute hidden group-hover:block h-4 w-4 text-red-600 transition-all" />
            </button>
          ) : (
            <>
              <Avatar className="h-10 w-10 border border-slate-300 bg-slate-200">
                <AvatarFallback className="bg-slate-200 text-slate-800 font-semibold">
                  {userFallback}
                </AvatarFallback>
              </Avatar>
              <div className="flex items-center justify-between flex-1 min-w-0">
                <div className="flex flex-col items-start min-w-0">
                  <p className="whitespace-nowrap text-sm font-semibold leading-5 text-slate-900 truncate max-w-[120px]">
                    {userName}
                  </p>
                  <p className="whitespace-nowrap text-[10px] font-normal leading-[15px] tracking-[0.5px] text-slate-500 uppercase">
                    {userRole}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  aria-label="Sign out"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 transition-all cursor-pointer ml-auto shrink-0 flex items-center justify-center"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Settings Modal */}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Sign Out Confirmation Modal */}
      <Modal
        title={t('confirmLogoutTitle') || 'Confirm Sign Out'}
        open={logoutConfirmOpen}
        onOk={async () => {
          setLogoutConfirmOpen(false);
          await logout();
        }}
        onCancel={() => setLogoutConfirmOpen(false)}
        okText={t('logoutYes') || 'Sign Out'}
        cancelText={t('logoutNo') || 'Cancel'}
        okButtonProps={{ danger: true, style: { borderRadius: '8px', fontWeight: 'bold' } }}
        cancelButtonProps={{ style: { borderRadius: '8px' } }}
      >
        <p className="py-4 text-slate-600 text-sm">
          {t('confirmLogoutMessage') || 'Are you sure you want to sign out of the system?'}
        </p>
      </Modal>
    </aside>
  );
}