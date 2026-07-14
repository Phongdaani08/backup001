'use client';

import { Alert, Typography } from 'antd';

const { Text } = Typography;

interface AssumptionsPanelProps {
  assumptions: string[];
}

export function AssumptionsPanel({ assumptions }: AssumptionsPanelProps) {
  if (assumptions.length === 0) return null;

  return (
    <Alert
      type="info"
      showIcon
      message="Assumptions"
      description={
        <ul className="m-0 pl-5">
          {assumptions.map((assumption) => (
            <li key={assumption}>
              <Text>{assumption}</Text>
            </li>
          ))}
        </ul>
      }
    />
  );
}

