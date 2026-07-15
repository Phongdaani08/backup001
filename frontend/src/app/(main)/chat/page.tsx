'use client';

import React from 'react';
import MainLayout from '@/layouts/MainLayout';
import { ConversationExperience } from '@/features/chat/components/ConversationExperience';

export default function ChatPage() {
  return (
    <MainLayout currentPath="/chat">
      <ConversationExperience />
    </MainLayout>
  );
}
