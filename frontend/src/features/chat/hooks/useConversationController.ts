'use client';

import { useCallback, useRef } from 'react';
import { chatStreamClient } from '@/services/chat/chat.service';
import { useChatStore } from '../stores/chat.store';

function getAuthToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.localStorage.getItem('genbi_auth_token') ?? undefined;
}

function getWorkspaceContext(): Record<string, unknown> {
  if (typeof window === 'undefined') return {};

  const workspaceId = window.localStorage.getItem('genbi_workspace_id');
  return workspaceId ? { workspace_id: workspaceId } : {};
}

export function useConversationController() {
  const abortControllerRef = useRef<AbortController | null>(null);
  const addUserMessage = useChatStore((state) => state.addUserMessage);
  const beginAssistantMessage = useChatStore((state) => state.beginAssistantMessage);
  const applyStreamEvent = useChatStore((state) => state.applyStreamEvent);
  const setStreamStatus = useChatStore((state) => state.setStreamStatus);
  const setRecoverableError = useChatStore((state) => state.setRecoverableError);
  const setError = useChatStore((state) => state.setError);
  const cancelProcessing = useChatStore((state) => state.cancelProcessing);
  const resetConversation = useChatStore((state) => state.resetConversation);

  const submitPrompt = useCallback(
    async (prompt: string) => {
      const trimmedPrompt = prompt.trim();
      if (!trimmedPrompt) return;

      const controller = new AbortController();
      abortControllerRef.current = controller;
      addUserMessage(trimmedPrompt);
      beginAssistantMessage();

      try {
        await chatStreamClient.streamPrompt(
          {
            prompt: trimmedPrompt,
            authToken: getAuthToken(),
            workspaceContext: getWorkspaceContext(),
            signal: controller.signal,
          },
          {
            onEvent: applyStreamEvent,
            onMalformedEvent: () => {
              setRecoverableError('The server sent an unreadable update. Continuing the stream.');
            },
            onReconnect: () => {
              setStreamStatus('disconnected');
            },
          },
        );
      } catch (error) {
        if (error instanceof Error && error.name === 'ChatStreamCancelledError') {
          cancelProcessing();
          return;
        }

        if (error instanceof Error && error.name === 'ChatStreamTimeoutError') {
          setStreamStatus('timeout');
          setError(error.message);
          return;
        }

        setError(error instanceof Error ? error.message : 'The AI request failed.');
      } finally {
        abortControllerRef.current = null;
      }
    },
    [
      addUserMessage,
      applyStreamEvent,
      beginAssistantMessage,
      cancelProcessing,
      setError,
      setRecoverableError,
      setStreamStatus,
    ],
  );

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort('user');
    cancelProcessing();
  }, [cancelProcessing]);

  return {
    submitPrompt,
    cancel,
    resetConversation,
  };
}
