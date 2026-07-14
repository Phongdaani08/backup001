"use client";

import React, { useState } from "react";
import { Search, Filter, Download, X, Copy, Check, FileCode, ShieldAlert, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  ip: string;
  action: "Generated SQL" | "Permission Denied" | "API Authentication" | "Configuration Updated" | "User Login";
  target: string;
  status: "Success" | "Denied" | "Warning";
  avatar: string;
  payload: string;
}

const INITIAL_LOGS: AuditLog[] = [
  {
    id: "EVT-987654321",
    timestamp: "14 Oct 2026 14:32:05 UTC",
    user: "Alex Rivera",
    ip: "192.168.1.4",
    action: "Generated SQL",
    target: "Sales DW",
    status: "Success",
    avatar: "AR",
    payload: "SELECT *\nFROM sales\nWHERE region = \"North America\"\nLIMIT 100;",
  },
  {
    id: "EVT-987654322",
    timestamp: "14 Oct 2026 14:28:12 UTC",
    user: "Sarah Jenkins",
    ip: "10.0.45.212",
    action: "Permission Denied",
    target: "Dashboard: Revenue (Confidential)",
    status: "Denied",
    avatar: "SJ",
    payload: "{\n  \"action\": \"view_dashboard\",\n  \"resource\": \"Dashboard: Revenue (Confidential)\",\n  \"error\": \"Access denied. Required role: Admin/Editor. User role: Viewer.\"\n}",
  },
  {
    id: "EVT-987654323",
    timestamp: "14 Oct 2026 14:15:00 UTC",
    user: "System: DataSync",
    ip: "Internal Network",
    action: "API Authentication",
    target: "Auth Service v2",
    status: "Success",
    avatar: "SYS",
    payload: "{\n  \"client_id\": \"sync-worker-02\",\n  \"scope\": \"read:metadata\",\n  \"grant_type\": \"client_credentials\",\n  \"token_issued\": true\n}",
  },
  {
    id: "EVT-987654324",
    timestamp: "14 Oct 2026 13:55:42 UTC",
    user: "Mike Kruger",
    ip: "203.0.113.45",
    action: "Configuration Updated",
    target: "API Gateway Settings",
    status: "Warning",
    avatar: "MK",
    payload: "{\n  \"updated_parameter\": \"api_gateway.rate_limit.max_requests\",\n  \"previous_value\": \"100\",\n  \"new_value\": \"500\",\n  \"reason\": \"High incoming batch volume\"\n}",
  },
  {
    id: "EVT-987654325",
    timestamp: "14 Oct 2026 13:42:19 UTC",
    user: "Alex Rivera",
    ip: "192.168.1.4",
    action: "User Login",
    target: "SSO Portal",
    status: "Success",
    avatar: "AR",
    payload: "{\n  \"auth_method\": \"SSO Single Sign-On\",\n  \"identity_provider\": \"Okta Cloud\",\n  \"session_expires_at\": \"14 Oct 2026 21:42:19 UTC\"\n}",
  },
];

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>(INITIAL_LOGS);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState("Last 24 Hours");
  const [actionFilter, setActionFilter] = useState("All Actions");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [copied, setCopied] = useState(false);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  const filteredLogs = logs.filter((log) => {
    const matchesSearch = log.user.toLowerCase().includes(search.toLowerCase()) || log.target.toLowerCase().includes(search.toLowerCase());
    const matchesAction = actionFilter === "All Actions" || log.action === actionFilter;
    const matchesStatus = statusFilter === "All Statuses" || log.status === statusFilter;
    return matchesSearch && matchesAction && matchesStatus;
  });

  const handleCopyPayload = (payload: string) => {
    navigator.clipboard?.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(null as any), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] relative overflow-hidden">
      {/* Top Header Bar matching Screenshot 10 */}
      <header className="flex items-center justify-between h-[46px] border-b border-slate-200 px-6 shrink-0 bg-white">
        <span className="text-[13px] font-semibold text-gray-800">Security &amp; Audit Logs</span>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-8">
        {/* Title row */}
        <div className="mb-6">
          <h1 className="text-[26px] font-bold text-gray-900 tracking-tight leading-tight">Security &amp; Audit Logs</h1>
          <p className="text-[13px] text-gray-500 mt-1">
            Monitor system events, access logs, and configuration changes.
          </p>
        </div>

        {/* Card table browser */}
        <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
          {/* Filters Bar matching Screenshot 10 */}
          <div className="bg-[#f8fafc] border-b border-gray-200 p-4 space-y-3.5">
            <div className="grid grid-cols-5 gap-3">
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full h-8.5 text-[12px] border border-gray-300 rounded-lg px-2 bg-white focus:outline-none focus:ring-1 focus:ring-slate-400"
                >
                  <option value="Last 24 Hours">Last 24 Hours</option>
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">User / Email</label>
                <div className="relative">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Search user..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8.5 pl-7.5 text-[12px] border-gray-300 focus-visible:ring-0 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Action Type</label>
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="w-full h-8.5 text-[12px] border border-gray-300 rounded-lg px-2 bg-white focus:outline-none focus:ring-1 focus:ring-slate-400"
                >
                  <option value="All Actions">All Actions</option>
                  <option value="Generated SQL">Generated SQL</option>
                  <option value="Permission Denied">Permission Denied</option>
                  <option value="API Authentication">API Authentication</option>
                  <option value="Configuration Updated">Configuration Updated</option>
                  <option value="User Login">User Login</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Datasource</label>
                <select className="w-full h-8.5 text-[12px] border border-gray-300 rounded-lg px-2 bg-white focus:outline-none focus:ring-1 focus:ring-slate-400">
                  <option>All Sources</option>
                  <option>Sales DW</option>
                  <option>Snowflake</option>
                  <option>BigQuery</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full h-8.5 text-[12px] border border-gray-300 rounded-lg px-2 bg-white focus:outline-none"
                >
                  <option value="All Statuses">All Statuses</option>
                  <option value="Success">Success</option>
                  <option value="Denied">Denied</option>
                  <option value="Warning">Warning</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 text-[11px] font-semibold border-gray-300 bg-white text-slate-800 flex items-center gap-1">
                <Filter size={11} /> Filter
              </Button>
              <Button size="sm" className="h-8 text-[11px] font-semibold bg-[#1a2744] hover:bg-[#243460] text-white flex items-center gap-1.5 px-3">
                <Download size={11} /> Export
              </Button>
            </div>
          </div>

          {/* Table */}
          <ScrollArea className="w-full">
            <div className="min-w-[900px]">
              {/* Header */}
              <div className="grid grid-cols-[1.2fr_1.5fr_1.5fr_1.5fr_120px] bg-slate-50 border-b border-gray-200 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                {["Timestamp", "User / IP", "Action", "Target", "Status"].map((h) => (
                  <div key={h} className="px-5 py-3.5">
                    {h}
                  </div>
                ))}
              </div>

              {/* Rows */}
              {filteredLogs.map((log, idx) => {
                const isHovered = hoveredRowId === log.id;
                return (
                  <div
                    key={log.id}
                    onMouseEnter={() => setHoveredRowId(log.id)}
                    onMouseLeave={() => setHoveredRowId(null)}
                    className={`grid grid-cols-[1.2fr_1.5fr_1.5fr_1.5fr_120px] items-center cursor-pointer transition-colors ${
                      idx > 0 ? "border-t border-gray-100" : ""
                    } ${
                      isHovered ? "bg-slate-100/70" : ""
                    }`}
                    onClick={() => setSelectedLog(log)}
                  >
                    {/* Timestamp */}
                    <div className="px-5 py-3 text-[12px] font-mono text-gray-500">
                      {log.timestamp}
                    </div>

                    {/* User / IP */}
                    <div className="px-5 py-3 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-gray-700 text-[11px] border border-slate-200 shrink-0">
                        {log.avatar}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-gray-800 truncate">{log.user}</p>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">{log.ip}</p>
                      </div>
                    </div>

                    {/* Action */}
                    <div className="px-5 py-3 text-[12px] font-semibold text-gray-800">
                      {log.action === "Permission Denied" ? (
                        <span className="text-red-600 flex items-center gap-1">
                          <ShieldAlert size={12} /> {log.action}
                        </span>
                      ) : (
                        <span>{log.action}</span>
                      )}
                    </div>

                    {/* Target */}
                    <div className="px-5 py-3 text-[12px] text-gray-600 font-medium">
                      {log.target}
                    </div>

                    {/* Status */}
                    <div className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        log.status === "Success"
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : log.status === "Denied"
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                );
              })}
              {filteredLogs.length === 0 && (
                <div className="px-5 py-12 text-center text-gray-400 text-[13px]">No audit logs found.</div>
              )}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between mt-4 text-[12px] text-gray-500 px-2">
          <span>Showing 1 to {filteredLogs.length} of 12,409 entries</span>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled>
              &lt;
            </Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0 bg-blue-50/50 text-blue-900 border-blue-200 font-bold">
              1
            </Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">2</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">3</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled>...</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">99</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">
              &gt;
            </Button>
          </div>
        </div>
      </div>

      {/* ── Log Detail Drawer (Slides in from the right) matching Screenshot 11 ── */}
      {selectedLog && (
        <div
          className="fixed inset-0 bg-black/40 z-40 transition-opacity"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="absolute top-0 right-0 w-[500px] h-full bg-white shadow-2xl z-50 p-6 flex flex-col transition-transform duration-300 transform translate-x-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
              <div>
                <h2 className="text-[15px] font-bold text-gray-900 flex items-center gap-1.5">
                  <Terminal size={14} className="text-slate-500" />
                  Action: {selectedLog.action}
                </h2>
                <p className="text-[11px] text-gray-400 font-mono mt-0.5"># ID: {selectedLog.id}</p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            {/* Log Metadata Table */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-[12px] mb-5">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Timestamp</span>
                <span className="font-mono text-gray-900 font-medium">{selectedLog.timestamp}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Status</span>
                <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                  selectedLog.status === "Success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
                }`}>
                  {selectedLog.status}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">User</span>
                <span className="font-semibold text-gray-900">{selectedLog.user}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">IP Address</span>
                <span className="font-mono text-gray-900">{selectedLog.ip}</span>
              </div>
            </div>

            {/* Payload Box matching Screenshot 11 */}
            <div className="flex-1 flex flex-col min-h-0 mb-5">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                  <FileCode size={12} /> Payload
                </h4>
                <button
                  onClick={() => handleCopyPayload(selectedLog.payload)}
                  className="text-gray-400 hover:text-gray-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer border border-gray-200 px-2 py-1 rounded bg-white"
                >
                  {copied ? <Check size={11} className="text-green-500" /> : <Copy size={11} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="flex-1 bg-zinc-950 border border-zinc-900 rounded-xl p-4 font-mono text-[11.5px] text-slate-100 overflow-y-auto leading-normal whitespace-pre">
                {selectedLog.payload}
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-4 border-t border-gray-100 flex gap-2 justify-end">
              <button
                className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] font-semibold px-4 py-1.5 rounded-lg h-9.5 flex items-center gap-1.5 transition-colors"
                onClick={() => setSelectedLog(null)}
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
