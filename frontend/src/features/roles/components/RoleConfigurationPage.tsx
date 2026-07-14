"use client";

import React, { useState } from "react";
import { Plus, Shield, ShieldCheck, Lock, History, Cloud, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PermissionRow {
  key: string;
  label: string;
  description: string;
  category: "DATA ACCESS" | "MANAGEMENT" | "AI FEATURES";
}

const PERMISSION_ROWS: PermissionRow[] = [
  { key: "view_data", label: "View Data", description: "Access to browse datasets and table schemas.", category: "DATA ACCESS" },
  { key: "execute_queries", label: "Execute Queries", description: "Run SQL commands in the query editor.", category: "DATA ACCESS" },
  { key: "export_results", label: "Export Results", description: "Download data in CSV, JSON, or Parquet.", category: "DATA ACCESS" },
  { key: "invite_users", label: "Invite Users", description: "Add new members to the organization.", category: "MANAGEMENT" },
  { key: "edit_roles", label: "Edit Roles", description: "Modify permission matrix for existing roles.", category: "MANAGEMENT" },
  { key: "manage_billing", label: "Manage Billing", description: "Update credit cards and billing information.", category: "MANAGEMENT" },
  { key: "change_llm", label: "Change LLM Models", description: "Switch between GPT-4, Claude 3, and Local Llama.", category: "AI FEATURES" },
  { key: "configure_api", label: "Configure API Keys", description: "Manage credentials for database connectors.", category: "AI FEATURES" },
  { key: "view_analytics", label: "View Usage Analytics", description: "Monitor token usage and query volume per user.", category: "AI FEATURES" },
];

type MatrixState = Record<string, { dataArchitect: boolean; analyst: boolean; viewer: boolean }>;

const INITIAL_MATRIX: Record<string, MatrixState> = {
  Admin: {
    view_data: { dataArchitect: true, analyst: true, viewer: true },
    execute_queries: { dataArchitect: true, analyst: true, viewer: false },
    export_results: { dataArchitect: true, analyst: false, viewer: false },
    invite_users: { dataArchitect: false, analyst: false, viewer: false },
    edit_roles: { dataArchitect: false, analyst: false, viewer: false },
    manage_billing: { dataArchitect: false, analyst: false, viewer: false },
    change_llm: { dataArchitect: true, analyst: false, viewer: false },
    configure_api: { dataArchitect: true, analyst: false, viewer: false },
    view_analytics: { dataArchitect: true, analyst: true, viewer: false },
  },
  "Data Analyst": {
    view_data: { dataArchitect: true, analyst: true, viewer: true },
    execute_queries: { dataArchitect: true, analyst: true, viewer: true },
    export_results: { dataArchitect: true, analyst: true, viewer: false },
    invite_users: { dataArchitect: false, analyst: false, viewer: false },
    edit_roles: { dataArchitect: false, analyst: false, viewer: false },
    manage_billing: { dataArchitect: false, analyst: false, viewer: false },
    change_llm: { dataArchitect: true, analyst: true, viewer: false },
    configure_api: { dataArchitect: false, analyst: false, viewer: false },
    view_analytics: { dataArchitect: true, analyst: true, viewer: false },
  },
  "Business Analyst": {
    view_data: { dataArchitect: true, analyst: true, viewer: true },
    execute_queries: { dataArchitect: false, analyst: true, viewer: true },
    export_results: { dataArchitect: false, analyst: true, viewer: false },
    invite_users: { dataArchitect: false, analyst: false, viewer: false },
    edit_roles: { dataArchitect: false, analyst: false, viewer: false },
    manage_billing: { dataArchitect: false, analyst: false, viewer: false },
    change_llm: { dataArchitect: false, analyst: true, viewer: false },
    configure_api: { dataArchitect: false, analyst: false, viewer: false },
    view_analytics: { dataArchitect: false, analyst: true, viewer: false },
  },
  User: {
    view_data: { dataArchitect: false, analyst: false, viewer: true },
    execute_queries: { dataArchitect: false, analyst: false, viewer: false },
    export_results: { dataArchitect: false, analyst: false, viewer: false },
    invite_users: { dataArchitect: false, analyst: false, viewer: false },
    edit_roles: { dataArchitect: false, analyst: false, viewer: false },
    manage_billing: { dataArchitect: false, analyst: false, viewer: false },
    change_llm: { dataArchitect: false, analyst: false, viewer: false },
    configure_api: { dataArchitect: false, analyst: false, viewer: false },
    view_analytics: { dataArchitect: false, analyst: false, viewer: false },
  },
};

export function RoleConfigurationPage() {
  const [activeRole, setActiveRole] = useState<string>("Admin");
  const [matrix, setMatrix] = useState<Record<string, MatrixState>>(INITIAL_MATRIX);
  const [showSaveToast, setShowSaveToast] = useState(false);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  
  // Create New Role Inputs
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  const handleCheckboxChange = (permKey: string, col: "dataArchitect" | "analyst" | "viewer") => {
    setMatrix((prev) => {
      const roleMatrix = prev[activeRole] || {};
      const rowState = roleMatrix[permKey] || { dataArchitect: false, analyst: false, viewer: false };
      return {
        ...prev,
        [activeRole]: {
          ...roleMatrix,
          [permKey]: {
            ...rowState,
            [col]: !rowState[col],
          },
        },
      };
    });
  };

  const handleSaveChanges = () => {
    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3000);
  };

  const handleResetDefaults = () => {
    setMatrix(INITIAL_MATRIX);
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;

    const formattedRoleName = newRoleName.trim();
    
    // Add default blank permission mapping for new role
    setMatrix((prev) => ({
      ...prev,
      [formattedRoleName]: {
        view_data: { dataArchitect: false, analyst: false, viewer: true },
        execute_queries: { dataArchitect: false, analyst: false, viewer: false },
        export_results: { dataArchitect: false, analyst: false, viewer: false },
        invite_users: { dataArchitect: false, analyst: false, viewer: false },
        edit_roles: { dataArchitect: false, analyst: false, viewer: false },
        manage_billing: { dataArchitect: false, analyst: false, viewer: false },
        change_llm: { dataArchitect: false, analyst: false, viewer: false },
        configure_api: { dataArchitect: false, analyst: false, viewer: false },
        view_analytics: { dataArchitect: false, analyst: false, viewer: false },
      },
    }));

    setActiveRole(formattedRoleName);
    setShowAddRoleModal(false);
    setNewRoleName("");
    setNewRoleDesc("");
  };

  const currentRoleMatrix = matrix[activeRole] || {};

  return (
    <div className="flex flex-col h-full bg-slate-50 relative overflow-hidden">
      {/* Top Header Bar matching Screenshot 9 */}
      <header className="flex items-center justify-between h-[46px] border-b border-slate-200 px-6 shrink-0 bg-white">
        <span className="text-[13px] font-semibold text-gray-800">Roles &amp; Permissions</span>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        {/* Title row */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[26px] font-bold text-gray-900 tracking-tight leading-tight">Role Configuration</h1>
            <p className="text-[13px] text-gray-505 mt-1">
              Manage organizational roles and their granular access permissions.
            </p>
          </div>
          <button
            onClick={() => setShowAddRoleModal(true)}
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] font-medium h-9 px-4 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={14} /> Create New Role
          </button>
        </div>

        {/* Permission Grid Panel */}
        <div className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col">
          {/* Main Matrix Content Split */}
          <div className="grid grid-cols-[200px_1fr] min-h-[500px]">
            {/* Left Roles Sidebar Pane */}
            <div className="border-r border-gray-200 bg-slate-50/50 p-4 space-y-2">
              {Object.keys(matrix).map((role) => {
                const isActive = activeRole === role;
                return (
                  <button
                    key={role}
                    onClick={() => setActiveRole(role)}
                    className={`w-full text-center py-2.5 px-4 rounded-lg text-[13px] font-medium border transition-all ${
                      isActive
                        ? "bg-[#e8f2eb] text-[#2e7d32] border-[#2e7d32]/30 shadow-sm"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>

            {/* Right Permission Grid Pane */}
            <div className="flex flex-col">
              <div className="grid grid-cols-[1.5fr_100px_100px_100px] border-b border-gray-200 bg-gray-50/50 font-semibold text-[11px] text-gray-500 uppercase tracking-wider text-center">
                <div className="px-5 py-3 text-left">Permission Scope</div>
                <div className="px-3 py-3">Data Architect</div>
                <div className="px-3 py-3">Analyst</div>
                <div className="px-3 py-3">Viewer</div>
              </div>

              <div className="flex-1 divide-y divide-gray-100">
                {/* Group Rows by category */}
                {["DATA ACCESS", "MANAGEMENT", "AI FEATURES"].map((cat) => {
                  const catRows = PERMISSION_ROWS.filter((r) => r.category === cat);
                  return (
                    <div key={cat}>
                      {/* Section header */}
                      <div className="bg-slate-50/70 border-b border-gray-100 px-5 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Lock size={10} />
                        {cat}
                      </div>
                      <div className="divide-y divide-gray-100">
                        {catRows.map((perm) => {
                          const val = currentRoleMatrix[perm.key] || { dataArchitect: false, analyst: false, viewer: false };
                          return (
                            <div
                              key={perm.key}
                              className="grid grid-cols-[1.5fr_100px_100px_100px] items-center text-center hover:bg-slate-50/30 py-2.5"
                            >
                              <div className="px-5 text-left">
                                <p className="text-[13px] font-semibold text-gray-900">{perm.label}</p>
                                <p className="text-[11px] text-gray-450 mt-0.5 leading-normal">{perm.description}</p>
                              </div>
                              <div className="flex justify-center">
                                <input
                                  type="checkbox"
                                  checked={val.dataArchitect}
                                  onChange={() => handleCheckboxChange(perm.key, "dataArchitect")}
                                  className="w-4 h-4 rounded text-blue-900 focus:ring-blue-900 border-gray-300 cursor-pointer"
                                />
                              </div>
                              <div className="flex justify-center">
                                <input
                                  type="checkbox"
                                  checked={val.analyst}
                                  onChange={() => handleCheckboxChange(perm.key, "analyst")}
                                  className="w-4 h-4 rounded text-blue-900 focus:ring-blue-900 border-gray-300 cursor-pointer"
                                />
                              </div>
                              <div className="flex justify-center">
                                <input
                                  type="checkbox"
                                  checked={val.viewer}
                                  onChange={() => handleCheckboxChange(perm.key, "viewer")}
                                  className="w-4 h-4 rounded text-blue-900 focus:ring-blue-900 border-gray-300 cursor-pointer"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Warning & Buttons matching Screenshot 9 */}
          <div className="border-t border-gray-200 px-6 py-4 bg-white flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-500 max-w-md">
              <Info size={16} className="shrink-0 mt-0.5" />
              <p className="text-[12px] leading-normal font-normal">
                Changes to roles will affect all associated users immediately upon saving.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-[12px] border-gray-300 text-slate-800 bg-white"
                onClick={handleResetDefaults}
              >
                Reset Defaults
              </Button>
              <Button
                size="sm"
                className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] h-9 px-4 font-semibold shadow-sm"
                onClick={handleSaveChanges}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>

        {/* Benefits cards matching Screenshot 9 */}
        <div className="grid grid-cols-3 gap-4">
          <div className="border border-gray-200 bg-white rounded-xl p-4 flex gap-3 shadow-sm">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
              <ShieldCheck size={18} className="text-blue-900" />
            </div>
            <div>
              <h4 className="text-[13px] font-bold text-gray-950">Zero Trust Architecture</h4>
              <p className="text-[11px] text-gray-500 leading-normal mt-1">
                Permissions are enforced at the API gateway level, ensuring no unauthorized database execution can bypass the UI settings.
              </p>
            </div>
          </div>

          <div className="border border-gray-200 bg-white rounded-xl p-4 flex gap-3 shadow-sm">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
              <History size={18} className="text-blue-900" />
            </div>
            <div>
              <h4 className="text-[13px] font-bold text-gray-950">Audit Logging</h4>
              <p className="text-[11px] text-gray-500 leading-normal mt-1">
                Every change made to this matrix is logged with timestamp, user ID, and IP address for compliance tracking.
              </p>
            </div>
          </div>

          <div className="border border-gray-200 bg-white rounded-xl p-4 flex gap-3 shadow-sm">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
              <Cloud size={18} className="text-blue-900" />
            </div>
            <div>
              <h4 className="text-[13px] font-bold text-gray-950">SSO Mapping</h4>
              <p className="text-[11px] text-gray-500 leading-normal mt-1">
                Sync these roles with your Okta, Azure AD, or Google Workspace directory groups for automated provisioning.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Save Success Toast */}
      {showSaveToast && (
        <div className="fixed bottom-5 right-5 bg-blue-950 text-white rounded-lg shadow-xl px-4 py-3 z-50 flex items-center gap-2.5 border border-blue-900/50 animate-bounce">
          <ShieldCheck size={18} className="text-green-400" />
          <div className="text-[12px]">
            <p className="font-semibold">Permissions Saved Successfully!</p>
            <p className="text-slate-300 mt-0.5">Authorization matrix changes have been dispatched globally.</p>
          </div>
        </div>
      )}

      {/* ── Create New Role Modal ── */}
      {showAddRoleModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-[400px] p-6 relative">
            <button onClick={() => setShowAddRoleModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
            <h2 className="text-[15px] font-bold text-gray-900 mb-4">Create New Role</h2>
            <form onSubmit={handleCreateRole} className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold text-gray-700 mb-1 block">Role Name</label>
                <Input
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Compliance Manager"
                  className="h-9 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[12px] font-semibold text-gray-700 mb-1 block">Description</label>
                <textarea
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Explain role accessibility..."
                  className="w-full text-[13px] border border-gray-300 rounded-md px-3 py-2 min-h-[70px] focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowAddRoleModal(false)} className="text-[12px]">
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]">
                  Create Role
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
