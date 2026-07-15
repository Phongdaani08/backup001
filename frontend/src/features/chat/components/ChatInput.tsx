'use client';

import { useState } from 'react';
import { Button, Input, Select, Tooltip, Typography } from 'antd';
import { useTranslations } from 'next-intl';
import {
  PaperClipOutlined,
  SendOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { Box } from 'lucide-react';

import React from 'react';
import { useModelsStore } from '@/features/ai-models/stores/models.store';

const { Text } = Typography;
const { TextArea } = Input;

interface ChatInputProps {
  disabled: boolean;
  onSubmit: (prompt: string) => void;
  onCancel: () => void;
  placement?: 'center' | 'bottom';
}

export function ChatInput({
  disabled,
  onSubmit,
  onCancel,
  placement = 'bottom',
}: ChatInputProps) {
  const [value, setValue] = useState('');
  const t = useTranslations('chat');

  const { models, fetchModels } = useModelsStore();
  const activeModels = models.filter(m => m.status);

  const [selectedModel, setSelectedModel] = useState(() => {
    return activeModels[0]?.name || 'gpt-4o';
  });

  React.useEffect(() => {
    fetchModels();
  }, []);

  React.useEffect(() => {
    if (activeModels.length > 0 && !activeModels.some(m => m.name === selectedModel)) {
      setSelectedModel(activeModels[0].name);
    }
  }, [models]);

  const submit = () => {
    const prompt = value.trim();
    if (!prompt || disabled) return;
    setValue('');
    onSubmit(prompt);
  };

  const modelOptions = activeModels.length > 0 
    ? activeModels.map(m => ({
        value: m.name,
        label: (
          <div className="flex items-center gap-1.5">
            <Box className="h-4 w-4 text-slate-500 shrink-0" />
            <span className="font-normal text-slate-800">{m.provider} ({m.name})</span>
          </div>
        )
      }))
    : [
        { value: 'gpt-4o', label: <div className="flex items-center gap-1.5"><Box className="h-4 w-4 text-slate-500 shrink-0" /> <span className="font-normal text-slate-800">GPT-4o</span></div> },
        { value: 'gemini', label: <div className="flex items-center gap-1.5"><Box className="h-4 w-4 text-slate-500 shrink-0" /> <span className="font-normal text-slate-800">Gemini</span></div> },
        { value: 'claude-4-sonnet', label: <div className="flex items-center gap-1.5"><Box className="h-4 w-4 text-slate-500 shrink-0" /> <span className="font-normal text-slate-800">Claude 4 Sonnet</span></div> },
        { value: 'llama-4', label: <div className="flex items-center gap-1.5"><Box className="h-4 w-4 text-slate-500 shrink-0" /> <span className="font-normal text-slate-800">Llama 4</span></div> },
        { value: 'qwen-3', label: <div className="flex items-center gap-1.5"><Box className="h-4 w-4 text-slate-500 shrink-0" /> <span className="font-normal text-slate-800">Qwen 3</span></div> }
      ];

  return (
    <div className={placement === 'center' ? 'w-full px-4' : 'px-4 py-4'}>
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 shadow-[0_16px_24px_rgba(15,23,42,0.16)]">
          <Tooltip title={t('attachContext')}>
            <Button type="text" icon={<PaperClipOutlined />} aria-label={t('attachContext')} />
          </Tooltip>

          <TextArea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder={t('inputPlaceholder')}
            autoSize={{ minRows: 1, maxRows: 6 }}
            disabled={disabled}
            className="!min-h-8 !border-0 !px-0 !py-1 !shadow-none focus:!shadow-none"
          />

          <Select
            aria-label="Model"
            size="small"
            value={selectedModel}
            onChange={setSelectedModel}
            variant="borderless"
            options={modelOptions}
            className="min-w-[210px] max-w-[280px]"
            popupMatchSelectWidth={false}
          />

          {disabled ? (
            <Tooltip title={t('cancelResponse')}>
              <Button
                aria-label={t('cancelResponse')}
                icon={<StopOutlined />}
                onClick={onCancel}
                className="!h-9 !w-9"
              />
            </Tooltip>
          ) : (
            <Tooltip title={t('send')}>
              <Button
                aria-label={t('send')}
                type="primary"
                icon={<SendOutlined />}
                disabled={!value.trim()}
                onClick={submit}
                className="!h-9 !w-9 !bg-[#071a36] !text-white"
              />
            </Tooltip>
          )}
        </div>
        <div className="mt-2 text-center">
          <Text type="secondary" className="text-xs">
          {t('disclaimer')}
          </Text>
        </div>
      </div>
    </div>
  );
}
