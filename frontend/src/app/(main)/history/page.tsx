'use client';

import React from 'react';
import { Layout, Empty } from 'antd';
import MainLayout from '@/layouts/MainLayout';

const { Content } = Layout;

export default function HistoryPage() {
  return (
    <MainLayout currentPath="/history">
      <Content className="!p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-[#001529] m-0">
              Chat History
            </h1>
            <p className="text-gray-500 mt-1">Browse your past conversations</p>
          </div>
        </div>

        {/* Placeholder: Chat history list will go here */}
        <div className="flex flex-col items-center justify-center py-24">
          <Empty description="No conversation history yet" />
        </div>
      </Content>
    </MainLayout>
  );
}
