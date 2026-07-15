export type AgentStatus =
  | "Planning"
  | "Retrieving"
  | "GeneratingSql"
  | "ExecutingSql"
  | "Reflecting"
  | "Completed"
  | { Failed: string };

export interface QueryResult {
  columns: string[];
  rows: unknown[][];
  row_count: number;
  execution_time_ms: number;
}

export interface ToolProgress {
  tool: string;
  message: string;
}

export type ChunkSource =
  | { kind: "TableSchema"; database_id: string; table_name: string }
  | { kind: "ColumnDescription"; database_id: string; table_name: string; column_name: string }
  | { kind: "QueryExample"; question: string; sql: string }
  | { kind: "Documentation"; doc_id: string };

export interface RetrievedChunk {
  content: string;
  source: ChunkSource;
  score: number;
}

export type ToolCall =
  | { tool: "RetrieveSchema"; query: string; database_id?: string; top_k: number }
  | { tool: "GenerateSql"; natural_language: string; schema_context: string; database_id: string }
  | { tool: "ValidateSql"; sql: string; database_id: string }
  | { tool: "ExecuteSql"; database_id: string; sql: string };

// export type ToolResult =
//   | { tool: "SchemaChunks"; 0: RetrievedChunk[] }
//   | { tool: "GeneratedSql"; 0: string }
//   | { tool: "ValidationResult"; valid: boolean; errors: string[] }
//   | { tool: "QueryResult"; 0: QueryResult }
//   | { tool: "Error"; 0: string };

export type ToolResult =
  | {
      tool: "SchemaChunks";
      chunks: RetrievedChunk[];
    }
  | {
      tool: "GeneratedSql";
      sql: string;
    }
  | {
      tool: "ValidationResult";
      valid: boolean;
      errors: string[];
    }
  | {
      tool: "QueryResult";
      result: QueryResult;
    }
  | {
      tool: "Error";
      message: string;
    };


export type AgentStepKind =
  | { kind: "Thought"; content: string }
  | { kind: "ToolCall"; call: ToolCall }
  | { kind: "ToolResult"; result: ToolResult }
  | { kind: "FinalAnswer"; content: string };





export interface AgentStep {
  step_number: number;
  kind: AgentStepKind;
  timestamp: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  active_database_ids: string[];
  messages: Message[];
  created_at: string;
  updated_at: string;
}

// export type MessageContent =
//   | { kind: "Text"; 0: string }
//   | { kind: "SqlResult"; sql: string; result: QueryResult; explanation: string }
//   | { kind: "AgentTrace"; 0: AgentStep[] }
//   | { kind: "Error"; 0: string };
export type MessageContent =
  | {
      kind: "Text";
      text: string;
    }
  | {
      kind: "SqlResult";
      sql: string;
      result: QueryResult;
      explanation: string;
    }
  | {
      kind: "AgentTrace";
      steps: AgentStep[];
    }
  | {
      kind: "Error";
      message: string;
    };


export interface Message {
  id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: MessageContent;
  created_at: string;
}
