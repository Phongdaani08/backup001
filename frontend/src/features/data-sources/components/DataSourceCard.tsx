"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { DataSourceConnection } from "../hooks/useDataSourceLogic";

export interface DataSourceCardProps {
  icon: React.ReactNode;
  name: string;
  description: string;
  connections: DataSourceConnection[];
  onEdit?: (source: string) => void;
  onImportCSV?: (source: string) => void;
  onConnected?: () => void;
  showImportCSV?: boolean;
}

export function DataSourceCard({
  icon,
  name,
  description,
  connections,
  onEdit,
  onImportCSV,
  onConnected,
  showImportCSV = false,
}: DataSourceCardProps) {
  const t = useTranslations('dataSources');
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 mb-4">
      {/* Header */}
      <div className="flex items-start gap-4 mb-5">
        <div className="w-10 h-10 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div>
          <h3 className="text-[15px] font-semibold text-gray-900 mb-1">{name}</h3>
          <p className="text-[12px] text-gray-500 leading-relaxed max-w-[220px]">
            {description}
          </p>
        </div>
      </div>

      {/* Connections Table */}
      {connections.length > 0 && (
        <div className="mb-5">
          {/* Table Header */}
          <div className="grid grid-cols-[2fr_2fr_1.5fr_2fr] border-b border-gray-100 pb-2 mb-1">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1">
              {t('sourceCol')}
            </span>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1">
              {t('roleCol')}
            </span>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1">
              {t('statusCol')}
            </span>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1">
              {t('actionsCol')}
            </span>
          </div>

          {/* Table Rows */}
          {connections.map((conn, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[2fr_2fr_1.5fr_2fr] items-center py-2.5 border-b border-gray-50 last:border-0"
            >
              {/* Source */}
              <span className="text-[12px] font-medium text-gray-800 px-1">
                {conn.source}
              </span>

              {/* Role */}
              <span className="text-[12px] text-gray-600 px-1">
                {conn.role.join(", ")}
              </span>

              {/* Status */}
              <div className="flex items-center gap-1.5 px-1">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    conn.status === "online" ? "bg-green-500" : "bg-red-400"
                  }`}
                />
                <span
                  className={`text-[12px] ${
                    conn.status === "online" ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {conn.status === "online" ? t('onlineText') : t('offlineText')}
                </span>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 px-1">
                {onEdit && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-3 text-[11px] font-medium border-gray-300 text-gray-700 hover:bg-gray-50"
                    onClick={() => onEdit(conn.source)}
                  >
                    {t('editButton')}
                  </Button>
                )}
                {showImportCSV && onImportCSV && (
                  <Button
                    size="sm"
                    className="h-7 px-3 text-[11px] font-medium bg-[#1a2744] hover:bg-[#243460] text-white flex items-center gap-1.5"
                    onClick={() => onImportCSV(conn.source)}
                  >
                    <Upload size={11} strokeWidth={2} />
                    {t('importCsvButton')}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Connected Button */}
      <div>
        <Button
          size="sm"
          className="h-8 px-4 text-[12px] font-medium bg-[#1a2744] hover:bg-[#243460] text-white rounded-md"
          onClick={onConnected}
        >
          {t('connectedButton')}
        </Button>
      </div>
    </div>
  );
}
