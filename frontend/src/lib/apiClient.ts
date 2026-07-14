/**
 * GenBI Client-Side API Service
 *
 * The browser-side counterpart to the server-side `api-client.ts`.
 * This module wraps all outbound calls from the browser to the Next.js BFF layer,
 * following the DB-GPT pattern of a centralized API service that:
 *
 *   - Always calls /api/<path> (Next.js BFF proxy), never the backend directly
 *   - Intercepts 401 responses → triggers session logout + redirect to /login
 *   - Intercepts 403 responses → redirects to /access-denied
 *   - Provides typed get<T>(), post<T>(), postStream() methods
 *   - Handles SSE streaming cancellation via AbortController
 *   - Accepts client-supplied workspaceId for multi-tenant context
 *
 * Usage example:
 *   import { apiService } from '@/services/api'
 *   const data = await apiService.get<ChatsResponse>('/v1/chats', { workspaceId: ws.id })
 */

import { ClientApiCallOptions, StreamChunkCallbacks } from '@/types/api'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_WORKSPACE_ID =
  process.env.NEXT_PUBLIC_DEFAULT_WORKSPACE_ID ?? 'mock-workspace-sales-123'

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

/**
 * Global session logout handler.
 * On 401, the BFF has already cleared the session cookie server-side.
 * We just need to redirect the browser.
 */
async function handleUnauthorized(): Promise<void> {
  if (typeof window !== 'undefined') {
    // Small delay to allow any in-flight UI state updates to settle
    await new Promise((resolve) => setTimeout(resolve, 100))
    window.location.href = '/login?reason=session_expired'
  }
}

/**
 * Handle 403 Forbidden — user is authenticated but lacks permission.
 */
function handleForbidden(): void {
  if (typeof window !== 'undefined') {
    window.location.href = '/access-denied'
  }
}

/**
 * Build the standard headers for BFF calls.
 * workspaceId is passed as a header so the BFF proxy can pick it up.
 */
function buildClientHeaders(workspaceId: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Workspace-Id': workspaceId,
  }
}

/**
 * Central response error handler.
 * Returns true if the response was an auth error and has been handled.
 */
async function handleErrorResponse(response: Response): Promise<boolean> {
  if (response.status === 401) {
    await handleUnauthorized()
    return true
  }

  if (response.status === 403) {
    handleForbidden()
    return true
  }

  return false
}

// ---------------------------------------------------------------------------
// GenBI Client API Service
// ---------------------------------------------------------------------------

class GenBIApiService {
  /**
   * Perform a GET request through the BFF proxy.
   * @param path - API path relative to /api (e.g. '/v1/chats')
   * @param options - Optional workspace and request config
   */
  async get<T = unknown>(path: string, options: ClientApiCallOptions = {}): Promise<T> {
    const { workspaceId = DEFAULT_WORKSPACE_ID, signal } = options

    const response = await fetch(`/api${path}`, {
      method: 'GET',
      headers: buildClientHeaders(workspaceId),
      signal,
      cache: 'no-store',
    })

    const wasHandled = await handleErrorResponse(response)
    if (wasHandled) {
      // Return empty pending promise (navigation will take over)
      return new Promise<T>(() => {})
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      throw new Error(body?.error ?? `API error ${response.status}`)
    }

    return response.json() as Promise<T>
  }

  /**
   * Perform a POST request through the BFF proxy.
   * @param path - API path relative to /api
   * @param body - Request body (will be JSON-serialized)
   * @param options - Optional workspace and request config
   */
  async post<T = unknown>(
    path: string,
    body?: Record<string, unknown>,
    options: ClientApiCallOptions = {}
  ): Promise<T> {
    const { workspaceId = DEFAULT_WORKSPACE_ID, signal } = options

    // Inject workspaceId into the body so the BFF can extract it
    const enrichedBody = {
      ...body,
      workspaceId,
    }

    const response = await fetch(`/api${path}`, {
      method: 'POST',
      headers: buildClientHeaders(workspaceId),
      body: JSON.stringify(enrichedBody),
      signal,
      cache: 'no-store',
    })

    const wasHandled = await handleErrorResponse(response)
    if (wasHandled) {
      return new Promise<T>(() => {})
    }

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(errorBody?.error ?? `API error ${response.status}`)
    }

