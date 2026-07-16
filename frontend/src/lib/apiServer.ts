/**
 * GenBI BFF API Client (Server-Side Only)
 *
 * Enterprise-grade authenticated HTTP client used exclusively inside Next.js
 * Route Handlers (BFF layer). Handles:
 *   - Bearer token injection from decrypted session
 *   - Workspace context headers (multi-tenant enforcement)
 *   - Typed error classification (Unauthorized, Forbidden, UpstreamError)
 *   - SSE streaming passthrough via ReadableStream
 *
 * The browser NEVER calls the FastAPI/Rust backend directly.
 * All traffic flows: Browser → Next.js BFF Route Handler → Core Backend
 *
 * Pattern derived from DB-GPT's `web/client/api/index.ts` Axios interceptor approach,
 * adapted for server-side native fetch with Node.js compatibility.
 */

import {
  AuthenticatedRequestOptions,
  BackendApiError,
  WorkspaceContext,
} from '@/types/api'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

// Route all BFF → backend traffic to the Rust API.
// RUST_BACKEND_URL is a server-side-only env var (no NEXT_PUBLIC_ prefix)
// so it is never exposed to the browser.
const CORE_API_BASE_URL =
  process.env.RUST_BACKEND_URL ??
  process.env.FASTAPI_CORE_URL ??
  'http://localhost:9080'

const DEFAULT_TIMEOUT_MS = 30_000
const STREAM_TIMEOUT_MS = 120_000

// Headers that identify requests as coming from the GenBI BFF
const BFF_SOURCE_HEADER = 'x-genbi-bff'
const BFF_SOURCE_VALUE = '1'

// ---------------------------------------------------------------------------
// Internal Utilities
// ---------------------------------------------------------------------------

/**
 * Build the complete header map for an authenticated outbound request.
 * This is the single authoritative place where auth + workspace context is applied.
 * 
 * Decouples authorization: passes the client's original JWT/Session Authorization token directly.
 * The Rust Backend will independently query the database/session store to verify token signatures and permissions.
 */
