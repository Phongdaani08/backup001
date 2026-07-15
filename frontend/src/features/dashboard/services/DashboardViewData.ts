/**
 * Full-dashboard mock data for the Dashboard View page.
 *
 * Each dashboard variant is keyed by the same `id` used in the
 * dashboardCards array in mockData.ts, so clicking a card or "View"
 * opens this full-size data.
 *
 * To connect a real backend (API):
 *   - Replace the `dashboardViews` array values with fetched data.
 *   - Keep the TypeScript interfaces intact.
 */

// ─── chart primitives ──────────────────────────────────────────────────────────

export type FullChartType =
  | "line"
  | "area"
  | "bar"
  | "horizontalBar"
  | "pie"
  | "funnel"
  | "scatter"
  | "table"
  | "stacked-column"
  | "stacked-bar"
  | "clustered-column"
  | "clustered-bar"
  | "stacked-column-100"
  | "stacked-bar-100"
  | "stacked-area"
  | "line-stacked-column"
  | "line-clustered-column"
  | "ribbon"
  | "waterfall"
  | "bubble"
  | "filled-map"
  | "map"
  | "treemap"
  | "donut"
  | "gauge"
  | "card"
  | "multi-row-card"
  | "kpi"
  | "slicer"
  | "matrix"
  | "key-influencers"
  | "decomposition-tree"
  | "qa"
  | "smart-narrative"
  | "radial-bar"
  | "polar-area"
  | "radar"
  | "heatmap";

export interface SeriesPoint {
  label: string;
  value: number;
  value2?: number;
}

export interface PieSlice {
  name: string;
  value: number;
  color?: string;
}

export interface TableRow {
  [key: string]: string | number;
}

export interface FullChartPanel {
  id: string;
  title: string;
  chartType: FullChartType;
  series: SeriesPoint[];
  slices?: PieSlice[];
  tableHeaders?: string[];
  tableRows?: TableRow[];
  accent?: string;
}

export interface KpiItem {
  label: string;
  value: string;
  change?: string;
  changeUp?: boolean;
}

export interface DashboardViewData {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  kpis: KpiItem[];
  panels: FullChartPanel[];
}

// ─── helpers ───────────────────────────────────────────────────────────────────

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ─── 1. Revenue Growth Trend ───────────────────────────────────────────────────

const revenueGrowth: DashboardViewData = {
  id: "revenue-growth",
  title: "Revenue Growth Trend Dashboard",
  subtitle: "Overview of revenue growth trends for the current fiscal year",
  accent: "#2563eb",
  kpis: [
    { label: "Total Revenue (This Year)", value: "8.02M USD", change: "+22.4% vs previous period", changeUp: true },
    { label: "YoY Growth", value: "22.4%", change: "+22.4% vs previous period", changeUp: true },
    { label: "Latest MoM Growth", value: "5.6%", change: "+6.6% vs previous period", changeUp: true },
    { label: "Next Quarter Forecast", value: "+9.1%", change: "+9.1% vs previous period", changeUp: true },
  ],
  panels: [
    {
      id: "rev-area",
      title: "Monthly Revenue: This Year vs Last Year",
      chartType: "area",
      accent: "#2563eb",
      series: months.map((m, i) => ({
        label: m,
        value: 40 + i * 4 + (i % 3) * 2,
        value2: 35 + i * 3,
      })),
    },
    {
      id: "rev-bar",
      title: "MoM & Cumulative Growth Rate",
      chartType: "bar",
      accent: "#16a34a",
      series: months.map((m, i) => ({ label: m, value: 38 + i * 4 + (i % 2) * 3 })),
    },
    {
      id: "rev-pie",
      title: "Revenue Share by Product Category",
      chartType: "pie",
      series: [],
      slices: [
        { name: "Software / Services", value: 38, color: "#1d4ed8" },
        { name: "Consumer Goods", value: 27, color: "#16a34a" },
        { name: "Hardware", value: 20, color: "#f59e0b" },
        { name: "Other", value: 15, color: "#ef4444" },
      ],
    },
    {
      id: "rev-hbar",
      title: "Top Growth Regions",
      chartType: "table",
      series: [],
      tableHeaders: ["Region", "Revenue ($K)", "Growth"],
      tableRows: [
        { Region: "Bangkok & Metro", "Revenue ($K)": 6200, Growth: "+18.4%" },
        { Region: "Eastern Region", "Revenue ($K)": 4600, Growth: "+24.1%" },
        { Region: "Northern Region", "Revenue ($K)": 3100, Growth: "+9.0%" },
        { Region: "Northeastern Region", "Revenue ($K)": 3900, Growth: "-4.2%" },
        { Region: "Southern Region", "Revenue ($K)": 2800, Growth: "+12.9%" },
      ],
    },
  ],
};

