'use client';

import { Timeline, Typography } from 'antd';
import type { StreamStatus } from '../types/chat.types';

const { Text } = Typography;

interface StreamProgressProps {
  status: StreamStatus;
  progress: string[];
}

export function StreamProgress({ status, progress }: StreamProgressProps) {
  if (progress.length === 0 && status !== 'connecting') return null;

  return (
    <Timeline
      className="!mb-0 !mt-1"
      items={[
        ...(status === 'connecting'
          ? [{ children: <Text type="secondary">Connecting to analysis agent...</Text> }]
          : []),
        ...progress.map((message) => ({
          children: <Text type="secondary">{message}</Text>,
        })),
      ]}
    />
  );
}

