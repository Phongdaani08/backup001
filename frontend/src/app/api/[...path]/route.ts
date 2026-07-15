/**
 * GenBI BFF Generic Proxy Route — `/api/[...path]`
 *
 * This catch-all route handler acts as a secure reverse proxy between the browser
 * and the FastAPI/Rust Core Backend. It:
 *
 *  1. Validates the caller is authenticated (reads the encrypted session cookie)
 *  2. Extracts the Workspace ID from the request body/header (client-supplied, BFF-forwarded)
 *  3. Injects Authorization: Bearer <accessToken> and workspace context headers
 *  4. Forwards the request to the Core Backend at FASTAPI_CORE_URL
 *  5. Handles streaming (SSE) responses transparently
 *  6. Maps backend errors (401, 403) to appropriate client-facing responses
 *
 * URL Pattern: /api/<anything> → FASTAPI_CORE_URL/<anything>
 *
 * The browser NEVER calls the Core Backend directly — all traffic flows through here.
 */

import { NextRequest, NextResponse } from 'next/server'
import { backendApiClient } from '@/lib/apiServer'
import { BackendApiError, WorkspaceContext } from '@/types/api'
import { getSession, clearSessionCookie } from '@/lib/auth/session'

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const DEFAULT_WORKSPACE_ID =
  process.env.DEFAULT_WORKSPACE_ID ?? 'mock-workspace-sales-123'

// ---------------------------------------------------------------------------
// Context Builder
// ---------------------------------------------------------------------------

/**
 * Extract workspace context from the request.
 * Priority order for workspaceId:
 *   1. X-Workspace-Id header (client-set)
 *   2. workspaceId field in the JSON request body
 *   3. DEFAULT_WORKSPACE_ID env var (development stub)
 */
async function buildWorkspaceContext(
  req: NextRequest,
  session: Record<string, any>
): Promise<WorkspaceContext> {
  // Try to parse workspaceId from the request body (for POST/PUT)
  let bodyWorkspaceId: string | undefined
  const method = req.method.toUpperCase()
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    try {
      const clone = req.clone()
      const body = await clone.json()
      bodyWorkspaceId = body?.workspaceId
    } catch {
      // Not JSON or no body — ok to ignore
    }
  }

  const workspaceId =
    req.headers.get('x-workspace-id') ??
    bodyWorkspaceId ??
    DEFAULT_WORKSPACE_ID

  return {
    accessToken: session.accessToken as string,
    userEmail: session.user?.email ?? '',
    userRoles: Array.isArray(session.user?.roles) ? session.user.roles : [],
    workspaceId,
  }
}

// ---------------------------------------------------------------------------
// Error Response Helpers
// ---------------------------------------------------------------------------

function unauthorizedResponse(message = 'Session expired. Please log in again.') {
  return NextResponse.json({ error: message, code: 'UNAUTHORIZED' }, { status: 401 })
}

function forbiddenResponse(message = 'You do not have permission to access this resource.') {
  return NextResponse.json({ error: message, code: 'FORBIDDEN' }, { status: 403 })
}

function internalErrorResponse(message = 'An unexpected error occurred. Please try again.') {
  return NextResponse.json({ error: message, code: 'UNKNOWN' }, { status: 500 })
}

// ---------------------------------------------------------------------------
// Proxy Handler
// ---------------------------------------------------------------------------

