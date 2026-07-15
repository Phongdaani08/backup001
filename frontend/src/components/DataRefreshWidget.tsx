'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, RefreshCw } from 'lucide-react';

interface DataRefreshWidgetProps {
  refreshKey: number;
  onRefresh: () => void;
}

type RefreshInterval = 1 | 5 | 15 | 30 | null;

export default function DataRefreshWidget({ refreshKey, onRefresh }: DataRefreshWidgetProps) {
  const t = useTranslations('refreshWidget');
  const [intervalMinutes, setIntervalMinutes] = useState<RefreshInterval>(5); // default to 5m
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [elapsedText, setElapsedText] = useState<string>('');
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  // Reset elapsed time whenever parent refreshKey triggers (meaning sync/refresh occurred)
  useEffect(() => {
    setLastRefreshed(new Date());
  }, [refreshKey]);

  // Click outside to close dropdown
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen]);

  // Timer loop for:
  // 1. Updating the elapsed time text locally (preventing parent from re-rendering every second)
  // 2. Triggering auto-refresh check with Page Visibility API check
  useEffect(() => {
    const updateElapsedText = () => {
      const diffSec = Math.floor((Date.now() - lastRefreshed.getTime()) / 1000);
      if (diffSec < 10) {
        setElapsedText(t('justNow'));
      } else if (diffSec < 60) {
        setElapsedText(t('secondsAgo', { seconds: diffSec }));
      } else {
        const diffMin = Math.floor(diffSec / 60);
        setElapsedText(t('minutesAgo', { minutes: diffMin }));
      }
    };

    // Run immediately
    updateElapsedText();

    const timer = setInterval(() => {
      updateElapsedText();

      // Check if auto-refresh interval is set and document is active/visible
      if (intervalMinutes !== null && document.visibilityState === 'visible') {
        const elapsedSeconds = Math.floor((Date.now() - lastRefreshed.getTime()) / 1000);
        const intervalSeconds = intervalMinutes * 60;
        
        if (elapsedSeconds >= intervalSeconds) {
          onRefreshRef.current();
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lastRefreshed, intervalMinutes, t]);

  const handleSelectInterval = (val: RefreshInterval) => {
    setIntervalMinutes(val);
    setDropdownOpen(false);
  };

  const getIntervalLabel = (val: RefreshInterval) => {
    if (val === null) return t('intervalOff');
    return t(`interval${val}m` as any) || `${val}m`;
  };

  return (
    <div className="flex items-center bg-white border border-slate-200 rounded-xl px-4 py-1.5 shadow-xs select-none transition-all duration-200 text-left h-[46px]">
      {/* Last Refreshed segment */}
      <div className="flex flex-col justify-center min-w-[100px]">
        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider leading-none mb-0.5">
          {t('lastRefreshed')}
        </span>
        <span className="text-[13px] font-bold text-slate-800 leading-normal truncate">
          {elapsedText}
        </span>
      </div>

      {/* Divider */}
      <div className="h-7 border-l border-slate-200 mx-3.5 self-center" />

      {/* Auto Refresh segment with dropdown */}
      <div ref={dropdownRef} className="relative flex flex-col justify-center min-w-[70px]">
        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider leading-none mb-0.5">
          {t('auto')}
        </span>
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="flex items-center gap-1.5 text-[13px] font-bold text-[#091b39] hover:text-[#1e3a8a] text-left cursor-pointer transition-colors leading-normal"
        >
          <span>{getIntervalLabel(intervalMinutes)}</span>
          <ChevronDown size={14} className={`text-[#091b39]/75 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown overlay */}
        {dropdownOpen && (
          <div className="absolute top-[48px] right-0 z-50 min-w-[110px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="py-1">
              {([null, 1, 5, 15, 30] as RefreshInterval[]).map((val) => (
                <button
                  key={val === null ? 'off' : val}
                  type="button"
                  onClick={() => handleSelectInterval(val)}
                  className={`w-full px-4 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    intervalMinutes === val
                      ? 'bg-slate-100 text-[#091b39]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {getIntervalLabel(val)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
