import fs from 'fs';
import path from 'path';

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

const STORAGE_DIR = path.join(process.cwd(), '.gemini');
const STORAGE_FILE = path.join(STORAGE_DIR, 'models-db.json');

const INITIAL_MODELS: AIModel[] = [
  { id: '1', provider: 'OpenAI', name: 'gpt-4-turbo', type: 'External', status: true, workspaces: 12 },
  { id: '2', provider: 'Anthropic', name: 'claude-3-opus', type: 'External', status: true, workspaces: 8 },
  { id: '3', provider: 'Local Qwen', name: 'qwen-72b-chat', type: 'Local', status: false, workspaces: 2 },
  { id: '4', provider: 'Mistral', name: 'mixtral-8x7b', type: 'External', status: true, workspaces: 5 },
];

function ensureStorageExists(): void {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
}

export function getModels(): AIModel[] {
  ensureStorageExists();
  if (!fs.existsSync(STORAGE_FILE)) {
    saveModels(INITIAL_MODELS);
    return INITIAL_MODELS;
  }
  try {
    const data = fs.readFileSync(STORAGE_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read models database file:', error);
    return INITIAL_MODELS;
  }
}

export function saveModels(models: AIModel[]): void {
  ensureStorageExists();
  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(models, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write models database file:', error);
  }
}