async function proxyHandler(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<NextResponse | Response> {
  const method = req.method.toUpperCase()

  // 1. Authenticate — read encrypted session cookie
  const session = await getSession(req)
  if (!session || !session.accessToken) {
    return unauthorizedResponse()
  }

  // 2. Build workspace context (with client-supplied workspaceId)
  const ctx = await buildWorkspaceContext(req, session)

  // 3. Resolve the target backend path
  const resolvedParams = await params
  const pathParts = resolvedParams.path
  const backendPath = '/' + pathParts.join('/')

  // Intercept Dashboard Sharing endpoints for mock local DB storage
  if (
    pathParts[0] === 'v1' &&
    pathParts[1] === 'dashboards' &&
    pathParts[3] === 'shares'
  ) {
    const dashboardId = pathParts[2]
    const subRoute = pathParts[4] // e.g. undefined, 'invite', 'role', 'member', 'public'

    try {
      const shareStore = await import('@/features/dashboard/services/share-store')

      // GET /api/v1/dashboards/:id/shares
      if (method === 'GET' && !subRoute) {
        const record = shareStore.getShares(dashboardId)
        return NextResponse.json(record)
      }

      // POST /api/v1/dashboards/:id/shares/invite
      if (method === 'POST' && subRoute === 'invite') {
        const body = (await req.json().catch(() => ({}))) as { email?: string; role?: any }
        if (!body.email || !body.role) {
          return NextResponse.json({ error: 'Email and role are required' }, { status: 400 })
        }
        const member = shareStore.addInvite(dashboardId, body.email, body.role)
        return NextResponse.json({ success: true, member })
      }

      // PUT /api/v1/dashboards/:id/shares/role
      if (method === 'PUT' && subRoute === 'role') {
        const body = (await req.json().catch(() => ({}))) as { email?: string; role?: any }
        if (!body.email || !body.role) {
          return NextResponse.json({ error: 'Email and role are required' }, { status: 400 })
        }
        shareStore.updateRole(dashboardId, body.email, body.role)
        return NextResponse.json({ success: true })
      }

      // DELETE /api/v1/dashboards/:id/shares/member
      if (method === 'DELETE' && subRoute === 'member') {
        const email = req.nextUrl.searchParams.get('email')
        if (!email) {
          return NextResponse.json({ error: 'Email parameter is required' }, { status: 400 })
        }
        shareStore.removeMember(dashboardId, email)
        return NextResponse.json({ success: true })
      }

      // POST/DELETE /api/v1/dashboards/:id/shares/public
      if (subRoute === 'public') {
        if (method === 'POST') {
          const body = (await req.json().catch(() => ({}))) as { enabled?: boolean; expiresAt?: string | null }
          const state = shareStore.togglePublicLink(dashboardId, !!body.enabled, body.expiresAt)
          return NextResponse.json({ success: true, publicLink: state })
        }
        if (method === 'DELETE') {
          const state = shareStore.revokePublicLink(dashboardId)
          return NextResponse.json({ success: true, publicLink: state })
        }
      }

      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 })
    } catch (err: any) {
      console.error('[BFF Share Intercept] Error:', err.message)
      return NextResponse.json({ error: err.message || 'Share operation failed' }, { status: 500 })
    }
  }

  // Intercept AI Models endpoints for mock local DB storage
  if (
    pathParts[0] === 'v1' &&
    pathParts[1] === 'models'
  ) {
    try {
      const modelsStore = await import('@/features/ai-models/services/models-store')

      // GET /api/v1/models
      if (method === 'GET') {
        const records = modelsStore.getModels()
        return NextResponse.json(records)
      }

      // POST /api/v1/models
      if (method === 'POST') {
        const body = (await req.json().catch(() => [])) as any[]
        modelsStore.saveModels(body)
        return NextResponse.json({ success: true })
      }

      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 })
    } catch (err: any) {
      console.error('[BFF Models Intercept] Error:', err.message)
      return NextResponse.json({ error: err.message || 'Models operation failed' }, { status: 500 })
    }
  }

  // 4. Parse request body (if any)
  let requestBody: unknown | undefined
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    try {
      const clone = req.clone()
      requestBody = await clone.json()
    } catch {
      requestBody = undefined
    }
  }

  // 5. Check if client is requesting SSE stream
  const acceptsStream = req.headers.get('accept') === 'text/event-stream'

  try {
    // ----- Streaming SSE Response -----
    if (acceptsStream && method === 'POST') {
      const stream = await backendApiClient.postStream(backendPath, ctx, requestBody)

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no', // Disable Nginx buffering for SSE
        },
      })
    }

    // ----- Standard JSON Responses -----
    let responseData: unknown

    switch (method) {
      case 'GET':
        responseData = await backendApiClient.get(backendPath, ctx)
        break
      case 'POST':
        responseData = await backendApiClient.post(backendPath, ctx, requestBody)
        break
      case 'PUT':
        responseData = await backendApiClient.put(backendPath, ctx, requestBody)
        break
      case 'DELETE':
        responseData = await backendApiClient.delete(backendPath, ctx)
        break
      default:
        return NextResponse.json(
          { error: `HTTP method ${method} is not supported by the BFF proxy.` },
          { status: 405 }
        )
    }

    return NextResponse.json(responseData)
  } catch (error) {
    if (error instanceof BackendApiError) {
      // 401 from backend: session is invalid — clear session and force re-login
      if (error.statusCode === 401) {
        const response = unauthorizedResponse(error.message)
        clearSessionCookie(response as unknown as any)
        return response
      }

      // 403 from backend: valid user, insufficient permissions
      if (error.statusCode === 403) {
        return forbiddenResponse(error.message)
      }

      // Other backend errors: surface the code and message
      return NextResponse.json(
        { error: error.message, code: error.code, detail: error.detail },
        { status: error.statusCode }
      )
    }

    // Network or unexpected errors — log server-side, return generic response
    console.error('[BFF Proxy] Unexpected error proxying to backend:', error)
    return internalErrorResponse()
  }
}

// ---------------------------------------------------------------------------
// HTTP Method Exports (Next.js App Router convention)
// ---------------------------------------------------------------------------

export const GET = proxyHandler
export const POST = proxyHandler
export const PUT = proxyHandler
export const DELETE = proxyHandler
export const PATCH = proxyHandler

// Force dynamic rendering — never cache BFF proxy responses
export const dynamic = 'force-dynamic'
