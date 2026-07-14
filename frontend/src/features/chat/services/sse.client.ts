import type { ChatStreamEvent } from '../types/chat.types';

export interface ParsedServerSentEvent {
  event?: string;
  data: string;
  id?: string;
  retry?: number;
}

export class SseParseError extends Error {
  constructor(message: string, public readonly rawEvent: string) {
    super(message);
    this.name = 'SseParseError';
  }
}

const KNOWN_EVENTS = new Set<ChatStreamEvent['type']>([
  'connection.created',
  'agent.thinking',
  'sql.generated',
  'validation.completed',
  'dashboard.generated',
  'completed',
  'failed',
]);

export function parseSseChunk(
  chunk: string,
  previousBuffer = '',
): { events: ParsedServerSentEvent[]; buffer: string } {
  const text = previousBuffer + chunk;
  const normalized = text.replace(/\r\n/g, '\n');
  const parts = normalized.split('\n\n');
  const buffer = parts.pop() ?? '';

  return {
    events: parts
      .map(parseRawSseEvent)
      .filter((event): event is ParsedServerSentEvent => event !== null),
    buffer,
  };
}

export function parseRawSseEvent(rawEvent: string): ParsedServerSentEvent | null {
  const event: ParsedServerSentEvent = { data: '' };

  for (const line of rawEvent.split('\n')) {
    if (!line || line.startsWith(':')) continue;

    const separatorIndex = line.indexOf(':');
    const field = separatorIndex === -1 ? line : line.slice(0, separatorIndex);
    const rawValue = separatorIndex === -1 ? '' : line.slice(separatorIndex + 1);
    const value = rawValue.startsWith(' ') ? rawValue.slice(1) : rawValue;

    if (field === 'event') event.event = value;
    if (field === 'data') event.data = event.data ? `${event.data}\n${value}` : value;
    if (field === 'id') event.id = value;
    if (field === 'retry') event.retry = Number(value);
  }

  if (!event.event && !event.data) return null;
  return event;
}

export function toChatStreamEvent(event: ParsedServerSentEvent): ChatStreamEvent {
  const eventType = event.event as ChatStreamEvent['type'] | undefined;

  if (!eventType || !KNOWN_EVENTS.has(eventType)) {
    throw new SseParseError(`Unsupported SSE event type: ${event.event || 'missing'}`, event.data);
  }

  let payload: unknown;
  try {
    payload = event.data ? JSON.parse(event.data) : {};
  } catch (error) {
    throw new SseParseError(
      error instanceof Error ? error.message : 'Malformed SSE JSON payload',
      event.data,
    );
  }

  return { type: eventType, payload } as ChatStreamEvent;
}

