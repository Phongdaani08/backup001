'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { ShieldAlert } from 'lucide-react'

/**
 * AccessDeniedPage is displayed when a user fails the RBAC check for a route.
 */
export default function AccessDeniedPage() {
  const router = useRouter()
  const t = useTranslations('accessDenied')

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-white p-4 select-none">
      <div 
        className="w-full max-w-[480px] rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-[0_8px_30px_rgb(0,0,0,0.03)] font-sans"
      >
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[#0c1f38] mb-2">
          {t('title')}
        </h1>
        <p className="text-sm text-[#94a9c4] mb-8 font-medium">
          {t('description')}
        </p>
        <button
          onClick={() => router.push('/chat')}
          className="w-full h-12 bg-[#051b34] hover:bg-[#082544] text-white font-semibold rounded-lg transition-colors duration-200 cursor-pointer text-sm"
        >
          {t('backButton')}
        </button>
      </div>
    </div>
  )
}
