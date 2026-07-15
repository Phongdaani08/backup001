"use client";

import React, { useState } from "react";
import { Search, UserPlus, MoreVertical, X, Check, BarChart2, Mail, ShieldAlert, UserCheck, ArrowRight, Shield, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

// ── Types ──────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "User" | "Data Analyst" | "Business Analyst";
  lastActive: string;
  status: "Active" | "Suspended" | "Pending";
  avatar: string;
  // Usage Statistics for the AI GenBI monitoring
  usage: {
    queriesRun: number;
    tokensUsed: number;
    avgLatency: string;
    preferredModel: string;
    monthlyCost: string;
  };
}

const INITIAL_USERS: User[] = [
  {
    id: "u1",
    name: "Jordan Dax",
    email: "jordan.dax@enterprise.com",
    role: "Admin",
    lastActive: "2 mins ago",
    status: "Active",
    avatar: "JD",
    usage: { queriesRun: 582, tokensUsed: 1850000, avgLatency: "310ms", preferredModel: "Llama-3-70B", monthlyCost: "$37.00" },
  },
  {
    id: "u2",
    name: "Mila Kunis",
    email: "m.kunis@enterprise.com",
    role: "User",
    lastActive: "14 Oct 2023",
    status: "Active",
    avatar: "MK",
    usage: { queriesRun: 124, tokensUsed: 420000, avgLatency: "380ms", preferredModel: "Claude-3.5-Sonnet", monthlyCost: "$8.40" },
  },
  {
    id: "u3",
    name: "Sarah Kern",
    email: "s.kern@enterprise.com",
    role: "User",
    lastActive: "-",
    status: "Suspended",
    avatar: "SK",
    usage: { queriesRun: 412, tokensUsed: 1250000, avgLatency: "340ms", preferredModel: "Llama-3-70B", monthlyCost: "$25.00" },
  },
  {
    id: "u4",
    name: "Toby Bryant",
    email: "t.bryant@enterprise.com",
    role: "User",
    lastActive: "12 Oct 2023",
    status: "Active",
    avatar: "TB",
    usage: { queriesRun: 89, tokensUsed: 290000, avgLatency: "330ms", preferredModel: "GPT-4o", monthlyCost: "$5.80" },
  },
];

