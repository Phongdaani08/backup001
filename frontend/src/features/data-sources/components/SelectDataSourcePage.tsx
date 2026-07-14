"use client";

import React from "react";
import { Search } from "lucide-react";
import { PostgreSQLIcon, SnowflakeIcon } from "./icons";
import { DataSourceCard } from "./DataSourceCard";
import { useDataSourceLogic, DataSource } from "../hooks/useDataSourceLogic";

const dataSources: DataSource[] = [
  {
    id: "postgresql",
    icon: <PostgreSQLIcon />,
    name: "PostgreSQL",
    description:
      "Standard object-relational database system for mission-critical enterprise workloads.",
    connections: [
      {
        source: "172.168.1.25:3000",
        role: ["Admin", "User"],
        status: "online" as const,
      },
    ],
    showImportCSV: true,
  },
  {
    id: "snowflake",
    icon: <SnowflakeIcon />,
    name: "Snowflake",
    description:
      "Standard object-relational database system for mission-critical enterprise workloads.",
    connections: [
      {
        source: "172.168.1.25:3000",
        role: ["Admin", "User"],
        status: "online" as const,
      },
    ],
    showImportCSV: false,
  },
];

export function SelectDataSourcePage() {
  const {
    searchQuery,
    setSearchQuery,
    filteredDataSources,
    handleEdit,
    handleImportCSV,
    handleConnected,
  } = useDataSourceLogic(dataSources);

  return (
    <div className="flex flex-col h-screen w-full bg-gray-100 overflow-hidden">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200 flex items-center px-6 py-0 h-[46px] shrink-0">
        <div className="flex items-center gap-6">
          <button className="text-[13px] font-semibold text-gray-900 border-b-2 border-gray-900 pb-[14px] pt-[14px] leading-none cursor-default">
            Data Source
          </button>
        </div>
        <div className="ml-6 flex items-center relative">
          <Search
            size={13}
            className="absolute left-2.5 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search data sources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-[12px] border border-gray-200 rounded-md bg-white placeholder-gray-400 text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-300 w-[200px]"
          />
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-[20px] font-bold text-gray-900 mb-1">
            Connect to Data Source
          </h1>
          <p className="text-[12px] text-gray-500 leading-relaxed max-w-[340px]">
            Select a database provider from our verified enterprise connectors
            to begin querying with natural language AI.
          </p>
        </div>

        {/* Cards */}
        {filteredDataSources.map((ds) => (
          <DataSourceCard
            key={ds.id}
            icon={ds.icon}
            name={ds.name}
            description={ds.description}
            connections={ds.connections}
            showImportCSV={ds.showImportCSV}
            onEdit={handleEdit}
            onImportCSV={handleImportCSV}
            onConnected={handleConnected}
          />
        ))}

        {filteredDataSources.length === 0 && (
          <div className="text-center py-16 text-gray-400 text-[13px]">
            No data sources found.
          </div>
        )}
      </div>
    </div>
  );
}
