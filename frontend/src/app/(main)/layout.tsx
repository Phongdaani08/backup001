'use client'

import React, { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { SessionProvider, useSession } from '@/features/auth/components/SessionProvider'
import { Spin } from 'antd'

const ADMIN_ONLY_ROUTES = [
  '/knowledge-base',
  '/users',
  '/roles',
  '/ai-models',
  '/audit-logs',
  '/usage-analytics',
  '/data-sources'
]

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user, pendingRedirect } = useSession()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(pendingRedirect ?? '/login')
    }
  }, [isLoading, isAuthenticated, router, pendingRedirect])

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const hasAdmin = user.roles.includes('admin')
      const isTryingToAccessAdminRoute = ADMIN_ONLY_ROUTES.some(route => pathname.startsWith(route))
      
      if (isTryingToAccessAdminRoute && !hasAdmin) {
        router.push('/access-denied')
      }
    }
  }, [isLoading, isAuthenticated, user, pathname, router])

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f5f7fa]">
        <div className="flex flex-col items-center gap-4">
          <Spin size="large" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse">
            Verifying secure session...
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  const hasAdmin = user?.roles?.includes('admin')
  const isTryingToAccessAdminRoute = ADMIN_ONLY_ROUTES.some(route => pathname.startsWith(route))
  
  if (isTryingToAccessAdminRoute && !hasAdmin) {
    return null
  }

  return <>{children}</>
}

import { ErrorBoundary } from '@/components/ErrorBoundary'

export default function MainLayoutRouteGroup({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <SessionProvider>
        <AuthGuard>{children}</AuthGuard>
      </SessionProvider>
    </ErrorBoundary>
  )
}
