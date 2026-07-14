"use client";

import React from "react";
import MainLayout from "@/layouts/MainLayout";
import { UsageAnalyticsPage } from "@/features/usage-analytics/components/UsageAnalyticsPage";

export default function UsageAnalyticsRoute() {
  return (
    <MainLayout currentPath="/usage-analytics">
      <UsageAnalyticsPage />
    </MainLayout>
  );
}
