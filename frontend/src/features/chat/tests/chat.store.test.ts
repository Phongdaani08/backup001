import { beforeEach, describe, expect, it } from 'vitest';
import { useChatStore } from '../stores/chat.store';

describe('chat store', () => {
  beforeEach(() => {
    useChatStore.getState().resetConversation();
  });

  it('adds user and assistant messages for a submitted prompt', () => {
    useChatStore.getState().addUserMessage('Show me top growth region');
    useChatStore.getState().beginAssistantMessage();

    const state = useChatStore.getState();
    expect(state.messages).toHaveLength(2);
    expect(state.messages[0]).toMatchObject({
      role: 'user',
      content: 'Show me top growth region',
    });
    expect(state.isProcessing).toBe(true);
    expect(state.streamStatus).toBe('connecting');
  });

  it('applies streamed SQL, validation, assumptions, and completion to assistant artifacts', () => {
    useChatStore.getState().addUserMessage('Show sales by region');
    useChatStore.getState().beginAssistantMessage();

    useChatStore.getState().applyStreamEvent({
      type: 'sql.generated',
      payload: { sql: 'SELECT region, SUM(revenue) FROM sales GROUP BY region' },
    });
    useChatStore.getState().applyStreamEvent({
      type: 'validation.completed',
      payload: { status: 'warning', errors: ['Missing date filter'] },
    });
    useChatStore.getState().applyStreamEvent({
      type: 'completed',
      payload: {
        answer: 'Bangkok & Metro is the top growth region.',
        assumptions: ['Revenue means net revenue'],
      },
    });

    const assistant = useChatStore.getState().messages[1];
    expect(assistant.content).toBe('Bangkok & Metro is the top growth region.');
    expect(assistant.artifacts?.sql).toContain('SELECT region');
    expect(assistant.artifacts?.validationResult?.status).toBe('warning');
    expect(assistant.artifacts?.assumptions).toEqual(['Revenue means net revenue']);
    expect(useChatStore.getState().isProcessing).toBe(false);
  });
});

