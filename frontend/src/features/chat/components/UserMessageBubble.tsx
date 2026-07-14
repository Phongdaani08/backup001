'use client';

import { Typography } from 'antd';
import type { ChatMessage } from '../types/chat.types';

const { Text } = Typography;

interface UserMessageBubbleProps {
  message: ChatMessage;
}

export function UserMessageBubble({ message }: UserMessageBubbleProps) {
  return (
    <div className="flex justify-end">
      <div>
        <div className="rounded-lg border border-slate-300 bg-slate-100 px-5 py-4 text-slate-800 shadow-sm">
          {message.content}
        </div>
        <div className="mt-2 text-right">
          <Text type="secondary" className="text-xs">
            You · {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </div>
      </div>
    </div>
  );
}

