import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AIModel {
  id: string;
  provider: string;
  name: string;
  type: 'Local' | 'External';
  status: boolean;
  workspaces: number;
  baseUrl?: string;
  apiKey?: string;
  contextLength?: number;
}

interface ModelsState {
  models: AIModel[];
  fetchModels: () => Promise<void>;
  addModel: (model: Omit<AIModel, 'id' | 'workspaces'>) => void;
  toggleStatus: (id: string) => void;
  deleteModel: (id: string) => void;
}

const INITIAL_MODELS: AIModel[] = [
  { id: '1', provider: 'OpenAI', name: 'gpt-4-turbo', type: 'External', status: true, workspaces: 12 },
  { id: '2', provider: 'Anthropic', name: 'claude-3-opus', type: 'External', status: true, workspaces: 8 },
  { id: '3', provider: 'Local Qwen', name: 'qwen-72b-chat', type: 'Local', status: false, workspaces: 2 },
  { id: '4', provider: 'Mistral', name: 'mixtral-8x7b', type: 'External', status: true, workspaces: 5 },
];

export const useModelsStore = create<ModelsState>()(
  persist(
    (set) => ({
      models: INITIAL_MODELS,
      fetchModels: async () => {
        try {
          const res = await fetch('/api/v1/models');
          if (res.ok) {
            const data = await res.json();
            set({ models: data });
          }
        } catch (err) {
          console.error('Failed to fetch models:', err);
        }
      },
      addModel: (newModel) =>
        set((state) => {
          const id = String(Date.now());
          const model: AIModel = {
            ...newModel,
            id,
            workspaces: Math.floor(Math.random() * 5) + 1, // Default random workspaces count
          };
          const updated = [...state.models, model];
          fetch('/api/v1/models', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updated),
          }).catch((err) => console.error('Failed to sync added model:', err));
          return { models: updated };
        }),
      toggleStatus: (id) =>
        set((state) => {
          const updated = state.models.map((m) =>
            m.id === id ? { ...m, status: !m.status } : m
          );
          fetch('/api/v1/models', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updated),
          }).catch((err) => console.error('Failed to sync toggled model:', err));
          return { models: updated };
        }),
      deleteModel: (id) =>
        set((state) => {
          const updated = state.models.filter((m) => m.id !== id);
          fetch('/api/v1/models', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updated),
          }).catch((err) => console.error('Failed to sync deleted model:', err));
          return { models: updated };
        }),
    }),
    {
      name: 'genbi_ai_models',
    }
  )
);
