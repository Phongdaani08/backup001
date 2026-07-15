'use client';

import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  SlidersHorizontal, 
  Trash2, 
  Cpu, 
  Cloud, 
  Eye, 
  EyeOff, 
  Lock, 
  X, 
  HelpCircle,
  Check,
  AlertCircle
} from 'lucide-react';
import { useAIModelsLogic } from '../hooks/useAIModelsLogic';

export function AIModelsPage() {
  const {
    models,
    searchQuery,
    setSearchQuery,
    modalOpen,
    setModalOpen,
    currentStep,
    setCurrentStep,
    
    // Local form state & actions
    localName,
    setLocalName,
    localEndpoint,
    setLocalEndpoint,
    localContext,
    setLocalContext,
    handleSaveLocal,

    // External form state & actions
    externalProvider,
    setExternalProvider,
    externalUrl,
    setExternalUrl,
    externalName,
    setExternalName,
    externalKey,
    setExternalKey,
    testingConnection,
    testSuccess,
    handleTestConnection,
    handleSaveExternal,

    // Access control state
    workspaceQuery,
    setWorkspaceQuery,
    allWorkspaces,
    setAllWorkspaces,
    immediateActivation,
    setImmediateActivation,

    // Actions
    handleOpenModal,
    toggleStatus,
    deleteModel,
  } = useAIModelsLogic();

  const [keyVisible, setKeyVisible] = useState(false);

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] relative overflow-hidden">
      {/* Top Header Bar matching Screenshot 13 */}
      <header className="flex items-center justify-between h-[46px] border-b border-slate-200 px-6 shrink-0 bg-white">
        <span className="text-[13px] font-semibold text-gray-800">AI Models &amp; Providers</span>
        <button
          onClick={handleOpenModal}
          className="bg-[#091b39] hover:bg-[#0d2a4f] text-white text-[11px] font-semibold h-8 px-4 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Plus size={12} /> Add Model
        </button>
      </header>

      {/* Main Table Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-4">
        {/* Search & Filter Bar */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div className="relative w-[280px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search models..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8.5 pr-4 rounded-lg border border-gray-200 text-[11.5px] focus:outline-none focus:border-blue-500 bg-white placeholder-gray-400"
            />
          </div>
          <button className="flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-gray-200 bg-white hover:bg-slate-50 text-[11.5px] text-gray-600 font-semibold cursor-pointer transition-colors">
            <SlidersHorizontal size={12} /> Filter
          </button>
        </div>

        {/* Table Container */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-slate-50 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-4 px-6 font-bold">Provider Name</th>
                <th className="py-4 px-6 font-bold">Model Type</th>
                <th className="py-4 px-6 font-bold">Status</th>
                <th className="py-4 px-6 font-bold">Assigned Workspaces</th>
                <th className="py-4 px-6 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {models.map((model) => (
                <tr key={model.id} className="border-b border-gray-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                  {/* Provider Name */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200 text-slate-600 font-mono text-[10px] font-bold">
                        {model.provider === 'OpenAI' && 'WY'}
                        {model.provider === 'Anthropic' && 'A'}
                        {model.provider === 'Local Qwen' && 'LQ'}
                        {model.provider === 'Mistral' && 'M'}
                        {!['OpenAI', 'Anthropic', 'Local Qwen', 'Mistral'].includes(model.provider) && model.provider.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[12.5px] font-semibold text-gray-900 leading-normal">{model.provider}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5 font-mono">{model.name}</p>
                      </div>
                    </div>
                  </td>

                  {/* Model Type */}
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      model.type === 'External' 
                        ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {model.type}
                    </span>
                  </td>

                  {/* Status Toggle Switch */}
                  <td className="py-4 px-6">
                    <button
                      onClick={() => toggleStatus(model.id)}
                      className={`relative inline-flex h-5.5 w-10.5 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        model.status ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none flex items-center justify-center h-4.5 w-4.5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                          model.status ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      >
                        {model.status && <Check size={8} className="text-emerald-500 stroke-[3]" />}
                      </span>
                    </button>
                  </td>

                  {/* Assigned Workspaces */}
                  <td className="py-4 px-6">
                    <span className="text-[12px] text-gray-700 font-medium">{model.workspaces} Workspaces</span>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => deleteModel(model.id)}
                      className="text-gray-400 hover:text-red-600 transition-colors p-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                      title="Delete model"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}

              {models.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400 text-[12px]">
                    No models found matching the search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Table Footer */}
          <div className="border-t border-gray-100 px-6 py-4 flex items-center justify-between bg-slate-50/50">
            <span className="text-[11px] text-gray-400 font-medium">
              Showing 1 to {models.length} of {models.length} entries
            </span>
            <div className="flex gap-2">
              <button className="px-3.5 py-1.5 rounded-lg border border-gray-200 bg-white text-[11px] text-gray-400 font-bold cursor-not-allowed">
                Previous
              </button>
              <button className="px-3.5 py-1.5 rounded-lg border border-gray-200 bg-white text-[11px] text-gray-400 font-bold cursor-not-allowed">
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-step Add Model Dialog (Screenshots 14, 15, 16, 17) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-[500px] border border-gray-200 overflow-hidden flex flex-col relative animate-in fade-in zoom-in duration-200">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-gray-100 flex-shrink-0">
              <h3 className="text-[14px] font-bold text-gray-900">
                {currentStep === 'select_type' && 'Add New AI Model'}
                {currentStep === 'local_form' && 'Add Local LLM'}
                {currentStep === 'external_form' && 'Add External AI Provider'}
                {currentStep === 'access_control' && 'Assign Model Access'}
              </h3>
              <button 
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X size={15} />
              </button>
            </div>

            {/* Step 1: Select Type Dialog (Screenshot 14) */}
            {currentStep === 'select_type' && (
              <div className="p-6 space-y-5">
                <p className="text-[12.5px] text-gray-500 text-center leading-normal">
                  Select the type of AI model you want to deploy to your environment.
                </p>

                <div className="grid grid-cols-2 gap-4">
                  {/* Local LLM card option */}
                  <button
                    onClick={() => setCurrentStep('local_form')}
                    className="border border-gray-200 rounded-xl p-5 hover:border-blue-500 hover:bg-slate-50/50 flex flex-col items-center text-center gap-3 transition-all cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-blue-50 transition-colors">
                      <Cpu size={18} className="text-slate-500 group-hover:text-blue-500 transition-colors" />
                    </div>
                    <div>
                      <h4 className="text-[12.5px] font-bold text-gray-900">Local LLM</h4>
                      <p className="text-[10px] text-gray-400 mt-1 leading-normal">Host on your own infrastructure</p>
                    </div>
                  </button>

                  {/* External AI Provider card option */}
                  <button
                    onClick={() => setCurrentStep('external_form')}
                    className="border border-gray-200 rounded-xl p-5 hover:border-blue-500 hover:bg-slate-50/50 flex flex-col items-center text-center gap-3 transition-all cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-blue-50 transition-colors">
                      <Cloud size={18} className="text-slate-500 group-hover:text-blue-500 transition-colors" />
                    </div>
                    <div>
                      <h4 className="text-[12.5px] font-bold text-gray-900">External AI Provider</h4>
                      <p className="text-[10px] text-gray-400 mt-1 leading-normal">Connect via API Key</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2 (Local): Local LLM Form (Screenshot 17) */}
            {currentStep === 'local_form' && (
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Model Name</label>
                  <input
                    type="text"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                    className="w-full h-9.5 px-3.5 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Runtime Endpoint URL</label>
                  <input
                    type="text"
                    value={localEndpoint}
                    onChange={(e) => setLocalEndpoint(e.target.value)}
                    className="w-full h-9.5 px-3.5 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-gray-400 leading-normal block">
                    Ensure the endpoint is accessible from the GenBI core server.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Max Context Length (Tokens)</label>
                  <input
                    type="number"
                    value={localContext}
                    onChange={(e) => setLocalContext(Number(e.target.value))}
                    className="w-full h-9.5 px-3.5 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Footer Actions */}
                <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 mt-2">
                  <button 
                    onClick={() => setCurrentStep('select_type')}
                    className="px-4 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-gray-600 cursor-pointer h-9.5 transition-colors"
                  >
                    Test Model
                  </button>
                  <button 
                    onClick={handleSaveLocal}
                    className="px-4 py-1.5 rounded-lg bg-[#091b39] hover:bg-[#0d2a4f] text-white text-[12px] font-semibold cursor-pointer h-9.5 transition-colors"
                  >
                    Save &amp; Assign
                  </button>
                </div>
              </div>
            )}

            {/* Step 2 (External): External AI Provider (Screenshot 15) */}
            {currentStep === 'external_form' && (
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Select Provider Adapter</label>
                  <select
                    value={externalProvider}
                    onChange={(e) => setExternalProvider(e.target.value)}
                    className="w-full h-9.5 px-3 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="OpenAI">OpenAI</option>
                    <option value="Anthropic">Anthropic</option>
                    <option value="Mistral">Mistral</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Base URL</label>
                    <input
                      type="text"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      className="w-full h-9.5 px-3.5 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Model Name</label>
                    <input
                      type="text"
                      value={externalName}
                      onChange={(e) => setExternalName(e.target.value)}
                      className="w-full h-9.5 px-3.5 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Security Configuration BYOK Section */}
                <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Lock size={12} className="text-slate-500" />
                    <h4 className="text-[11.5px] font-bold text-gray-800">Security Configuration</h4>
                  </div>
                  <p className="text-[10px] text-gray-400 -mt-1 leading-normal">
                    Bring Your Own Key (BYOK) encryption setup.
                  </p>

                  <div className="space-y-1.5 mt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">API Key</label>
                      <Lock size={11} className="text-gray-300" />
                    </div>
                    <div className="relative">
                      <input
                        type={keyVisible ? 'text' : 'password'}
                        value={externalKey}
                        onChange={(e) => setExternalKey(e.target.value)}
                        className="w-full h-9 px-3.5 pr-8.5 rounded-lg border border-gray-200 text-[11.5px] bg-white focus:outline-none focus:border-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setKeyVisible(!keyVisible)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-650 cursor-pointer"
                      >
                        {keyVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                    <span className="text-[9.5px] text-gray-400 leading-normal block">
                      Key is encrypted at rest using AES-256 and will not be displayed again.
                    </span>
                  </div>
                </div>

                {/* Footer connection testing / actions */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleTestConnection}
                      disabled={testingConnection}
                      className="px-3.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-gray-600 cursor-pointer h-9.5 transition-colors disabled:opacity-50"
                    >
                      {testingConnection ? 'Testing...' : 'Test Connection'}
                    </button>
                    {testSuccess && (
                      <span className="text-emerald-600 text-[10.5px] font-bold flex items-center gap-1">
                        <Check size={12} className="stroke-[3]" /> Connection Successful
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setCurrentStep('access_control')}
                    className="px-4 py-1.5 rounded-lg bg-[#091b39] hover:bg-[#0d2a4f] text-white text-[12px] font-semibold cursor-pointer h-9.5 transition-colors"
                  >
                    Next: Access Control
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Access Control (Screenshot 16) */}
            {currentStep === 'access_control' && (
              <div className="p-6 space-y-4">
                {/* Configure Workspace blue alert */}
                <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-4 flex gap-3">
                  <AlertCircle size={15} className="text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-[12px] font-bold text-blue-900 leading-normal">Configure Workspace Deployment</h4>
                    <p className="text-[10px] text-blue-700/80 mt-1 leading-relaxed">
                      Select which workspaces can access this model's API endpoints and user interfaces. Changes will be propagated within 5 minutes.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Target Workspaces</label>
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search workspaces to assign..."
                      value={workspaceQuery}
                      onChange={(e) => setWorkspaceQuery(e.target.value)}
                      className="w-full h-9.5 pl-8.5 pr-4 rounded-lg border border-gray-200 text-[12px] bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Make available to all workspaces checkbox */}
                <label className="flex items-center gap-2.5 cursor-pointer py-1 select-none">
                  <input
                    type="checkbox"
                    checked={allWorkspaces}
                    onChange={(e) => setAllWorkspaces(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 border-gray-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-[12px] text-gray-700 font-semibold leading-none">
                    Make available to all workspaces
                  </span>
                </label>

                {/* Immediate Activation green toggle switch */}
                <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 flex justify-between items-center">
                  <div>
                    <h4 className="text-[12px] font-bold text-gray-800">Immediate Activation</h4>
                    <p className="text-[10px] text-gray-400 mt-1 leading-normal">
                      Enable this model immediately upon deployment. Users can start inferencing right away.
                    </p>
                  </div>
                  <button
                    onClick={() => setImmediateActivation(!immediateActivation)}
                    className={`relative inline-flex h-5.5 w-10.5 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      immediateActivation ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none flex items-center justify-center h-4.5 w-4.5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        immediateActivation ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    >
                      {immediateActivation && <Check size={8} className="text-emerald-500 stroke-[3]" />}
                    </span>
                  </button>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 mt-2">
                  <button
                    onClick={() => setCurrentStep('external_form')}
                    className="px-4 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-gray-600 cursor-pointer h-9.5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveExternal}
                    className="px-4.5 py-1.5 rounded-lg bg-[#091b39] hover:bg-[#0d2a4f] text-white text-[12px] font-semibold cursor-pointer h-9.5 transition-colors flex items-center gap-1.5"
                  >
                    Save &amp; Deploy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
