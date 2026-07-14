'use client';

import { useEffect, useRef } from 'react';
import type { ChatMessage, StreamStatus } from '../types/chat.types';
import { AssistantMessageCard } from './AssistantMessageCard';
import { EmptyConversation } from './EmptyConversation';
import { UserMessageBubble } from './UserMessageBubble';

interface MessageListProps {
  messages: ChatMessage[];
  streamStatus: StreamStatus;
  activeAssistantMessageId?: string;
}

export function MessageList({
  messages,
  streamStatus,
  activeAssistantMessageId,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, streamStatus]);

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {messages.length === 0 ? (
          <EmptyConversation />
        ) : (
          messages.map((message) =>
            message.role === 'user' ? (
              <UserMessageBubble key={message.id} message={message} />
            ) : (
              <AssistantMessageCard
                key={message.id}
                message={message}
                streamStatus={streamStatus}
                isActive={message.id === activeAssistantMessageId}
              />
            ),
          )
        )}
      </div>
    </div>
  );
}

