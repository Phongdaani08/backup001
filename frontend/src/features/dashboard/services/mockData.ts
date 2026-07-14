/**
 * Mockup data for the Dashboard Warehouse.
 *
 * To connect a real backend:
 *  - Replace each `dashboardCards` entry's `kpis`, `panels[].series`, and
 *    `panels[].slices` with data fetched from your API / Supabase query.
 *  - The shape (DashboardCardData) must remain the same — the UI reads only
 *    from these exports, so swapping the values here is the single integration point.
 */

// ─── primitive chart types ────────────────────────────────────────────────────

export type ChartType = "line" | "bar" | "horizontalBar" | "area" | "pie" | "funnel" | "scatter";

export interface SeriesPoint {
  label: string;
  value: number;
  value2?: number; // optional second series (e.g. candlestick high/low)
}

export interface PieSlice {
  name: string;
  value: number;
  color?: string;
}

// ─── KPI tile shown across the top of every card ─────────────────────────────

export interface KpiTile {
  label: string;
  value: string;
  change?: string;      // e.g. "+5.2%"
  changeUp?: boolean;   // true = green, false = red
}

// ─── one chart panel inside the mini-dashboard preview ───────────────────────

export interface ChartPanel {
  title: string;
  chartType: ChartType;
  series: SeriesPoint[];
  slices?: PieSlice[];
  /** optional accent colour override; falls back to the card's accent */
  accent?: string;
}

// ─── top-level card ───────────────────────────────────────────────────────────

export interface DashboardCardData {
  id: string;
  title: string;
  description: string;
  updatedAt: string;
  accent: string;
  kpis: KpiTile[];
  panels: ChartPanel[];
}

// ─── card data (swap series/slices with real API responses) ───────────────────