    return response.json() as Promise<T>
  }

  /**
   * Perform a PUT request through the BFF proxy.
   */
  async put<T = unknown>(
    path: string,
    body?: Record<string, unknown>,
    options: ClientApiCallOptions = {}
  ): Promise<T> {
    const { workspaceId = DEFAULT_WORKSPACE_ID, signal } = options

    const enrichedBody = { ...body, workspaceId }

    const response = await fetch(`/api${path}`, {
      method: 'PUT',
      headers: buildClientHeaders(workspaceId),
      body: JSON.stringify(enrichedBody),
      signal,
      cache: 'no-store',
    })

    const wasHandled = await handleErrorResponse(response)
    if (wasHandled) {
      return new Promise<T>(() => {})
    }

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(errorBody?.error ?? `API error ${response.status}`)
    }

    return response.json() as Promise<T>
  }

  /**
   * Perform a DELETE request through the BFF proxy.
   */
  async delete<T = unknown>(path: string, options: ClientApiCallOptions = {}): Promise<T> {
    const { workspaceId = DEFAULT_WORKSPACE_ID, signal } = options

    const response = await fetch(`/api${path}`, {
      method: 'DELETE',
      headers: buildClientHeaders(workspaceId),
      signal,
      cache: 'no-store',
    })

    const wasHandled = await handleErrorResponse(response)
    if (wasHandled) {
      return new Promise<T>(() => {})
    }

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(errorBody?.error ?? `API error ${response.status}`)
    }

    return response.json() as Promise<T>
  }

  /**
   * POST request with SSE streaming response.
   * Used for LLM chat completions streaming from the BFF through to the browser.
   *
   * Sends { Accept: 'text/event-stream' } to signal the BFF proxy to activate SSE passthrough.
   *
   * @param path - API path relative to /api
   * @param body - Request body
   * @param callbacks - onChunk, onDone, onError handlers
   * @param options - Workspace and cancellation config
   * @returns AbortController — call .abort() to cancel the stream
   */
  postStream(
    path: string,
    body: Record<string, unknown>,
    callbacks: StreamChunkCallbacks,
    options: ClientApiCallOptions = {}
  ): AbortController {
    const { workspaceId = DEFAULT_WORKSPACE_ID } = options
    const controller = new AbortController()

    const enrichedBody = { ...body, workspaceId }

    // Run the stream in a separate async IIFE — returns AbortController immediately
    ;(async () => {
      try {
        const response = await fetch(`/api${path}`, {
          method: 'POST',
          headers: {
            ...buildClientHeaders(workspaceId),
            'Accept': 'text/event-stream',
          },
          body: JSON.stringify(enrichedBody),
          signal: controller.signal,
          cache: 'no-store',
        })

        // Handle auth errors even on stream initiation
        if (response.status === 401) {
          await handleUnauthorized()
          return
        }
        if (response.status === 403) {
          handleForbidden()
          return
        }

        if (!response.ok) {
          const errorBody = await response.json().catch(() => ({}))
          callbacks.onError?.(new Error(errorBody?.error ?? `Stream error ${response.status}`))
          return
        }

        if (!response.body) {
          callbacks.onError?.(new Error('SSE response has no body'))
          return
        }

        // Parse the SSE stream
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || trimmed === 'data: [DONE]') {
              if (trimmed === 'data: [DONE]') {
                callbacks.onDone?.()
              }
              continue
            }

            if (!trimmed.startsWith('data: ')) continue

            try {
              const json = JSON.parse(trimmed.slice(6))
              // OpenAI-compatible SSE format
              const content =
                json.choices?.[0]?.delta?.content ??
                json.choices?.[0]?.message?.content ??
                ''
              if (content) {
                callbacks.onChunk(content)
              }
            } catch {
              // Skip malformed SSE data lines
            }
          }
        }

        callbacks.onDone?.()
      } catch (error) {
        // AbortError is expected on cancellation — not a real error
        if (error instanceof DOMException && error.name === 'AbortError') {
          callbacks.onDone?.()
          return
        }
        callbacks.onError?.(
          error instanceof Error ? error : new Error(String(error))
        )
      }
    })()

    return controller
  }
}

// ---------------------------------------------------------------------------
// Singleton Export
// ---------------------------------------------------------------------------

/**
 * The singleton GenBI client-side API service.
 *
 * @example
 * import { apiService } from '@/services/api'
 *
 * // Standard JSON call
 * const chats = await apiService.get<ChatHistory[]>('/v1/chats', {
 *   workspaceId: 'mock-workspace-sales-123'
 * })
 *
 * // SSE streaming call
 * const ctrl = apiService.postStream(
 *   '/v1/chat/completions',
 *   { messages, model: 'llama3' },
 *   { onChunk: (c) => setResponse(r => r + c), onDone: () => setLoading(false) },
 *   { workspaceId: 'mock-workspace-sales-123' }
 * )
 * // To cancel: ctrl.abort()
 */
export const apiService = new GenBIApiService()