// ─── 2. Sales Performance ──────────────────────────────────────────────────────

const salesPerformance: DashboardViewData = {
  id: "sales-performance",
  title: "Sales Performance Dashboard",
  subtitle: "Quarterly sales by product category",
  accent: "#0d9488",
  kpis: [
    { label: "Total Sales", value: "$6.26M", change: "+10%", changeUp: true },
    { label: "Units Sold", value: "2,983", change: "-2%", changeUp: false },
    { label: "Avg Deal Size", value: "$2,098", change: "+8%", changeUp: true },
    { label: "Win Rate", value: "28%", change: "+3%", changeUp: true },
  ],
  panels: [
    {
      id: "sales-funnel",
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
      id: "sales-hbar",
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
      id: "sales-bar",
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
      id: "sales-pie",
      title: "Category Share",
      chartType: "pie",
      series: [],
      slices: [
        { name: "Electronics", value: 35, color: "#0d9488" },
        { name: "Apparel", value: 25, color: "#2dd4bf" },
        { name: "Home", value: 20, color: "#99f6e4" },
        { name: "Other", value: 20, color: "#d1fae5" },
      ],
    },
    {
      id: "sales-table",
      title: "Top Deals This Quarter",
      chartType: "table",
      series: [],
      tableHeaders: ["Account", "Value", "Stage", "Close Date"],
      tableRows: [
        { Account: "Acme Corp", Value: "$145k", Stage: "Won", "Close Date": "Aug 12" },
        { Account: "Globex", Value: "$98k", Stage: "Proposal", "Close Date": "Sep 03" },
        { Account: "Initech", Value: "$76k", Stage: "Won", "Close Date": "Aug 28" },
        { Account: "Umbrella", Value: "$62k", Stage: "Qualified", "Close Date": "Sep 15" },
        { Account: "Hooli", Value: "$51k", Stage: "Proposal", "Close Date": "Sep 22" },
      ],
    },
    {
      id: "sales-scatter",
      title: "Deal Size vs Cycle Time",
      chartType: "scatter",
      accent: "#0d9488",
      series: [
        { label: "Jan", value: 22 },
        { label: "Feb", value: 35 },
        { label: "Mar", value: 28 },
        { label: "Apr", value: 50 },
        { label: "May", value: 42 },
        { label: "Jun", value: 60 },
        { label: "Jul", value: 38 },
        { label: "Aug", value: 55 },
      ],
    },
  ],
};

// ─── 3. Marketing Campaign Performance ─────────────────────────────────────────

