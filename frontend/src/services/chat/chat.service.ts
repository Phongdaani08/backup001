import type {
  ChatRequest,
  ChatStreamCallbacks,
  ChatStreamEvent,
} from '@/features/chat/types/chat.types';
import {
  parseSseChunk,
  SseParseError,
  toChatStreamEvent,
} from '@/features/chat/services/sse.client';

const DEFAULT_CHAT_API_BASE_URL =
  process.env.NEXT_PUBLIC_CHAT_API_BASE_URL ?? 'http://localhost:8000/api';

export interface ChatStreamClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxReconnectAttempts?: number;
  reconnectDelayMs?: number;
}

export class ChatApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = 'ChatApiError';
  }
}

export class ChatStreamTimeoutError extends Error {
  constructor() {
    super('The AI response timed out. Please try again.');
    this.name = 'ChatStreamTimeoutError';
  }
}

export class ChatStreamCancelledError extends Error {
  constructor() {
    super('The request was cancelled.');
    this.name = 'ChatStreamCancelledError';
  }
}

function isTerminalEvent(event: ChatStreamEvent): boolean {
  return event.type === 'completed' || event.type === 'failed';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

function createTimeoutSignal(timeoutMs: number): {
  signal: AbortSignal;
  clear: () => void;
} {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort('timeout'), timeoutMs);

  return {
    signal: controller.signal,
    clear: () => globalThis.clearTimeout(timeoutId),
  };
}

function mergeAbortSignals(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();

  const abort = (signal: AbortSignal) => {
    if (!controller.signal.aborted) {
      controller.abort(signal.reason);
    }
  };

  for (const signal of signals) {
    if (signal.aborted) {
      abort(signal);
    } else {
      signal.addEventListener('abort', () => abort(signal), { once: true });
    }
  }

  return controller.signal;
}

async function rejectWhenAborted(signal: AbortSignal): Promise<never> {
  if (signal.aborted) {
    throw new DOMException('Request aborted', 'AbortError');
  }

  return new Promise((_, reject) => {
    signal.addEventListener(
      'abort',
      () => reject(new DOMException('Request aborted', 'AbortError')),
      { once: true },
    );
  });
}

export class ChatStreamClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxReconnectAttempts: number;
  private readonly reconnectDelayMs: number;

  constructor(options: ChatStreamClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? DEFAULT_CHAT_API_BASE_URL;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.maxReconnectAttempts = options.maxReconnectAttempts ?? 2;
    this.reconnectDelayMs = options.reconnectDelayMs ?? 500;
  }

  async streamPrompt(
    request: ChatRequest,
    callbacks: ChatStreamCallbacks,
  ): Promise<void> {
    let attempt = 0;
    let receivedTerminalEvent = false;
    let sessionId = request.sessionId;

    while (attempt <= this.maxReconnectAttempts && !receivedTerminalEvent) {
      if (attempt > 0) {
        callbacks.onReconnect?.(attempt);
        await sleep(this.reconnectDelayMs);
      }

      const timeout = createTimeoutSignal(this.timeoutMs);
      const signal = mergeAbortSignals(
        request.signal ? [request.signal, timeout.signal] : [timeout.signal],
      );

      try {
        const terminalEvent = await this.openStream(
          { ...request, sessionId },
          callbacks,
          signal,
          (event) => {
            if (event.type === 'connection.created') {
              sessionId = event.payload.session_id;
            }
          },
        );
        receivedTerminalEvent = terminalEvent;
      } catch (error) {
        if (signal.aborted) {
          if (timeout.signal.aborted) throw new ChatStreamTimeoutError();
          throw new ChatStreamCancelledError();
        }

        if (attempt >= this.maxReconnectAttempts) throw error;
      } finally {
        timeout.clear();
      }

      if (!receivedTerminalEvent) {
        attempt += 1;
      }
    }

    if (!receivedTerminalEvent) {
      throw new ChatApiError('The AI stream disconnected before completion.');
    }
  }

  private async openStream(
    request: ChatRequest,
    callbacks: ChatStreamCallbacks,
    signal: AbortSignal,
    onEvent: (event: ChatStreamEvent) => void,
  ): Promise<boolean> {
    const response = await Promise.race([
      this.fetchImpl(`${this.baseUrl}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...(request.authToken ? { Authorization: `Bearer ${request.authToken}` } : {}),
        },
        body: JSON.stringify({
          prompt: request.prompt,
          session_id: request.sessionId,
          workspace_context: request.workspaceContext ?? {},
        }),
        signal,
      }),
      rejectWhenAborted(signal),
    ]);

    if (!response.ok) {
      throw new ChatApiError(await response.text(), response.status);
    }

    if (!response.body) {
      throw new ChatApiError('The server returned an empty stream.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let receivedTerminalEvent = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const parsed = parseSseChunk(decoder.decode(value, { stream: true }), buffer);
      buffer = parsed.buffer;

      for (const parsedEvent of parsed.events) {
        try {
          const event = toChatStreamEvent(parsedEvent);
          callbacks.onEvent(event);
          onEvent(event);

          if (isTerminalEvent(event)) {
            receivedTerminalEvent = true;
            await reader.cancel();
            return true;
          }
        } catch (error) {
          callbacks.onMalformedEvent?.(
            parsedEvent.data,
            error instanceof Error ? error : new SseParseError('Malformed event', parsedEvent.data),
          );
        }
      }
    }

    return receivedTerminalEvent;
  }
}

export const chatStreamClient = new ChatStreamClient();
