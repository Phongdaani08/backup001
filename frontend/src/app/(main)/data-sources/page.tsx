"use client";

import React from "react";
import MainLayout from "@/layouts/MainLayout";
import { SelectDataSourcePage } from "@/features/data-sources/components/SelectDataSourcePage";

export default function DataSourcesPage() {
  return (
    <MainLayout currentPath="/data-sources">
      <SelectDataSourcePage />
    </MainLayout>
  );
}
