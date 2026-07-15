"use client";

import React from "react";
import MainLayout from "@/layouts/MainLayout";
import { KnowledgeBasePage } from "@/features/knowledge-base/components/KnowledgeBasePage";

export default function KnowledgeBaseRoute() {
  return (
    <MainLayout currentPath="/knowledge-base">
      <KnowledgeBasePage />
    </MainLayout>
  );
}