export const dashboardCards: DashboardCardData[] = [
  // ── 1. Revenue Growth Trend ──────────────────────────────────────────────
  {
    id: "revenue-growth",
    title: "Revenue Growth Trend Dashboard",
    description: "Monthly revenue trend across all regions",
    updatedAt: "2 hours ago",
    accent: "#2563eb",
    kpis: [
      { label: "Total Revenue", value: "$8.03M USD", change: "+22.4%", changeUp: true },
      { label: "Growth Rate", value: "22.4%", change: "+5.6%", changeUp: true },
      { label: "Avg MoM", value: "5.6%", change: "+0.1%", changeUp: true },
    ],
    panels: [
      {
        title: "Monthly Revenue — Year on Year",
        chartType: "area",
        accent: "#2563eb",
        series: [
          { label: "Jan", value: 42, value2: 35 },
          { label: "Feb", value: 48, value2: 40 },
          { label: "Mar", value: 45, value2: 38 },
          { label: "Apr", value: 55, value2: 44 },
          { label: "May", value: 58, value2: 48 },
          { label: "Jun", value: 62, value2: 52 },
          { label: "Jul", value: 70, value2: 55 },
          { label: "Aug", value: 75, value2: 60 },
        ],
      },
      {
        title: "Monthly Comparison Gross Rev.",
        chartType: "bar",
        accent: "#16a34a",
        series: [
          { label: "Jan", value: 42 },
          { label: "Feb", value: 48 },
          { label: "Mar", value: 45 },
          { label: "Apr", value: 55 },
          { label: "May", value: 58 },
          { label: "Jun", value: 62 },
          { label: "Jul", value: 70 },
        ],
      },
      {
        title: "Revenue Share by Product",
        chartType: "pie",
        slices: [
          { name: "Product A", value: 38, color: "#1d4ed8" },
          { name: "Product B", value: 27, color: "#0ea5e9" },
          { name: "Product C", value: 20, color: "#22d3ee" },
          { name: "Others", value: 15, color: "#d1d5db" },
        ],
        series: [],
      },
      {
        title: "Top Growth Regions",
        chartType: "horizontalBar",
        accent: "#2563eb",
        series: [
          { label: "North", value: 80 },
          { label: "West", value: 66 },
          { label: "South", value: 54 },
          { label: "East", value: 42 },
          { label: "Central", value: 30 },
        ],
      },
    ],
  },

  // ── 2. Sales Performance ─────────────────────────────────────────────────
  {
    id: "sales-performance",
    title: "Sales Performance Dashboard",
    description: "Quarterly sales by product category",
    updatedAt: "5 hours ago",
    accent: "#0d9488",
    kpis: [
      { label: "Total Sales", value: "$6.26M", change: "+10%", changeUp: true },
      { label: "Units Sold", value: "2,983", change: "-2%", changeUp: false },
      { label: "Avg Deal", value: "$2,098", change: "+8%", changeUp: true },
    ],
    panels: [
      {
        title: "Sales Funnel by Stage",
        chartType: "funnel",
        accent: "#0d9488",
        series: [
          { label: "Leads", value: 100 },
          { label: "Qualified", value: 72 },
          { label: "Proposal", value: 50 },
          { label: "Won", value: 28 },
        ],
      },
      {
        title: "Revenue by Category",
        chartType: "horizontalBar",
        accent: "#0d9488",
        series: [
          { label: "Electronics", value: 90 },
          { label: "Apparel", value: 72 },
          { label: "Home", value: 58 },
          { label: "Beauty", value: 44 },
          { label: "Sports", value: 30 },
        ],
      },
      {
        title: "Quarterly Breakdown",
        chartType: "bar",
        accent: "#14b8a6",
        series: [
          { label: "Q1", value: 58 },
          { label: "Q2", value: 74 },
          { label: "Q3", value: 66 },
          { label: "Q4", value: 82 },
        ],
      },
      {
        title: "Category Share",
        chartType: "pie",
        slices: [
          { name: "Electronics", value: 35, color: "#0d9488" },
          { name: "Apparel", value: 25, color: "#2dd4bf" },
          { name: "Home", value: 20, color: "#99f6e4" },
          { name: "Other", value: 20, color: "#d1fae5" },
        ],
        series: [],
      },
    ],
  },

  // ── 3. Marketing Campaign Performance ────────────────────────────────────
  {
    id: "marketing-campaign",
    title: "Marketing Campaign Performance Dashboard",
    description: "Budget allocation and campaign efficiency",
    updatedAt: "1 day ago",
    accent: "#d97706",
    kpis: [
      { label: "Total Spend", value: "286K USD", change: "+3.0%", changeUp: true },
      { label: "Conversions", value: "5,645", change: "+12%", changeUp: true },
      { label: "CPA", value: "29.4 USD", change: "-5%", changeUp: true },
    ],
    panels: [
      {
        title: "Ad Spend by Channel",
        chartType: "bar",
        accent: "#d97706",
        series: [
          { label: "Social", value: 88 },
          { label: "Search", value: 72 },
          { label: "Display", value: 55 },
          { label: "Email", value: 38 },
          { label: "Video", value: 30 },
          { label: "Other", value: 18 },
        ],
      },
      {
        title: "Budget Allocation",
        chartType: "pie",
        slices: [
          { name: "Social", value: 35, color: "#d97706" },
          { name: "Search", value: 25, color: "#f59e0b" },
          { name: "Display", value: 20, color: "#fbbf24" },
          { name: "Email", value: 12, color: "#fcd34d" },
          { name: "Other", value: 8, color: "#fef3c7" },
        ],
        series: [],
      },
      {
        title: "Conversion Funnel",
        chartType: "funnel",
        accent: "#b45309",
        series: [
          { label: "Impressions", value: 100 },
          { label: "Clicks", value: 60 },
          { label: "Leads", value: 35 },
          { label: "Converted", value: 18 },
        ],
      },
      {
        title: "Spend vs Conversions",
        chartType: "scatter",
        accent: "#d97706",
        series: [
          { label: "Jan", value: 30 },
          { label: "Feb", value: 45 },
          { label: "Mar", value: 28 },
          { label: "Apr", value: 60 },
          { label: "May", value: 52 },
          { label: "Jun", value: 70 },
          { label: "Jul", value: 40 },
        ],
      },
    ],
  },

  // ── 4. IT Operations ─────────────────────────────────────────────────────
  {
    id: "it-operations",
    title: "IT Operations Dashboard",
    description: "Infrastructure health and incident tracking",
    updatedAt: "3 hours ago",
    accent: "#7c3aed",
    kpis: [
      { label: "Uptime", value: "99.4%", change: "+0.1%", changeUp: true },
      { label: "Avg Response", value: "70k ms", change: "-12%", changeUp: true },
      { label: "Incidents", value: "1", change: "-3", changeUp: true },
    ],
    panels: [
      {
        title: "Service Uptime",
        chartType: "pie",
        slices: [
          { name: "Up", value: 99, color: "#7c3aed" },
          { name: "Down", value: 1, color: "#e9d5ff" },
        ],
        series: [],
      },
      {
        title: "Response Time (ms)",
        chartType: "area",
        accent: "#7c3aed",
        series: [
          { label: "00h", value: 120 },
          { label: "04h", value: 85 },
          { label: "08h", value: 210 },
          { label: "12h", value: 340 },
          { label: "16h", value: 290 },
          { label: "20h", value: 180 },
          { label: "24h", value: 95 },
        ],
      },
      {
        title: "Resource Utilisation",
        chartType: "bar",
        accent: "#8b5cf6",
        series: [
          { label: "CPU", value: 62 },
          { label: "RAM", value: 78 },
          { label: "Disk", value: 45 },
          { label: "Net", value: 55 },
          { label: "GPU", value: 30 },
        ],
      },
      {
        title: "Incidents by Service",
        chartType: "horizontalBar",
        accent: "#7c3aed",
        series: [
          { label: "Auth", value: 5 },
          { label: "DB", value: 3 },
          { label: "API", value: 8 },
          { label: "CDN", value: 2 },
          { label: "App", value: 6 },
        ],
      },
    ],
  },
];

// ─── sidebar + filter config (unchanged by backend integration) ───────────────

export type FilterValue = "all" | "yours" | "shared";

export const filterItems: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All(4)" },
  { value: "yours", label: "Yours(4)" },
  { value: "shared", label: "Shared with you(0)" },
];

export const sidebarDashboardItems = [
  { label: "Monthly Revenue" },
  { label: "Top Growth region" },
  { label: "Margin 5 Years ago" },
];
