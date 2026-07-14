import type { AgentStep, Conversation, ToolProgress } from "./types";

// The browser talks to the Rust backend directly rather than through Next's
// `/backend` rewrite. That rewrite is convenient for normal request/response
// calls, but proxying a long-lived SSE stream through Next's dev/prod server
// adds a hop that can buffer or chunk oddly depending on version/runtime —
// not worth the risk for something that's supposed to render token-by-token.
// Set NEXT_PUBLIC_BACKEND_URL in frontend/.env; it's inlined at build time
// and safe to expose since it's just the API's public address.
const BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";

export async function createConversation(userId: string, activeDatabaseIds: string[], title?: string) {
  const res = await fetch(`${BASE}/api/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, active_database_ids: activeDatabaseIds, title }),
  });
  if (!res.ok) throw new Error(`failed to create conversation: ${res.status}`);
  const data = await res.json();
  return data.id as string;
}

export async function getConversation(id: string): Promise<Conversation> {
  const res = await fetch(`${BASE}/api/conversations/${id}`);
  if (!res.ok) throw new Error(`failed to load conversation: ${res.status}`);
  return res.json();
}

export async function registerDatabase(name: string, kind: "postgres" | "mysql" | "sqlite", connectionString: string) {
  const res = await fetch(`${BASE}/api/databases`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, kind, connection_string: connectionString }),
  });
  if (!res.ok) throw new Error(`failed to register database: ${res.status}`);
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
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`failed to send message: ${res.status}`);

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
    handlers.onToolProgress?.(
      JSON.parse(payload)
    );
    break;

        default:
          break; // keep-alive/comment frames
      }
    }
  }
}
