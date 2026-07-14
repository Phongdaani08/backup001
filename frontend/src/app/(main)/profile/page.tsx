'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/layouts/MainLayout';
import SettingsModal from '@/components/SettingsModal';

export default function ProfilePage() {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  const handleClose = () => {
    setOpen(false);
    router.push('/chat');
  };

  return (
    <MainLayout currentPath="/profile">
      <div className="flex h-[calc(100vh-88px)] w-full items-center justify-center bg-slate-50">
        <button
          onClick={() => setOpen(true)}
          className="px-6 py-3 bg-[#091b39] text-white rounded-lg hover:bg-[#0d2a4f] transition-all font-semibold shadow-md"
        >
          Open Settings
        </button>
        <SettingsModal open={open} onClose={handleClose} />
      </div>
    </MainLayout>
  );
}
