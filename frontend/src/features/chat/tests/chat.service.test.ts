import { describe, expect, it, vi } from 'vitest';
import {
  ChatStreamCancelledError,
  ChatStreamClient,
  ChatStreamTimeoutError,
} from '@/services/chat/chat.service';

function streamFrom(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

function sseResponse(chunks: string[], ok = true): Response {
  return new Response(streamFrom(chunks), {
    status: ok ? 200 : 500,
  });
}

describe('ChatStreamClient', () => {
  it('sends prompt, auth token, and workspace context to FastAPI', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      sseResponse([
        'event: completed\ndata: {"answer":"Done"}\n\n',
      ]),
    );
    const client = new ChatStreamClient({
      baseUrl: 'http://api.test',
      fetchImpl,
      reconnectDelayMs: 0,
    });

    await client.streamPrompt(
      {
        prompt: 'Show revenue',
        authToken: 'token-123',
        workspaceContext: { workspace_id: 'warehouse' },
      },
      { onEvent: vi.fn() },
    );

    expect(fetchImpl).toHaveBeenCalledWith(
      'http://api.test/chat/stream',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer token-123',
          Accept: 'text/event-stream',
        }),
        body: JSON.stringify({
          prompt: 'Show revenue',
          session_id: undefined,
          workspace_context: { workspace_id: 'warehouse' },
        }),
      }),
    );
  });

  it('reconnects when a stream disconnects before a terminal event', async () => {
    const onEvent = vi.fn();
    const onReconnect = vi.fn();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        sseResponse([
          'event: connection.created\ndata: {"session_id":"session-1"}\n\n',
          'event: agent.thinking\ndata: {"message":"Checking schema"}\n\n',
        ]),
      )
      .mockResolvedValueOnce(
        sseResponse([
          'event: completed\ndata: {"answer":"Top growth region is Bangkok."}\n\n',
        ]),
      );

    const client = new ChatStreamClient({
      fetchImpl,
      maxReconnectAttempts: 1,
      reconnectDelayMs: 0,
    });

    await client.streamPrompt({ prompt: 'Top growth region' }, { onEvent, onReconnect });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(onReconnect).toHaveBeenCalledWith(1);
    expect(onEvent).toHaveBeenLastCalledWith({
      type: 'completed',
      payload: { answer: 'Top growth region is Bangkok.' },
    });
  });

  it('reports malformed events without stopping the stream', async () => {
    const onEvent = vi.fn();
    const onMalformedEvent = vi.fn();
    const fetchImpl = vi.fn().mockResolvedValue(
      sseResponse([
        'event: completed\ndata: {"answer":\n\n',
        'event: completed\ndata: {"answer":"Recovered"}\n\n',
      ]),
    );
    const client = new ChatStreamClient({ fetchImpl, reconnectDelayMs: 0 });

    await client.streamPrompt({ prompt: 'Question' }, { onEvent, onMalformedEvent });

    expect(onMalformedEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith({
      type: 'completed',
      payload: { answer: 'Recovered' },
    });
  });

  it('resolves after a terminal event even when the server leaves the stream open', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('event: completed\ndata: {"answer":"Finished"}\n\n'),
        );
      },
    });
    const fetchImpl = vi.fn().mockResolvedValue(new Response(stream));
    const client = new ChatStreamClient({ fetchImpl });

    await expect(
      client.streamPrompt({ prompt: 'Question' }, { onEvent: vi.fn() }),
    ).resolves.toBeUndefined();
  });

  it('rejects with a cancellation error when the request signal is aborted', async () => {
    const controller = new AbortController();
    controller.abort('user');

    const client = new ChatStreamClient({
      fetchImpl: vi.fn(),
      timeoutMs: 10_000,
    });

    await expect(
      client.streamPrompt({ prompt: 'Cancel me', signal: controller.signal }, { onEvent: vi.fn() }),
    ).rejects.toBeInstanceOf(ChatStreamCancelledError);
  });

  it('rejects with a timeout error when the server never responds', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn(
      () =>
        new Promise<Response>(() => {
          // Intentionally unresolved to exercise the timeout branch.
        }),
    );
    const client = new ChatStreamClient({
      fetchImpl,
      timeoutMs: 100,
    });

    const promise = client.streamPrompt({ prompt: 'Timeout' }, { onEvent: vi.fn() });
    const expectation = expect(promise).rejects.toBeInstanceOf(ChatStreamTimeoutError);
    await vi.advanceTimersByTimeAsync(100);

    await expectation;
    vi.useRealTimers();
  });
});
