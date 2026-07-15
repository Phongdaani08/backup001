"use client";

import React from "react";
import MainLayout from "@/layouts/MainLayout";
import { AuditLogsPage } from "@/features/audit-logs/components/AuditLogsPage";

export default function AuditLogsRoute() {
  return (
    <MainLayout currentPath="/audit-logs">
      <AuditLogsPage />
    </MainLayout>
  );
}
