import { describe, expect, it } from 'vitest';
import { parseSseChunk, toChatStreamEvent } from '../services/sse.client';

describe('SSE parser', () => {
  it('parses FastAPI event and data frames into chat stream events', () => {
    const { events, buffer } = parseSseChunk(
      'event: sql.generated\ndata: {"sql":"SELECT region FROM sales"}\n\n',
    );

    expect(buffer).toBe('');
    expect(toChatStreamEvent(events[0])).toEqual({
      type: 'sql.generated',
      payload: { sql: 'SELECT region FROM sales' },
    });
  });

  it('keeps incomplete frames in the buffer until the next chunk arrives', () => {
    const first = parseSseChunk('event: agent.thinking\ndata: {"message":"Checking');
    const second = parseSseChunk(' data sources"}\n\n', first.buffer);

    expect(first.events).toHaveLength(0);
    expect(second.events).toHaveLength(1);
    expect(toChatStreamEvent(second.events[0])).toEqual({
      type: 'agent.thinking',
      payload: { message: 'Checking data sources' },
    });
  });

  it('throws a parse error for malformed JSON payloads', () => {
    const { events } = parseSseChunk('event: completed\ndata: {"answer":\n\n');

    expect(() => toChatStreamEvent(events[0])).toThrow(/JSON/);
  });
});

