'use client';

import { Alert, Avatar, Card, Space, Typography } from 'antd';
import { Sparkles } from './Sparkles';
import type { ChatMessage, StreamStatus } from '../types/chat.types';
import { AssumptionsPanel } from './AssumptionsPanel';
import { DashboardSpecPreview } from './DashboardSpecPreview';
import { SqlPreview } from './SqlPreview';
import { StreamProgress } from './StreamProgress';
import { ValidationResultPanel } from './ValidationResultPanel';

const { Paragraph, Text } = Typography;

interface AssistantMessageCardProps {
  message: ChatMessage;
  streamStatus: StreamStatus;
  isActive: boolean;
}

export function AssistantMessageCard({
  message,
  streamStatus,
  isActive,
}: AssistantMessageCardProps) {
  const artifacts = message.artifacts;

  return (
    <Card className="max-w-3xl !rounded-lg !border-slate-200 !shadow-sm">
      <Space align="start" size={12} className="mb-4">
        <Avatar icon={<Sparkles />} className="!bg-white !text-slate-800 !ring-1 !ring-slate-300" />
        <div>
          <Text strong className="text-base text-slate-950">
            SQL Assistant
          </Text>
          <div>
            <Text type="secondary" className="text-xs">
              {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </div>
        </div>
      </Space>

      {message.content ? (
        <Paragraph className="!text-base !leading-7 !text-slate-800">{message.content}</Paragraph>
      ) : (
        <StreamProgress status={streamStatus} progress={message.progress} />
      )}

      {isActive && message.content && (
        <StreamProgress status={streamStatus} progress={message.progress} />
      )}

      <div className="mt-5 space-y-4">
        <SqlPreview sql={artifacts?.sql} loading={isActive && !artifacts?.sql} />
        <AssumptionsPanel assumptions={artifacts?.assumptions ?? []} />
        <ValidationResultPanel validationResult={artifacts?.validationResult} />
        <DashboardSpecPreview dashboardSpec={artifacts?.dashboardSpec} />
        {message.error && <Alert type="error" showIcon message={message.error} />}
      </div>
    </Card>
  );
}

