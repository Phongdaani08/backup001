'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';

interface LanguageSwitcherProps {
  collapsed?: boolean;
}

export default function LanguageSwitcher({ collapsed = false }: LanguageSwitcherProps) {
  const locale = useLocale();
  const router = useRouter();

  const switchLanguage = (newLocale: string) => {
    // Set cookie NEXT_LOCALE with 1 year expiration
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
    
    // Refresh the router to update Server Components dynamically
    router.refresh();
  };

  const toggleLocale = () => {
    const nextLocale = locale === 'en' ? 'th' : 'en';
    switchLanguage(nextLocale);
  };

  if (collapsed) {
    return (
      <Button
        type="text"
        icon={<GlobalOutlined style={{ fontSize: '16px', color: '#64748b' }} />}
        onClick={toggleLocale}
        className="w-full flex items-center justify-center hover:bg-slate-100"
        title={locale === 'en' ? 'เปลี่ยนเป็นภาษาไทย' : 'Switch to English'}
      />
    );
  }

  return (
    <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg select-none transition-all duration-200">
      <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold tracking-wider">
        <GlobalOutlined className="text-slate-400 text-xs" />
        <span>LANG</span>
      </div>
      <div className="flex bg-slate-200/50 p-0.5 rounded-[6px] border border-slate-100">
        <button
          onClick={() => switchLanguage('en')}
          className={`px-2.5 py-0.5 rounded-[4px] text-[11px] font-bold tracking-tight transition-all duration-200 cursor-pointer ${
            locale === 'en'
              ? 'bg-[#091b39] text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 bg-transparent'
          }`}
        >
          EN
        </button>
        <button
          onClick={() => switchLanguage('th')}
          className={`px-2.5 py-0.5 rounded-[4px] text-[11px] font-bold tracking-tight transition-all duration-200 cursor-pointer ${
            locale === 'th'
              ? 'bg-[#091b39] text-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 bg-transparent'
          }`}
        >
          TH
        </button>
      </div>
    </div>
  );
}
