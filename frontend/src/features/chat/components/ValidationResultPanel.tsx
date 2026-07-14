'use client';

import { Alert } from 'antd';
import type { ValidationResult } from '../types/chat.types';

interface ValidationResultPanelProps {
  validationResult?: ValidationResult;
}

export function ValidationResultPanel({ validationResult }: ValidationResultPanelProps) {
  if (!validationResult) return null;

  if (validationResult.status === 'success') {
    return <Alert type="success" showIcon message="Query validated successfully" />;
  }

  if (validationResult.status === 'warning') {
    return (
      <Alert
        type="warning"
        showIcon
        message={validationResult.errors[0] ?? 'Query validation completed with warnings'}
      />
    );
  }

  return (
    <Alert
      type="error"
      showIcon
      message="Query execution failed"
      description={validationResult.errors.join('\n')}
    />
  );
}

