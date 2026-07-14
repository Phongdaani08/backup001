"use client";

import { useState } from "react";
import { ArrowLeft, Clock, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KbDataSource } from "./KbMainList";
import { BusinessGlossaryTab } from "./tabs/BusinessGlossaryTab";
import { SchemaContextTab } from "./tabs/SchemaContextTab";
import { MetricDefinitionsTab } from "./tabs/MetricDefinitionsTab";
import { SqlCatalogTab } from "./tabs/SqlCatalogTab";
import { TableColumnDescriptionTab } from "./tabs/TableColumnDescriptionTab";
import { JoinRelationshipTab } from "./tabs/JoinRelationshipTab";
import { ApprovedDocsTab } from "./tabs/ApprovedDocsTab";
import {
  PipelineStatusModal,
  IndexingCompleteModal,
  IngestionFailedModal,
  VersionHistoryModal,
} from "./IngestionModals";

const TABS = [
  "Database Schema",
  "Table/Column Description",
  "Business Glossary",
  "Metric Definition",
  "Join Relationship",
  "Verified SQL",
  "Approved Docs",
] as const;

export type ManageTab = (typeof TABS)[number];

interface KbManageKnowledgeProps {
  source?: KbDataSource;
  onBack?: () => void;
  onShowSynonyms?: () => void;
}

export function KbManageKnowledge({ source, onBack, onShowSynonyms }: KbManageKnowledgeProps) {
  const [activeTab, setActiveTab] = useState<ManageTab>("Business Glossary");
  const [search, setSearch] = useState("");
  const [activeModal, setActiveModal] = useState<"pipeline" | "complete" | "failed" | "history" | null>(null);
  const [simulatedVersion, setSimulatedVersion] = useState("v1.3");
  const [simulatedError, setSimulatedError] = useState("");

  const sourceInfo = {
    name: source?.name ?? "PostgreSQL",
    subtitle: source?.subtitle ?? "Sales DW",
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Topbar */}
      <header className="flex items-center justify-between h-[52px] border-b border-slate-200 px-6 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="flex items-center gap-1.5 text-[13px] text-gray-650 hover:text-gray-900 font-medium">
            <ArrowLeft size={14} />
            <span>Back to Knowledge Base</span>
          </button>
          <span className="text-gray-300">/</span>
          <span className="text-[13px] font-bold text-gray-900">Knowledge: {sourceInfo.name} - {sourceInfo.subtitle}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-blue-50 text-blue-800 border border-blue-100 ml-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Last synced: 2 hours ago
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-[12px] border-gray-300 flex items-center gap-1.5 font-medium bg-white text-slate-800 hover:bg-slate-50"
            onClick={() => setActiveModal("history")}
          >
            <Clock size={13} />
            View Version History
          </Button>
          <Button
            size="sm"
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] flex items-center gap-1.5 h-9 px-4 font-semibold shadow-sm"
            onClick={() => setActiveModal("pipeline")}
          >
            <Play size={11} fill="currentColor" />
            Run Ingestion
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8">
        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-gray-200 mb-6">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setSearch(""); // Reset search on tab change
              }}
              className={`px-4 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors ${
                activeTab === tab
                  ? "border-[#1a2744] text-[#1a2744] font-semibold"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "Database Schema"          && <SchemaContextTab          search={search} setSearch={setSearch} />}
        {activeTab === "Table/Column Description" && <TableColumnDescriptionTab search={search} setSearch={setSearch} />}
        {activeTab === "Business Glossary"        && (
          <BusinessGlossaryTab
            search={search}
            setSearch={setSearch}
            onShowSynonyms={onShowSynonyms}
          />
        )}
        {activeTab === "Metric Definition"        && <MetricDefinitionsTab      search={search} setSearch={setSearch} />}
        {activeTab === "Join Relationship"        && <JoinRelationshipTab        search={search} setSearch={setSearch} />}
        {activeTab === "Verified SQL"             && <SqlCatalogTab             search={search} setSearch={setSearch} />}
        {activeTab === "Approved Docs"            && <ApprovedDocsTab />}
      </div>

      {/* Modals */}
      {activeModal === "pipeline" && (
        <PipelineStatusModal
          source={sourceInfo}
          onClose={() => setActiveModal(null)}
          onSuccess={(v) => {
            setSimulatedVersion(v);
            setActiveModal("complete");
          }}
          onFailure={(err) => {
            setSimulatedError(err);
            setActiveModal("failed");
          }}
        />
      )}

      {activeModal === "complete" && (
        <IndexingCompleteModal
          source={sourceInfo}
          version={simulatedVersion}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "failed" && (
        <IngestionFailedModal
          source={sourceInfo}
          errorMsg={simulatedError}
          onClose={() => setActiveModal(null)}
          onRetry={() => setActiveModal("pipeline")}
        />
      )}

      {activeModal === "history" && (
        <VersionHistoryModal
          source={sourceInfo}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
