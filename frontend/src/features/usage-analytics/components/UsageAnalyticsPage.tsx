"use client";

import React, { useState, useEffect } from "react";
import { Search, Download, Play, Database, Activity, User, RefreshCw, Server, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface HealthLog {
  id: string;
  message: string;
  time: string;
  ip?: string;
  type: "info" | "alert" | "system";
}

const INITIAL_LOGS: HealthLog[] = [
  { id: "1", message: "User 'sarah.el' promoted to system administrator.", time: "1m ago", ip: "192.168.1.45", type: "info" },
  { id: "2", message: "Production READ-ONLY key rotated automatically.", time: "10m ago", type: "system" },
  { id: "3", message: "Snowflake data cache refreshed successfully.", time: "25m ago", type: "info" },
  { id: "4", message: "Alert: CPU utilization on postgres-backend exceeded 90%.", time: "42m ago", type: "alert" },
];

export function UsageAnalyticsPage() {
  const [queryFilter, setQueryFilter] = useState("");
  const [liveLogs, setLiveLogs] = useState<HealthLog[]>(INITIAL_LOGS);

  // Simulate real-time notification stream updates every 8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      const messages = [
        "User 'jordan.dax' updated SQL allowlist parameters.",
        "Automatic database query cache compacted.",
        "Qdrant vector index synchronization finished.",
        "Model Llama-3-70B-Instruct latency optimized: 320ms.",
      ];
      const randomMsg = messages[Math.floor(Math.random() * messages.length)];
      const newLog: HealthLog = {
        id: String(Date.now()),
        message: randomMsg,
        time: "Just now",
        ip: "192.168.1.99",
        type: Math.random() > 0.7 ? "alert" : "info",
      };
      setLiveLogs((prev) => [newLog, ...prev.slice(0, 5)]);
    }, 8000);

    return () => clearInterval(timer);
  }, []);

  const tokenUsageData = [240, 310, 280, 360, 420, 390, 210, 350, 380, 270, 290, 180];

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] relative overflow-hidden">
      {/* Top Header Bar matching Screenshot 12 */}
      <header className="flex items-center justify-between h-[46px] border-b border-slate-200 px-6 shrink-0 bg-white">
        <span className="text-[13px] font-semibold text-gray-800">Usage Analytic</span>
        <div className="flex items-center gap-2">
          <div className="relative w-[240px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Filter query..."
              value={queryFilter}
              onChange={(e) => setQueryFilter(e.target.value)}
              className="h-8 pl-7.5 text-[11px] border-gray-300 focus-visible:ring-0 bg-white"
            />
          </div>
          <Button variant="outline" size="sm" className="h-8 text-[11px] font-semibold border-gray-300 bg-white text-slate-800">
            Export
          </Button>
          <Button size="sm" className="h-8 text-[11px] font-semibold bg-[#1a2744] hover:bg-[#243460] text-white flex items-center gap-1">
            <Play size={10} fill="currentColor" /> Run Query
          </Button>
        </div>
      </header>

      {/* Main Dashboard Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        <p className="text-[12px] text-gray-400 -mt-2">Real-time infrastructure and query performance metrics.</p>

        {/* Metrics Grid Cards matching Screenshot 12 */}
        <div className="grid grid-cols-4 gap-4">
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                <User size={12} className="text-slate-400" />
                Total Users
              </span>
              <span className="text-[10px] text-green-700 font-bold bg-green-50 px-1.5 py-0.5 rounded">+12%</span>
            </div>
            <p className="text-[24px] font-bold text-gray-900 mt-2">1,240</p>
            <p className="text-[11px] text-gray-400 mt-1">856 Active Today</p>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                <Database size={12} className="text-slate-400" />
                Total Queries
              </span>
            </div>
            <p className="text-[24px] font-bold text-gray-900 mt-2">42.5k</p>
            <p className="text-[11px] text-gray-405 mt-1 font-mono">+2.4k since last week</p>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                <Activity size={12} className="text-slate-400" />
                Dashboards
              </span>
            </div>
            <p className="text-[24px] font-bold text-gray-900 mt-2">128</p>
            <p className="text-[11px] text-gray-404 mt-1">14 New this month</p>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-gray-500 font-bold uppercase tracking-wider flex items-center gap-1">
                <RefreshCw size={12} className="text-slate-400" />
                Avg. Latency
              </span>
              <span className="text-[10px] text-green-700 font-bold bg-green-50 px-1.5 py-0.5 rounded uppercase tracking-wider">Fast</span>
            </div>
            <p className="text-[24px] font-bold text-gray-900 mt-2">340ms</p>
            <p className="text-[11px] text-gray-400 mt-1">Stable performance</p>
          </div>
        </div>

        {/* Charts Middle Row split matching Screenshot 12 */}
        <div className="grid grid-cols-[1.80fr_1fr] gap-6">
          {/* Left Chart Card: Token Usage & Latency */}
          <div className="border border-gray-200 bg-white rounded-xl p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[12px] font-bold text-gray-800">Token Usage &amp; Latency (Last 24h)</h3>
              <span className="bg-slate-100 font-mono text-gray-600 font-semibold px-2 py-0.5 rounded text-[10px]">
                Last 24 Hours
              </span>
            </div>
            {/* SVG/CSS Bar Chart Grid */}
            <div className="flex-1 flex items-end justify-between h-[180px] border-b border-gray-200 pb-3 relative">
              {/* Grid guide lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                <div className="border-t border-gray-300 w-full" />
                <div className="border-t border-gray-300 w-full" />
                <div className="border-t border-gray-300 w-full" />
                <div className="border-t border-gray-300 w-full" />
              </div>
              {tokenUsageData.map((val, idx) => {
                const heightPct = (val / 450) * 100;
                return (
                  <div key={idx} className="flex flex-col items-center gap-2 w-10 relative z-10 group">
                    <div className="w-8 bg-[#1a2744]/15 hover:bg-[#1a2744]/30 rounded-t-sm flex items-end h-[140px] transition-colors cursor-pointer">
                      <div
                        className="w-full bg-[#1a2744] hover:bg-[#243460] rounded-t-sm transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    {/* Tooltip */}
                    <div className="absolute bottom-16 bg-blue-950 text-white rounded text-[10px] py-1 px-1.5 hidden group-hover:block z-20 whitespace-nowrap shadow">
                      {val.toLocaleString()}k tokens
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Chart X axis Labels */}
            <div className="flex justify-between text-[10px] text-gray-400 font-mono font-semibold pt-2 px-1">
              <span>00:00</span>
              <span>04:00</span>
              <span>08:00</span>
              <span>12:00</span>
              <span>16:00</span>
              <span>20:00</span>
            </div>
          </div>

          {/* Right Chart Card: Health Monitor Doughnut Chart */}
          <div className="border border-gray-200 bg-white rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <h3 className="text-[12px] font-bold text-gray-800 mb-4">Real-time health monitor</h3>

            {/* Doughnut SVG Circle */}
            <div className="flex justify-center items-center py-2 relative">
              <svg className="w-36 h-36" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                {/* Green Successful Segment (98.2%) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="8"
                  strokeDasharray="246 251"
                  strokeDashoffset="0"
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
                {/* Red Failed Segment (1.8%) */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="8"
                  strokeDasharray="5 251"
                  strokeDashoffset="-246"
                  strokeLinecap="round"
                />
              </svg>
              {/* Circle center text */}
              <div className="absolute text-center">
                <span className="text-[12px] font-bold uppercase tracking-wider text-green-600 block">Success</span>
                <span className="text-[10px] text-gray-400 font-medium block mt-0.5">98.2% Rate</span>
              </div>
            </div>

            {/* Legend statistics mapping matching Screenshot 12 */}
            <div className="space-y-2 mt-4">
              <div className="flex justify-between items-center text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0" />
                  <span className="text-gray-600 font-medium">Successful</span>
                </div>
                <span className="font-mono font-bold text-gray-900">41,735</span>
              </div>
              <div className="flex justify-between items-center text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                  <span className="text-gray-600 font-medium">Failed</span>
                </div>
                <span className="font-mono font-bold text-gray-900">765</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Status Table Row split matching Screenshot 12 */}
        <div className="grid grid-cols-2 gap-6">
          {/* Status Indicators list */}
          <div className="border border-gray-200 bg-white rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-1.5 pb-2.5 border-b border-gray-200">
              <Server size={14} className="text-slate-500" />
              <h3 className="text-[12px] font-bold text-gray-800">Datasource &amp; AI Node Status</h3>
            </div>
            
            <div className="space-y-3.5">
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 flex justify-between items-center">
                <div>
                  <h4 className="text-[12.5px] font-bold text-gray-900">Datasource Connection</h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono">PostgreSQL Cluster-A</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-50 border border-green-200 rounded-full px-2.5 py-0.5">
                  Connected
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 flex justify-between items-center">
                <div>
                  <h4 className="text-[12.5px] font-bold text-gray-900">Model Serving</h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono">Llama-3-70B-Instruct</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-50 border border-green-200 rounded-full px-2.5 py-0.5">
                  Operational
                </span>
              </div>
            </div>
          </div>

          {/* Audit events live notifications stream */}
          <div className="border border-gray-200 bg-white rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-1.5 pb-2.5 border-b border-gray-200">
              <Activity size={14} className="text-slate-500" />
              <h3 className="text-[12px] font-bold text-gray-800">Live Infrastructure Events</h3>
            </div>

            <div className="space-y-3 max-h-[140px] overflow-y-auto pr-1">
              {liveLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-2.5 text-[12px] text-gray-700 border-l-2 border-slate-200 pl-3 py-0.5">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800 leading-normal">{log.message}</p>
                    <p className="text-[10px] text-gray-400 mt-1 font-mono">
                      {log.time} {log.ip && `· IP: ${log.ip}`}
                    </p>
                  </div>
                  {log.type === "alert" && (
                    <AlertCircle size={13} className="text-red-500 shrink-0 mt-0.5 animate-pulse" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
