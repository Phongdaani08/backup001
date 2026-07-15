import type { AgentStep, Conversation, ConversationSummary, ToolProgress } from "./types";

// The browser talks to the Rust backend directly rather than through Next's
// `/backend` rewrite. That rewrite is convenient for normal request/response
// calls, but proxying a long-lived SSE stream through Next's dev/prod server
// adds a hop that can buffer or chunk oddly depending on version/runtime —
// not worth the risk for something that's supposed to render token-by-token.
// Set NEXT_PUBLIC_BACKEND_URL in frontend/.env; it's inlined at build time
// and safe to expose since it's just the API's public address.
const BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:9080";

/**
 * Thrown for any non-2xx response. Carries the HTTP status so callers can
 * special-case things like 401 (redirect to login) vs. everything else
 * (show an error) without string-matching the message.
 */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.error === "string") return body.error;
  } catch {
    // response wasn't JSON (or had no body) — fall back to the generic message
  }
  return fallback;
}

/**
 * `user_id` is no longer sent from the client — the backend now derives
 * the owner from the session cookie (see `CurrentUser` on the Rust side),
 * so every conversation is scoped to whoever is actually logged in rather
 * than whatever id the client claims.
 */
export async function createConversation(
  activeDatabaseIds: string[],
  title?: string
): Promise<string> {
  const res = await fetch(`${BASE}/api/conversations`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ active_database_ids: activeDatabaseIds, title }),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res, `failed to create conversation: ${res.status}`));
  }
  const data = await res.json();
  return data.id as string;
}

/**
 * Lists the current user's conversations, most recently updated first.
 * Backed by the new `GET /api/conversations` route.
 */
export async function listConversations(): Promise<ConversationSummary[]> {
  const res = await fetch(`${BASE}/api/conversations`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res, `failed to list conversations: ${res.status}`));
  }
  return res.json();
}

export async function getConversation(id: string): Promise<Conversation> {
  const res = await fetch(`${BASE}/api/conversations/${id}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res, `failed to load conversation: ${res.status}`));
  }
  return res.json();
}

export async function registerDatabase(
  name: string,
  kind: "postgres" | "mysql" | "sqlite",
  connectionString: string
): Promise<string> {
  const res = await fetch(`${BASE}/api/databases`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, kind, connection_string: connectionString }),
  });
  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res, `failed to register database: ${res.status}`));
  }
  const data = await res.json();
  return data.id as string;
}

/**
 * Sends a message and consumes the multiplexed SSE stream: `step` events
 * (a completed reasoning step — tool call/result/thought) and `token`
 * events (one chunk of the streamed final answer), plus a closing `done`.
 * Resolves once the stream closes.
 */
export async function sendMessageStreaming(
  conversationId: string,
  content: string,
  handlers: {
    onStep?: (step: AgentStep) => void;
    onToken?: (token: string) => void;
    onReasoning?: (token: string) => void;
    onToolProgress?: (tool_progress: ToolProgress) => void;
    onDone?: () => void;
  },
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(`${BASE}/api/conversations/${conversationId}/messages`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
    signal,
  });
  if (!res.ok || !res.body) {
    throw new ApiError(res.status, await errorMessage(res, `failed to send message: ${res.status}`));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE frames are separated by a blank line. Each frame has an
    // `event:` line naming the type and one or more `data:` lines.
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      let eventName = "message";
      const dataLines: string[] = [];
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) {
          const payload = line.slice(5);
          dataLines.push(payload.startsWith(" ") ? payload.slice(1) : payload);
        }
        //dataLines.push(line.slice(5).trim());
      }
      if (dataLines.length === 0 && eventName !== "done") continue;
      const payload = dataLines.join("\n");

      switch (eventName) {
        case "step":
          try {
            handlers.onStep?.(JSON.parse(payload) as AgentStep);
          } catch {
            // ignore malformed frame
          }
          break;
        case "token":
          handlers.onToken?.(payload);
          break;
        case "done":
          handlers.onDone?.();
          break;
        case "reasoning":
          handlers.onReasoning?.(payload);
          break;

        case "tool_progress":
          try {
            handlers.onToolProgress?.(JSON.parse(payload) as ToolProgress);
          } catch {
            // ignore malformed frame
          }
          break;

        default:
          break; // keep-alive/comment frames
      }
    }
  }
}