function buildAuthHeaders(
  ctx: WorkspaceContext,
  extra: Record<string, string> = {}
): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${ctx.accessToken}`,
    'X-Workspace-Id': ctx.workspaceId,
    'X-User-Email': ctx.userEmail,
    'X-User-Roles': ctx.userRoles.join(','),
    [BFF_SOURCE_HEADER]: BFF_SOURCE_VALUE,
    ...extra,
  }
}

/**
 * Parse a non-2xx response from the Core Backend into a typed BackendApiError.
 */
async function parseBackendError(response: Response): Promise<BackendApiError> {
  let body: { code?: string; message?: string; detail?: unknown } = {}

  try {
    const text = await response.text()
    if (text) body = JSON.parse(text)
  } catch {
    // Response body is not JSON — keep empty object
  }

  const message = body.message ?? `Backend returned HTTP ${response.status}`

  switch (response.status) {
    case 401:
      return new BackendApiError('UNAUTHORIZED', message, 401, body.detail)
    case 403:
      return new BackendApiError('FORBIDDEN', message, 403, body.detail)
    case 404:
      return new BackendApiError('NOT_FOUND', message, 404, body.detail)
    case 422:
      return new BackendApiError('VALIDATION_ERROR', message, 422, body.detail)
    case 502:
    case 503:
      return new BackendApiError('UPSTREAM_ERROR', message, response.status, body.detail)
    case 504:
      return new BackendApiError('TIMEOUT', message, 504, body.detail)
    default:
      return new BackendApiError('UNKNOWN', message, response.status, body.detail)
  }
}

// ---------------------------------------------------------------------------
// Core Backend API Client (Server-Side Singleton)
// ---------------------------------------------------------------------------

export class BackendApiClient {
  private readonly baseUrl: string

  constructor(baseUrl: string = CORE_API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, '') // strip trailing slash
  }

  /**
   * Execute an authenticated request against the Core Backend.
   * Returns the raw Response object for maximum flexibility (JSON or Stream).
   *
   * @throws BackendApiError for non-2xx responses
   * @throws Error for network/connection failures
   */
  private async execute(
    path: string,
    ctx: WorkspaceContext,
    options: AuthenticatedRequestOptions = {}
  ): Promise<Response> {
    const {
      method = 'GET',
      body,
      extraHeaders = {},
      timeoutMs = options.stream ? STREAM_TIMEOUT_MS : DEFAULT_TIMEOUT_MS,
      signal,
    } = options

    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`
    const headers = buildAuthHeaders(ctx, extraHeaders)

    // Merge caller-provided AbortSignal with our timeout signal
    const timeoutController = new AbortController()
    const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs)

    const combinedSignal =
      signal
        ? anySignal([signal, timeoutController.signal])
        : timeoutController.signal

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: combinedSignal,
        // Disable Next.js fetch caching for all BFF-to-backend calls
        cache: 'no-store',
      })

      if (!response.ok) {
        const apiError = await parseBackendError(response)
        throw apiError
      }

      return response
    } finally {
      clearTimeout(timeoutId)
    }
  }

  // ---------------------------------------------------------------------------
  // Public API Methods
  // ---------------------------------------------------------------------------

  /**
   * GET request — returns parsed JSON
   */
  async get<T = unknown>(
    path: string,
    ctx: WorkspaceContext,
    options?: Omit<AuthenticatedRequestOptions, 'method' | 'body'>
  ): Promise<T> {
    const response = await this.execute(path, ctx, { ...options, method: 'GET' })
    return response.json() as Promise<T>
  }

  /**
   * POST request — returns parsed JSON
   */
  async post<T = unknown>(
    path: string,
    ctx: WorkspaceContext,
    body?: unknown,
    options?: Omit<AuthenticatedRequestOptions, 'method' | 'body'>
  ): Promise<T> {
    const response = await this.execute(path, ctx, { ...options, method: 'POST', body })
    return response.json() as Promise<T>
  }

  /**
   * PUT request — returns parsed JSON
   */
  async put<T = unknown>(
    path: string,
    ctx: WorkspaceContext,
    body?: unknown,
    options?: Omit<AuthenticatedRequestOptions, 'method' | 'body'>
  ): Promise<T> {
    const response = await this.execute(path, ctx, { ...options, method: 'PUT', body })
    return response.json() as Promise<T>
  }

  /**
   * DELETE request — returns parsed JSON
   */
  async delete<T = unknown>(
    path: string,
    ctx: WorkspaceContext,
    options?: Omit<AuthenticatedRequestOptions, 'method' | 'body'>
  ): Promise<T> {
    const response = await this.execute(path, ctx, { ...options, method: 'DELETE' })
    return response.json() as Promise<T>
  }

  /**
   * POST request for SSE streaming — returns the raw ReadableStream<Uint8Array>
   * for piping directly through the BFF Route Handler to the browser.
   *
   * Callers are responsible for creating the Response with appropriate headers:
   *   new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } })
   */
  async postStream(
    path: string,
    ctx: WorkspaceContext,
    body?: unknown,
    options?: Omit<AuthenticatedRequestOptions, 'method' | 'body' | 'stream'>
  ): Promise<ReadableStream<Uint8Array>> {
    const response = await this.execute(path, ctx, {
      ...options,
      method: 'POST',
      body,
      stream: true,
    })

    if (!response.body) {
      throw new Error(`Stream response from ${path} has no body`)
    }

    return response.body
  }
}

// ---------------------------------------------------------------------------
// Singleton Instance
// ---------------------------------------------------------------------------

/**
 * The singleton BFF API client instance.
 * Import this in Next.js Route Handlers to make authenticated backend calls.
 *
 * @example
 * import { backendApiClient } from '@/lib/api/api-client'
 * import { getSession } from '@/lib/auth/session'
 *
 * export async function POST(req: Request) {
 *   const session = getSession(req)
 *   if (!session) return new Response('Unauthorized', { status: 401 })
 *
 *   const ctx: WorkspaceContext = {
 *     accessToken: session.accessToken,
 *     userEmail: session.user.email,
 *     userRoles: session.user.roles,
 *     workspaceId: req.headers.get('X-Workspace-Id') ?? 'mock-workspace-sales-123',
 *   }
 *
 *   const data = await backendApiClient.get('/api/v1/chats', ctx)
 *   return Response.json(data)
 * }
 */
export const backendApiClient = new BackendApiClient()

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Combine multiple AbortSignals so that aborting any one aborts all.
 * Polyfill for environments where AbortSignal.any() is unavailable.
 */
function anySignal(signals: AbortSignal[]): AbortSignal {
  // Modern environments (Node 20+, Chrome 116+)
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any(signals)
  }

  // Polyfill for older environments
  const controller = new AbortController()
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason)
      return controller.signal
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true })
  }
  return controller.signal
}
