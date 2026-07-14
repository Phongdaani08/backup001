'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';

interface MainLayoutProps {
  children: React.ReactNode;
  currentPath: string;
}

export default function MainLayout({ children, currentPath }: MainLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      <Sidebar collapsed={collapsed} onCollapse={setCollapsed} currentPath={currentPath} />
      <main className="flex-1 min-h-screen bg-slate-50 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
