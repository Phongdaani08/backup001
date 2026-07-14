/**
 * Shared type contracts for the GenBI BFF ↔ Core Backend (FastAPI/Rust) communication layer.
 * All types here are framework-agnostic and serve as the single source of truth
 * for the request/response shape flowing through the BFF proxy.
 */

// ---------------------------------------------------------------------------
// Core Backend Error Types
// ---------------------------------------------------------------------------

export type BackendErrorCode =
  | 'UNAUTHORIZED'        // 401: Token invalid or expired
  | 'FORBIDDEN'           // 403: Valid token but insufficient RBAC permissions
  | 'NOT_FOUND'           // 404: Resource does not exist
  | 'VALIDATION_ERROR'    // 422: Request body failed backend validation
  | 'UPSTREAM_ERROR'      // 502/503: Downstream (LLM, DB) failure
  | 'TIMEOUT'             // 504: Backend processing exceeded time limit
  | 'UNKNOWN'             // Catch-all for unexpected errors

export interface BackendErrorBody {
  code: BackendErrorCode
  message: string
  detail?: unknown
}

export class BackendApiError extends Error {
  public readonly code: BackendErrorCode
  public readonly statusCode: number
  public readonly detail?: unknown

  constructor(code: BackendErrorCode, message: string, statusCode: number, detail?: unknown) {
    super(message)
    this.name = 'BackendApiError'
    this.code = code
    this.statusCode = statusCode
    this.detail = detail
  }
}

// ---------------------------------------------------------------------------
// Workspace Context
// ---------------------------------------------------------------------------

/**
 * Describes the multi-tenant workspace context that must accompany every request
 * to the Core Backend. Enforces Permission boundary at the API layer.
 *
 * During the stub phase (before the workspace DB is built), workspaceId is
 * supplied by the client as a field in the request body and forwarded as a header.
 */
export interface WorkspaceContext {
  workspaceId: string   // Forwarded as: X-Workspace-Id
  userEmail: string     // Forwarded as: X-User-Email
  userRoles: string[]   // Forwarded as: X-User-Roles (comma-separated)
  accessToken: string   // Forwarded as: Authorization: Bearer <token>
}

// ---------------------------------------------------------------------------
// Authenticated Request Options (Server-Side BFF Client)
// ---------------------------------------------------------------------------

export interface AuthenticatedRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: unknown
  /** Additional headers to merge into the authenticated request */
  extraHeaders?: Record<string, string>
  /** Timeout in milliseconds (defaults to 30000 for standard, 120000 for streaming) */
  timeoutMs?: number
  /** If true, the response body is returned as a ReadableStream for SSE passthrough */
  stream?: boolean
  /** AbortSignal for request cancellation */
  signal?: AbortSignal
}

// ---------------------------------------------------------------------------
// Client-Side API Wrapper Types
// ---------------------------------------------------------------------------

export type ApiResponse<T> = {
  data: T
  status: number
}

export interface ClientApiCallOptions {
  /** Workspace ID to include in request. Falls back to DEFAULT_WORKSPACE_ID env var. */
  workspaceId?: string
  /** Additional body fields to merge */
  body?: Record<string, unknown>
  /** AbortSignal for cancellation (SSE streams) */
  signal?: AbortSignal
}

export interface StreamChunkCallbacks {
  onChunk: (chunk: string) => void
  onDone?: () => void
  onError?: (error: Error) => void
}
