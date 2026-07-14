'use client';

import { useState } from 'react';
import { Button, Collapse, Skeleton, Tooltip, Typography } from 'antd';
import { CheckOutlined, CodeOutlined, CopyOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface SqlPreviewProps {
  sql?: string;
  loading?: boolean;
}

function highlightSql(sql: string) {
  const keywords = new Set([
    'SELECT',
    'FROM',
    'WHERE',
    'GROUP',
    'BY',
    'ORDER',
    'JOIN',
    'LEFT',
    'RIGHT',
    'INNER',
    'OUTER',
    'ON',
    'SUM',
    'COUNT',
    'AVG',
    'MIN',
    'MAX',
    'AS',
    'AND',
    'OR',
    'LIMIT',
  ]);

  return sql.split(/(\s+|,|\(|\))/).map((part, index) => {
    const normalized = part.toUpperCase();
    if (keywords.has(normalized)) {
      return (
        <span key={`${part}-${index}`} className="font-semibold text-blue-700">
          {part}
        </span>
      );
    }
    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

export function SqlPreview({ sql, loading }: SqlPreviewProps) {
  const [copied, setCopied] = useState(false);

  const copySql = async () => {
    if (!sql) return;
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Collapse
      className="!rounded-lg !border-slate-300 !bg-slate-50"
      items={[
        {
          key: 'sql',
          label: (
            <div className="flex items-center gap-2">
              <CodeOutlined />
              <Text className="font-mono text-sm">View SQL Query</Text>
            </div>
          ),
          children: loading && !sql ? (
            <Skeleton active paragraph={{ rows: 4 }} title={false} />
          ) : (
            <div className="rounded-md border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
                <Text className="font-mono text-xs uppercase text-slate-500">SQL</Text>
                <Tooltip title="Copy SQL">
                  <Button
                    size="small"
                    type="text"
                    icon={copied ? <CheckOutlined /> : <CopyOutlined />}
                    onClick={copySql}
                    disabled={!sql}
                  />
                </Tooltip>
              </div>
              <pre className="m-0 overflow-x-auto p-4 text-sm leading-6 text-slate-800">
                <code>{sql ? highlightSql(sql) : 'Waiting for SQL generation...'}</code>
              </pre>
            </div>
          ),
        },
      ]}
    />
  );
}

