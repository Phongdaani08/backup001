export type ChatRole = 'user' | 'assistant';

export type StreamStatus =
  | 'idle'
  | 'connecting'
  | 'thinking'
  | 'generating_sql'
  | 'validating'
  | 'rendering_dashboard'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timeout'
  | 'disconnected';

export type ValidationStatus = 'success' | 'warning' | 'failed';

export interface ValidationResult {
  status: ValidationStatus;
  errors: string[];
}

export interface DashboardSpec {
  title?: string;
  description?: string;
  visualization?: {
    type?: string;
    title?: string;
    subtitle?: string;
  };
  data?: unknown;
  [key: string]: unknown;
}

export interface AssistantArtifacts {
  sql?: string;
  assumptions: string[];
  validationResult?: ValidationResult;
  dashboardSpec?: DashboardSpec;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  artifacts?: AssistantArtifacts;
  progress: string[];
  error?: string;
}

export type ChatStreamEvent =
  | {
      type: 'connection.created';
      payload: { session_id: string };
    }
  | {
      type: 'agent.thinking';
      payload: { message: string };
    }
  | {
      type: 'sql.generated';
      payload: { sql: string };
    }
  | {
      type: 'validation.completed';
      payload: ValidationResult;
    }
  | {
      type: 'dashboard.generated';
      payload: { dashboard_spec: DashboardSpec };
    }
  | {
      type: 'completed';
      payload: { answer: string; assumptions?: string[] };
    }
  | {
      type: 'failed';
      payload: { error_code: string; message: string };
    };

export interface ChatRequest {
  prompt: string;
  sessionId?: string;
  workspaceContext?: Record<string, unknown>;
  authToken?: string;
  signal?: AbortSignal;
}

export interface ChatStreamCallbacks {
  onEvent: (event: ChatStreamEvent) => void;
  onMalformedEvent?: (rawEvent: string, error: Error) => void;
  onReconnect?: (attempt: number) => void;
}

