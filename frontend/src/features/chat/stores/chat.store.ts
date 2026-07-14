import { create } from 'zustand';
import type {
  AssistantArtifacts,
  ChatMessage,
  ChatStreamEvent,
  StreamStatus,
  ValidationResult,
} from '../types/chat.types';

interface ChatState {
  messages: ChatMessage[];
  currentSessionId?: string;
  isProcessing: boolean;
  streamStatus: StreamStatus;
  sqlPreview?: string;
  assumptions: string[];
  validationResult?: ValidationResult;
  error?: string;
  activeAssistantMessageId?: string;
  addUserMessage: (content: string) => string;
  beginAssistantMessage: () => string;
  applyStreamEvent: (event: ChatStreamEvent) => void;
  setStreamStatus: (status: StreamStatus) => void;
  setRecoverableError: (message: string) => void;
  setError: (message: string) => void;
  cancelProcessing: () => void;
  resetConversation: () => void;
}

function createMessageId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function createArtifacts(): AssistantArtifacts {
  return {
    assumptions: [],
  };
}

function updateAssistantMessage(
  messages: ChatMessage[],
  activeAssistantMessageId: string | undefined,
  updater: (message: ChatMessage) => ChatMessage,
): ChatMessage[] {
  if (!activeAssistantMessageId) return messages;

  return messages.map((message) =>
    message.id === activeAssistantMessageId ? updater(message) : message,
  );
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  currentSessionId: undefined,
  isProcessing: false,
  streamStatus: 'idle',
  sqlPreview: undefined,
  assumptions: [],
  validationResult: undefined,
  error: undefined,
  activeAssistantMessageId: undefined,

  addUserMessage: (content) => {
    const id = createMessageId('user');
    const message: ChatMessage = {
      id,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      progress: [],
    };

    set((state) => ({
      messages: [...state.messages, message],
      error: undefined,
    }));

    return id;
  },

  beginAssistantMessage: () => {
    const id = createMessageId('assistant');
    const message: ChatMessage = {
      id,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      artifacts: createArtifacts(),
      progress: [],
    };

    set((state) => ({
      messages: [...state.messages, message],
      activeAssistantMessageId: id,
      isProcessing: true,
      streamStatus: 'connecting',
      sqlPreview: undefined,
      assumptions: [],
      validationResult: undefined,
      error: undefined,
    }));

    return id;
  },

  applyStreamEvent: (event) => {
    const activeAssistantMessageId = get().activeAssistantMessageId;

    if (event.type === 'connection.created') {
      set({
        currentSessionId: event.payload.session_id,
        streamStatus: 'connecting',
      });
      return;
    }

    if (event.type === 'agent.thinking') {
      set((state) => ({
        streamStatus: 'thinking',
        messages: updateAssistantMessage(
          state.messages,
          activeAssistantMessageId,
          (message) => ({
            ...message,
            progress: [...message.progress, event.payload.message],
          }),
        ),
      }));
      return;
    }

    if (event.type === 'sql.generated') {
      set((state) => ({
        streamStatus: 'generating_sql',
        sqlPreview: event.payload.sql,
        messages: updateAssistantMessage(
          state.messages,
          activeAssistantMessageId,
          (message) => ({
            ...message,
            artifacts: {
              ...createArtifacts(),
              ...message.artifacts,
              sql: event.payload.sql,
            },
          }),
        ),
      }));
      return;
    }

    if (event.type === 'validation.completed') {
      set((state) => ({
        streamStatus: 'validating',
        validationResult: event.payload,
        messages: updateAssistantMessage(
          state.messages,
          activeAssistantMessageId,
          (message) => ({
            ...message,
            artifacts: {
              ...createArtifacts(),
              ...message.artifacts,
              validationResult: event.payload,
            },
          }),
        ),
      }));
      return;
    }

    if (event.type === 'dashboard.generated') {
      set((state) => ({
        streamStatus: 'rendering_dashboard',
        messages: updateAssistantMessage(
          state.messages,
          activeAssistantMessageId,
          (message) => ({
            ...message,
            artifacts: {
              ...createArtifacts(),
              ...message.artifacts,
              dashboardSpec: event.payload.dashboard_spec,
            },
          }),
        ),
      }));
      return;
    }

    if (event.type === 'completed') {
      const assumptions = event.payload.assumptions ?? get().assumptions;
      set((state) => ({
        isProcessing: false,
        streamStatus: 'completed',
        error: undefined,
        assumptions,
        messages: updateAssistantMessage(
          state.messages,
          activeAssistantMessageId,
          (message) => ({
            ...message,
            content: event.payload.answer,
            artifacts: {
              ...createArtifacts(),
              ...message.artifacts,
              assumptions,
            },
          }),
        ),
      }));
      return;
    }

    if (event.type === 'failed') {
      set((state) => ({
        isProcessing: false,
        streamStatus: 'failed',
        error: event.payload.message,
        messages: updateAssistantMessage(
          state.messages,
          activeAssistantMessageId,
          (message) => ({
            ...message,
            error: event.payload.message,
          }),
        ),
      }));
    }
  },

  setStreamStatus: (status) =>
    set({
      streamStatus: status,
      isProcessing:
        status !== 'idle' &&
        status !== 'completed' &&
        status !== 'failed' &&
        status !== 'cancelled' &&
        status !== 'timeout',
    }),

  setRecoverableError: (message) =>
    set({
      error: message,
    }),

  setError: (message) =>
    set({
      error: message,
      streamStatus: 'failed',
      isProcessing: false,
    }),

  cancelProcessing: () =>
    set({
      isProcessing: false,
      streamStatus: 'cancelled',
      error: undefined,
    }),

  resetConversation: () =>
    set({
      messages: [],
      currentSessionId: undefined,
      isProcessing: false,
      streamStatus: 'idle',
      sqlPreview: undefined,
      assumptions: [],
      validationResult: undefined,
      error: undefined,
      activeAssistantMessageId: undefined,
    }),
}));
