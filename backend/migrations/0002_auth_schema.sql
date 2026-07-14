CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  email_verified TIMESTAMP WITH TIME ZONE,
  image VARCHAR(255),
  failed_login_attempts INT DEFAULT 0 NOT NULL,
  lockout_until TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS user_workspaces (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  PRIMARY KEY (user_id, workspace_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  revoked_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(session_token);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(100),
  resource_id VARCHAR(100),
  status VARCHAR(50),
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  details JSONB
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash VARCHAR(64) UNIQUE NOT NULL, -- SHA-256 Hash of token
  email VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE,
  requested_ip VARCHAR(45),
  requested_user_agent VARCHAR(255),
  created_by UUID REFERENCES users(id) ON DELETE CASCADE
);

-- Seed default roles
INSERT INTO roles (name, description) VALUES
  ('owner', 'Workspace creator, full administrative control'),
  ('admin', 'Full system access'),
  ('editor', 'Can edit and create content'),
  ('viewer', 'Read-only access')
ON CONFLICT (name) DO NOTHING;

-- Seed default permissions
INSERT INTO permissions (code, description) VALUES
  ('chat:read', 'Read chat history'),
  ('chat:write', 'Send chat messages'),
  ('dashboard:read', 'Read dashboards'),
  ('dashboard:write', 'Create and edit dashboards'),
  ('dashboard:delete', 'Delete dashboards'),
  ('settings:read', 'Read settings'),
  ('settings:write', 'Write settings'),
  ('model:read', 'Read LLM models config'),
  ('model:write', 'Write LLM models config'),
  ('api_key:read', 'Read API keys'),
  ('api_key:write', 'Write API keys'),
  ('workspace:read', 'Read workspace details'),
  ('workspace:write', 'Create or edit workspaces'),
  ('workspace:delete', 'Delete workspaces'),
  ('member:read', 'Read workspace members'),
  ('member:write', 'Manage workspace members'),
  ('role:read', 'Read roles'),
  ('role:write', 'Manage roles'),
  ('audit:read', 'Read audit logs'),
  ('prompt:read', 'Read system prompts'),
  ('prompt:write', 'Manage system prompts')
ON CONFLICT (code) DO NOTHING;