const marketingCampaign: DashboardViewData = {
  id: "marketing-campaign",
  title: "Marketing Campaign Performance Dashboard",
  subtitle: "Budget allocation and campaign efficiency",
  accent: "#d97706",
  kpis: [
    { label: "Total Spend", value: "286K USD", change: "+3.0%", changeUp: true },
    { label: "Conversions", value: "5,645", change: "+12%", changeUp: true },
    { label: "CPA", value: "29.4 USD", change: "-5%", changeUp: true },
    { label: "ROAS", value: "3.2x", change: "+0.4x", changeUp: true },
  ],
  panels: [
    {
      id: "mkt-bar",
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
      id: "mkt-pie",
      title: "Budget Allocation",
      chartType: "pie",
      series: [],
      slices: [
        { name: "Social", value: 35, color: "#d97706" },
        { name: "Search", value: 25, color: "#f59e0b" },
        { name: "Display", value: 20, color: "#fbbf24" },
        { name: "Email", value: 12, color: "#fcd34d" },
        { name: "Other", value: 8, color: "#fef3c7" },
      ],
    },
    {
      id: "mkt-funnel",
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
      id: "mkt-table",
      title: "Campaign Performance Summary",
      chartType: "table",
      series: [],
      tableHeaders: ["Campaign", "Spend", "Conversions", "CPA", "ROAS"],
      tableRows: [
        { Campaign: "Summer Sale", Spend: "$45k", Conversions: "1,240", CPA: "$36", ROAS: "2.8x" },
        { Campaign: "Brand Awareness", Spend: "$38k", Conversions: "890", CPA: "$43", ROAS: "2.1x" },
        { Campaign: "Retargeting", Spend: "$32k", Conversions: "1,580", CPA: "$20", ROAS: "4.2x" },
        { Campaign: "New Product Launch", Spend: "$28k", Conversions: "720", CPA: "$39", ROAS: "3.0x" },
        { Campaign: "Holiday Promo", Spend: "$22k", Conversions: "1,215", CPA: "$18", ROAS: "4.8x" },
      ],
    },
    {
      id: "mkt-hbar",
      title: "Top Performing Campaigns",
      chartType: "horizontalBar",
      accent: "#d97706",
      series: [
        { label: "Retargeting", value: 92 },
        { label: "Summer Sale", value: 78 },
        { label: "Holiday", value: 70 },
        { label: "New Launch", value: 55 },
        { label: "Brand", value: 42 },
      ],
    },
    {
      id: "mkt-scatter",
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
      ],
    },
  ],
};

// ─── 4. IT Operations ──────────────────────────────────────────────────────────

const itOperations: DashboardViewData = {
  id: "it-operations",
  title: "IT Operations Dashboard",
  subtitle: "Infrastructure health and incident tracking",
  accent: "#7c3aed",
  kpis: [
    { label: "Uptime", value: "99.4%", change: "+0.1%", changeUp: true },
    { label: "Avg Response", value: "70k ms", change: "-12%", changeUp: true },
    { label: "Incidents", value: "1", change: "-3", changeUp: true },
    { label: "MTTR", value: "12 min", change: "-4 min", changeUp: true },
  ],
  panels: [
    {
      id: "it-pie",
      title: "Service Uptime",
      chartType: "pie",
      series: [],
      slices: [
        { name: "Up", value: 99, color: "#7c3aed" },
        { name: "Down", value: 1, color: "#e9d5ff" },
      ],
    },
    {
      id: "it-area",
      title: "Response Time (ms) — 24h",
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
      id: "it-bar",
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
      id: "it-hbar",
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
    {
      id: "it-table",
      title: "Recent Incidents",
      chartType: "table",
      series: [],
      tableHeaders: ["Service", "Severity", "Duration", "Status"],
      tableRows: [
        { Service: "API Gateway", Severity: "High", Duration: "8 min", Status: "Resolved" },
        { Service: "Auth Service", Severity: "Medium", Duration: "15 min", Status: "Resolved" },
        { Service: "Database", Severity: "Low", Duration: "3 min", Status: "Resolved" },
        { Service: "CDN", Severity: "Low", Duration: "2 min", Status: "Resolved" },
        { Service: "App Server", Severity: "Medium", Duration: "12 min", Status: "Monitoring" },
      ],
    },
    {
      id: "it-scatter",
      title: "Response Time Distribution",
      chartType: "scatter",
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
  ],
};

// ─── exported lookup ──────────────────────────────────────────────────────────

export const dashboardViews: DashboardViewData[] = [
  revenueGrowth,
  salesPerformance,
  marketingCampaign,
  itOperations,
];

export function getDashboardViewById(id: string): DashboardViewData | undefined {
  return dashboardViews.find((d) => d.id === id);
}
