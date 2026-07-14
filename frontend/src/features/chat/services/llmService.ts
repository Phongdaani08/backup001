/**
 * GenBI LLM Service
 *
 * Wraps chat completions for the LLM backend (llama.cpp / FastAPI).
 * All requests are routed through the Next.js BFF proxy (`/api/v1/completions/*`)
 * which injects the Authorization: Bearer token and workspace context headers
 * before forwarding to the Core Backend.
 *
 * The browser NEVER calls the LLM backend directly — all traffic flows:
 *   Browser → /api/v1/completions/* (BFF) → FASTAPI_CORE_URL/v1/completions/*
 *
 * Refactored from direct-fetch to `apiService` to enforce authentication
 * on every LLM call per requirements: "Permission must be enforced in UI, API,
 * Retrieval AND Query Execution layers."
 */

import { apiService } from '@/lib/apiClient'
import { ClientApiCallOptions, StreamChunkCallbacks } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ChatRequestOptions {
  model?: string
  stream?: boolean
  temperature?: number
  maxTokens?: number
  workspaceId?: string
  onChunk?: (chunk: string) => void
  onDone?: () => void
  onError?: (error: Error) => void
  signal?: AbortSignal
}

// ---------------------------------------------------------------------------
// BFF Endpoint Constants
// ---------------------------------------------------------------------------

// These paths are relative to /api (the BFF prefix).
// The BFF proxy strips /api and forwards to FASTAPI_CORE_URL.
const CHAT_COMPLETIONS_PATH = '/v1/completions/chat'

// ---------------------------------------------------------------------------
// Streaming Chat
// ---------------------------------------------------------------------------

/**
 * Send a chat message to the LLM backend and stream the response via SSE.
 * Returns an AbortController — call .abort() to cancel the stream.
 *
 * @param messages - Conversation history to send
 * @param options - Model params, callbacks, workspace context
 * @returns AbortController for stream cancellation
 */
export function chatStream(
  messages: ChatMessage[],
  options: ChatRequestOptions = {}
): AbortController {
  const {
    model = 'default',
    temperature = 0.7,
    maxTokens = 2048,
    workspaceId,
    onChunk,
    onDone,
    onError,
  } = options

  const callbacks: StreamChunkCallbacks = {
    onChunk: onChunk ?? (() => {}),
    onDone,
    onError,
  }

  const callOptions: ClientApiCallOptions = {
    workspaceId,
  }

  return apiService.postStream(
    CHAT_COMPLETIONS_PATH,
    {
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
      temperature,
      max_tokens: maxTokens,
    },
    callbacks,
    callOptions
  )
}

// ---------------------------------------------------------------------------
// Non-Streaming Chat
// ---------------------------------------------------------------------------

/**
 * Send a chat message to the LLM backend and return the full response string.
 * Use only when streaming is explicitly not required.
 *
 * @param messages - Conversation history to send
 * @param options - Model params and workspace context
 * @returns The LLM's full response content
 */
export async function chat(
  messages: ChatMessage[],
  options: {
    model?: string
    temperature?: number
    maxTokens?: number
    workspaceId?: string
  } = {}
): Promise<string> {
  const {
    model = 'default',
    temperature = 0.7,
    maxTokens = 2048,
    workspaceId,
  } = options

  const data = await apiService.post<{
    choices?: Array<{ message?: { content?: string } }>
  }>(
    CHAT_COMPLETIONS_PATH,
    {
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: false,
      temperature,
      max_tokens: maxTokens,
    },
    { workspaceId }
  )

  return data?.choices?.[0]?.message?.content ?? ''
}
