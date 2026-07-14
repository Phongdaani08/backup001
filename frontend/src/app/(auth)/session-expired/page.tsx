'use client'

import React from 'react'
import { useRouter } from 'next/navigation'

/**
 * SessionExpiredPage is rendered when client-side idle timeout fires.
 * Matches the requested UI prototype exactly.
 */
export default function SessionExpiredPage() {
  const router = useRouter()

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-white p-4 select-none">
      <div 
        className="w-full max-w-[480px] rounded-2xl border border-slate-100 bg-white p-8 shadow-[0_8px_30px_rgb(0,0,0,0.03)] font-sans"
      >
        <h1 className="text-3xl font-bold tracking-tight text-[#0c1f38] mb-2">
          Your session has expired
        </h1>
        <p className="text-sm text-[#94a9c4] mb-8 font-medium">
          You&apos;ve been idle for too long
        </p>
        <button
          onClick={() => router.push('/login')}
          className="w-full h-12 bg-[#051b34] hover:bg-[#082544] text-white font-semibold rounded-lg transition-colors duration-200 cursor-pointer text-sm"
        >
          Go back
        </button>
      </div>
    </div>
  )
}
