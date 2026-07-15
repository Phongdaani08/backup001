'use client';

import React from 'react';
import MainLayout from '@/layouts/MainLayout';
import { AIModelsPage } from '@/features/ai-models/components/AIModelsPage';

export default function AIModelsRoute() {
  return (
    <MainLayout currentPath="/ai-models">
      <AIModelsPage />
    </MainLayout>
  );
}