export function UserManagementPage() {
  const t = useTranslations('users');
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("All Roles");
  const [statusFilter, setStatusFilter] = useState<string>("All Status");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Add User Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<User["role"]>("User");
  const [inviteProgress, setInviteProgress] = useState(0); // 0: input, 1: sending, 2: complete
  const [tempPassword, setTempPassword] = useState("");

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "All Roles" || u.role === roleFilter;
    const matchesStatus = statusFilter === "All Status" || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  // Handle invite send trigger
  const handleInviteUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail) return;

    setInviteProgress(1);
    
    // Create random password
    const pwd = "GenBI#" + Math.floor(1000 + Math.random() * 9000) + "!";
    setTempPassword(pwd);

    // Simulate sending stages
    let progress = 0;
    const timer = setInterval(() => {
      progress += 20;
      if (progress >= 100) {
        clearInterval(timer);
        setInviteProgress(2);
        
        // Add to user list
        const newUser: User = {
          id: "u" + Date.now(),
          name: newName,
          email: newEmail,
          role: newRole,
          lastActive: "-",
          status: "Pending",
          avatar: newName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2),
          usage: { queriesRun: 0, tokensUsed: 0, avgLatency: "--", preferredModel: "--", monthlyCost: "$0.00" }
        };
        setUsers(prev => [newUser, ...prev]);
      }
    }, 400);
  };

  const resetAddModal = () => {
    setShowAddModal(false);
    setNewName("");
    setNewEmail("");
    setNewRole("User");
    setInviteProgress(0);
    setTempPassword("");
  };

  const toggleUserStatus = (id: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === id) {
        const nextStatus = u.status === "Active" ? "Suspended" : "Active";
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  };

  const handleRoleChange = (id: string, role: User["role"]) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u));
  };

  return (
    <div className="flex flex-col h-full bg-white relative overflow-hidden">
      {/* Top Header Bar matching Screenshot 8 */}
      <header className="flex items-center justify-between h-[46px] border-b border-slate-200 px-6 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-gray-800">{t('pageTitle')}</span>
        </div>
        <div className="relative w-[280px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-9 text-[12px] border-gray-300 focus-visible:ring-0 bg-slate-50/50"
          />
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-8">
        {/* Title row */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[26px] font-bold text-gray-900 tracking-tight leading-tight">{t('directoryTitle')}</h1>
            <p className="text-[13px] text-gray-500 mt-1">
              {t('directoryDesc')}
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] font-medium h-9 px-4 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <UserPlus size={14} /> {t('addNewUserButton')}
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] text-gray-500 font-medium uppercase tracking-wider">{t('metricTotal')}</span>
              <span className="text-[10px] text-green-700 font-semibold bg-green-50 px-1.5 py-0.5 rounded">+12%</span>
            </div>
            <p className="text-[26px] font-bold text-gray-900 leading-tight">1,284</p>
            <p className="text-[11px] text-gray-400 mt-1 font-mono">{t('metricTotalChange')}</p>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] text-gray-500 font-medium uppercase tracking-wider">{t('metricActive')}</span>
            </div>
            <p className="text-[26px] font-bold text-gray-900 leading-tight">342</p>
            <p className="text-[11px] text-green-700 font-medium mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              {t('metricActivePulse')}
            </p>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] text-gray-500 font-medium uppercase tracking-wider">{t('metricPending')}</span>
            </div>
            <p className="text-[26px] font-bold text-gray-900 leading-tight">18</p>
            <p className="text-[11px] text-gray-400 mt-1">{t('metricPendingExpiry')}</p>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] text-gray-500 font-medium uppercase tracking-wider">{t('metricSuspended')}</span>
            </div>
            <p className="text-[26px] font-bold text-red-600 leading-tight">4</p>
            <p className="text-[11px] text-gray-400 mt-1">{t('metricSuspendedDesc')}</p>
          </div>
        </div>

        {/* Directory Card */}
        <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
          {/* Filters Bar */}
          <div className="flex items-center justify-between gap-4 bg-[#f8fafc] border-b border-gray-200 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-[12px] font-bold text-gray-700">{t('filterLabel')}</span>
              {/* Role Filter dropdown */}
              <div className="relative">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-8 text-[12px] border border-gray-200 rounded-lg px-2 bg-white focus:outline-none"
                >
                  <option value="All Roles">{t('filterAllRoles')}</option>
                  <option value="Admin">Admin</option>
                  <option value="User">User</option>
                  <option value="Data Analyst">Data Analyst</option>
                  <option value="Business Analyst">Business Analyst</option>
                </select>
              </div>

              {/* Status Filter dropdown */}
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 text-[12px] border border-gray-200 rounded-lg px-2 bg-white focus:outline-none"
                >
                  <option value="All Status">{t('filterAllStatus')}</option>
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <ScrollArea className="w-full">
            <div className="min-w-[900px]">
              {/* Table Header */}
              <div className="grid grid-cols-[1.5fr_1fr_1.2fr_1fr_120px] bg-[#f8fafc] border-b border-gray-200">
                <div className="px-5 py-3"><span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{t('colDetails')}</span></div>
                <div className="px-5 py-3"><span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{t('colRole')}</span></div>
                <div className="px-5 py-3"><span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{t('colLastActive')}</span></div>
                <div className="px-5 py-3"><span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{t('colStatus')}</span></div>
                <div className="px-5 py-3 flex justify-end"><span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{t('colActions')}</span></div>
              </div>

              {/* Table Rows */}
              {filteredUsers.map((user, idx) => (
                <div
                  key={user.id}
                  className={`grid grid-cols-[1.5fr_1fr_1.2fr_1fr_120px] items-center cursor-pointer hover:bg-slate-50/50 transition-colors ${
                    idx > 0 ? "border-t border-gray-100" : ""
                  }`}
                  onClick={() => setSelectedUser(user)}
                >
                  {/* User Details */}
                  <div className="px-5 py-3 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-gray-700 text-[13px] border border-slate-200 shrink-0">
                      {user.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-gray-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">{user.email}</p>
                    </div>
                  </div>

                  {/* Role (Editable Dropdown) */}
                  <div className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value as any)}
                      className="h-8 text-[12px] text-gray-700 border-none bg-transparent hover:bg-slate-100 rounded focus:outline-none font-medium pr-6 py-1 cursor-pointer font-mono"
                    >
                      <option value="Admin">Admin</option>
                      <option value="User">User</option>
                      <option value="Data Analyst">Data Analyst</option>
                      <option value="Business Analyst">Business Analyst</option>
                    </select>
                  </div>

                  {/* Last Active */}
                  <div className="px-5 py-3 text-[12px] text-gray-600 font-mono">
                    {user.lastActive}
                  </div>

                  {/* Status */}
                  <div className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-semibold ${
                      user.status === "Active"
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : user.status === "Suspended"
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        user.status === "Active" ? "bg-green-500" :
                        user.status === "Suspended" ? "bg-red-500" : "bg-amber-500"
                      }`} />
                      {user.status}
                    </span>
                  </div>

                  {/* Actions Dropdown */}
                  <div className="px-5 py-3 flex justify-end" onClick={(e) => e.stopPropagation()}>
                    <div className="relative group">
                      <button className="text-gray-400 hover:text-gray-700 p-1">
                        <MoreVertical size={16} />
                      </button>
                      <div className="absolute right-0 top-6 z-20 hidden group-hover:block bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[140px] text-left">
                        <button
                          onClick={() => setSelectedUser(user)}
                          className="w-full px-3 py-1.5 text-[12px] text-gray-700 hover:bg-gray-100 flex items-center gap-1.5"
                        >
                          <BarChart2 size={12} /> {t('actionUsageStats')}
                        </button>
                        <button
                          onClick={() => toggleUserStatus(user.id)}
                          className={`w-full px-3 py-1.5 text-[12px] hover:bg-gray-100 flex items-center gap-1.5 ${
                            user.status === "Active" ? "text-red-600" : "text-green-700"
                          }`}
                        >
                          {user.status === "Active" ? (
                            <>
                              <ShieldAlert size={12} /> {t('actionSuspend')}
                            </>
                          ) : (
                            <>
                              <UserCheck size={12} /> {t('actionReactivate')}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {filteredUsers.length === 0 && (
                <div className="px-5 py-12 text-center text-gray-400 text-[13px]">{t('noResults')}</div>
              )}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
        <div className="mt-4 flex items-center justify-between text-[12px] text-gray-500 px-2">
          <span>{t('entriesFooter', { count: filteredUsers.length, total: 1284 })}</span>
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
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">321</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">
              &gt;
            </Button>
          </div>
        </div>
      </div>

      {/* ── Add User invitation Flow Modal ── */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-[440px] p-6 relative">
            <button onClick={resetAddModal} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
            <h2 className="text-[16px] font-bold text-gray-900 mb-1">{t('addModalTitle')}</h2>
            <p className="text-[12px] text-gray-500 mb-5">{t('addModalDesc')}</p>

            {inviteProgress === 0 && (
              <form onSubmit={handleInviteUser} className="space-y-4">
                <div>
                  <label className="text-[12px] font-semibold text-gray-700 mb-1 block">{t('labelFullName')}</label>
                  <Input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={t('placeholderFullName')}
                    className="h-9 text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-gray-700 mb-1 block">{t('labelEmail')}</label>
                  <Input
                    required
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder={t('placeholderEmail')}
                    className="h-9 text-[13px]"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-gray-700 mb-1 block">{t('labelRole')}</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as any)}
                    className="w-full h-9 text-[13px] border border-gray-300 rounded px-2.5 bg-white focus:outline-none focus:ring-1 focus:ring-slate-400"
                  >
                    <option value="User">{t('roleUser')}</option>
                    <option value="Admin">{t('roleAdmin')}</option>
                    <option value="Data Analyst">{t('roleDataAnalyst')}</option>
                    <option value="Business Analyst">{t('roleBusinessAnalyst')}</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                  <Button variant="outline" size="sm" type="button" onClick={resetAddModal} className="text-[12px]">
                    {t('cancelBtn')}
                  </Button>
                  <Button type="submit" size="sm" className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]">
                    {t('sendInviteBtn')}
                  </Button>
                </div>
              </form>
            )}

            {inviteProgress === 1 && (
              <div className="py-8 flex flex-col items-center justify-center text-center">
                <Loader2 size={36} className="text-blue-900 animate-spin mb-4" />
                <p className="text-[13px] font-semibold text-gray-900">{t('stateCredentials')}</p>
                <div className="mt-4 w-[280px] space-y-2 text-[11px] text-gray-400">
                  <div className="flex items-center gap-1.5 justify-center">
                    <Check size={11} className="text-green-500" strokeWidth={3} />
                    <span>{t('stateProfile')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 justify-center">
                    <Loader2 size={11} className="animate-spin text-blue-900" />
                    <span>{t('stateSecurityKey')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 justify-center">
                    <span className="w-1.5 h-1.5 bg-gray-200 rounded-full" />
                    <span>{t('stateDispatch')}</span>
                  </div>
                </div>
              </div>
            )}

            {inviteProgress === 2 && (
              <div className="py-4">
                <div className="flex flex-col items-center justify-center text-center mb-4">
                  <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-3">
                    <Mail size={22} className="text-green-600" />
                  </div>
                  <h3 className="text-[15px] font-bold text-gray-900">{t('inviteSuccessTitle')}</h3>
                  <p className="text-[12px] text-gray-500 mt-1 max-w-xs">
                    {t('inviteSuccessDesc', { email: newEmail })}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 mb-5 text-[12px]">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t('labelAutoPassword')}</span>
                    <span className="font-mono text-gray-900 font-bold bg-white px-2 py-0.5 rounded border border-gray-200">{tempPassword}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t('labelSecurityAccess')}</span>
                    <span className="font-medium text-gray-900">{newRole} permissions</span>
                  </div>
                </div>

                <div className="flex justify-center border-t border-gray-100 pt-4">
                  <Button onClick={resetAddModal} className="w-full bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]">
                    {t('btnDone')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── User Usage Analytics Drawer (Slides in from the right) ── */}
      {selectedUser && (
        <div
          className="fixed inset-0 bg-black/40 z-40 transition-opacity"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="absolute top-0 right-0 w-[420px] h-full bg-white shadow-2xl z-50 p-6 flex flex-col transition-transform duration-300 transform translate-x-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-150 mb-5">
              <div className="flex items-center gap-2">
                <BarChart2 size={16} className="text-blue-900" />
                <h2 className="text-[15px] font-bold text-gray-900">{t('drawerTitle')}</h2>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            {/* Profile Summary */}
            <div className="flex items-center gap-3.5 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-5">
              <div className="w-12 h-12 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-[15px]">
                {selectedUser.avatar}
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-bold text-gray-900 leading-tight">{selectedUser.name}</h3>
                <p className="text-[11px] text-gray-500 mt-0.5 truncate">{selectedUser.email}</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Shield size={10} className="text-slate-400" />
                  <span className="text-[10px] text-gray-500 font-mono">{selectedUser.role} {t('drawerAccountLabel')}</span>
                </div>
              </div>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-2 gap-3.5 mb-5">
              <div className="border border-gray-150 rounded-xl p-3 bg-white">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{t('colActions')}</span>
                <p className="text-[18px] font-bold text-gray-900 mt-1">{selectedUser.usage.queriesRun}</p>
              </div>
              <div className="border border-gray-150 rounded-xl p-3 bg-white">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{t('drawerSpendLabel')}</span>
                <p className="text-[18px] font-bold text-blue-900 mt-1">{selectedUser.usage.monthlyCost}</p>
              </div>
            </div>

            {/* Usage Details List */}
            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div>
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">{t('colDetails')}</h4>
                <div className="bg-gray-50 border border-gray-150 rounded-xl p-3.5 space-y-3 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('drawerLatencyLabel')}</span>
                    <span className="font-mono font-semibold text-gray-900">{selectedUser.usage.avgLatency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('drawerPreferredModel')}</span>
                    <span className="font-mono font-semibold text-gray-950 bg-white px-2 py-0.5 rounded border border-gray-200">
                      {selectedUser.usage.preferredModel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('drawerTokensLabel')}</span>
                    <span className="font-mono font-semibold text-gray-900">
                      {selectedUser.usage.tokensUsed.toLocaleString()} tokens
                    </span>
                  </div>
                </div>
              </div>

              {/* Simulated Chart */}
              <div>
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">{t('drawerTrendTitle')}</h4>
                <div className="border border-gray-150 rounded-xl p-3 bg-white flex items-end justify-between h-[110px] pt-4">
                  {[20, 45, 10, 60, 30, 85, 40].map((val, idx) => {
                    const days = ["M", "T", "W", "T", "F", "S", "S"];
                    return (
                      <div key={idx} className="flex flex-col items-center gap-1.5 w-7">
                        <div className="w-full bg-blue-950/20 rounded-t-sm relative flex items-end h-[60px]">
                          <div
                            className="w-full bg-blue-900 rounded-t-sm transition-all duration-300"
                            style={{ height: `${val}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400 font-mono font-semibold">{days[idx]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drawer Actions */}
            <div className="pt-4 border-t border-gray-150 mt-5 flex gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                className="text-[12px] h-9 text-red-600 hover:text-red-700 border-gray-300 bg-white"
                onClick={() => {
                  toggleUserStatus(selectedUser.id);
                  setSelectedUser(null);
                }}
              >
                {selectedUser.status === "Active" ? t('actionSuspend') : t('actionReactivate')}
              </Button>
              <Button
                size="sm"
                className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] h-9"
                onClick={() => setSelectedUser(null)}
              >
                {t('drawerBtnClose')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
