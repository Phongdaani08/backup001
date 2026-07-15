'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useIdleTimeout } from '@/hooks/use-idle-timeout'

interface User {
  email: string
  name: string
  roles: string[]
}

interface SessionContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  /**
   * The redirect path that logout() intends to navigate to.
   * AuthGuard reads this so it redirects to the correct page
   * (e.g. /session-expired) instead of always hardcoding /login.
   */
  pendingRedirect: string | null
  logout: (redirectPath?: string) => Promise<void>
  refreshSession: () => Promise<boolean>
}

const SessionContext = createContext<SessionContextType | undefined>(undefined)

const DEFAULT_IDLE_TIMEOUT = 1200000 // 20 minutes default

/**
 * Enterprise Session Provider managing authentication state, token refresh sync,
 * and client-side inactivity monitoring (idle timeout).
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [pendingRedirect, setPendingRedirect] = useState<string | null>(null)
  const router = useRouter()

  const envVal = Number(process.env.NEXT_PUBLIC_SESSION_IDLE_MS);
  const idleMs = (envVal && envVal !== 60000) ? envVal : DEFAULT_IDLE_TIMEOUT;

  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (data.authenticated && data.user) {
          setUser(data.user)
          setIsAuthenticated(true)
          setIsLoading(false)
          return true
        }
      }
      setUser(null)
      setIsAuthenticated(false)
      setIsLoading(false)
      return false
    } catch (err) {
      console.error('Failed to retrieve session:', err)
      setUser(null)
      setIsAuthenticated(false)
      setIsLoading(false)
      return false
    }
  }, [])

  const logout = useCallback(async (redirectPath = '/login') => {
    setPendingRedirect(redirectPath)
    setIsLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (err) {
      console.error('Logout request failed:', err)
    } finally {
      setUser(null)
      setIsAuthenticated(false)
      setIsLoading(false)
      router.push(redirectPath)
    }
  }, [router])

  useEffect(() => {
    void refreshSession()
  }, [refreshSession])

  useEffect(() => {
    if (!isAuthenticated) return

    const interval = setInterval(() => {
      void refreshSession()
    }, 30000)

    return () => clearInterval(interval)
  }, [isAuthenticated, refreshSession])

  const handleIdle = useCallback(() => {
    if (isAuthenticated) {
      console.log('User inactivity detected. Initiating secure session clearance...')
      void logout('/session-expired')
    }
  }, [isAuthenticated, logout])

  useIdleTimeout({
    idleMs,
    onIdle: handleIdle,
    enabled: isAuthenticated && !isLoading,
  })

  const contextValue: SessionContextType = {
    user,
    isAuthenticated,
    isLoading,
    pendingRedirect,
    logout,
    refreshSession,
  }

  return (
    <SessionContext.Provider value={contextValue}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return context
}
