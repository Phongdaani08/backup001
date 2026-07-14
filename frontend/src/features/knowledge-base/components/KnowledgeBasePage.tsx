"use client";

import { useState } from "react";
import { KbMainList, KbDataSource } from "./KbMainList";
import { KbManageKnowledge } from "./KbManageKnowledge";
import { SynonymManager } from "./SynonymManager";
import { FiltersModal, FilterState } from "./FiltersModal";

type View = "list" | "manage";

export function KnowledgeBasePage() {
  const [view, setView] = useState<View>("list");
  const [selectedSource, setSelectedSource] = useState<KbDataSource | undefined>();
  const [showSynonyms, setShowSynonyms] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const handleManage = (source: KbDataSource) => {
    setSelectedSource(source);
    setView("manage");
  };

  const handleBack = () => {
    setView("list");
    setSelectedSource(undefined);
  };

  return (
    <div className="flex flex-col h-full w-full bg-white overflow-hidden">
      <div className="flex-1 min-w-0 flex flex-col">
        {view === "list" && (
          <KbMainList
            onManageKnowledge={handleManage}
            onShowFilters={() => setShowFilters(true)}
          />
        )}
        {view === "manage" && (
          <KbManageKnowledge
            source={selectedSource}
            onBack={handleBack}
            onShowSynonyms={() => setShowSynonyms(true)}
          />
        )}
      </div>

      {showSynonyms && <SynonymManager onClose={() => setShowSynonyms(false)} />}
      {showFilters && (
        <FiltersModal
          onClose={() => setShowFilters(false)}
          onApply={(_f: FilterState) => {}}
        />
      )}
    </div>
  );
}
