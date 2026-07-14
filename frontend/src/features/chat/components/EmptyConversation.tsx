'use client';

import { useTranslations } from 'next-intl';
import { Typography } from 'antd';

const { Title, Text } = Typography;

export function EmptyConversation() {
  const t = useTranslations('emptyConversation');

  return (
    <div className="flex flex-col items-center justify-center px-6 text-center">
      <Title level={1} className="!mb-3 !text-5xl !font-medium !tracking-normal !text-slate-950">
        {t('heading')}
      </Title>
      <Text className="max-w-xl text-base text-slate-500">
        {t('description')}
      </Text>
    </div>
  );
}
