/**
 * NextAuth API Route Handler
 * 
 * This file maps all HTTP requests to NextAuth.js authentication endpoints.
 * Route pattern: /api/auth/[...nextauth]/*
 * 
 * Follows Separation of Concerns (Rule #1) - API routing logic isolated
 * Follows Separation of Logic (Rule #2) - delegates to auth.ts for business logic
 */

import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth/auth'

/**
 * NextAuth handler for all authentication routes.
 * Handles:
 * - /api/auth/signin
 * - /api/auth/signout
 * - /api/auth/callback/credentials
 * - /api/auth/callback/google
 * - /api/auth/session
 * - /api/auth/csrf
 * - /api/auth/providers
 */
const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }
