-- GenBI PostgreSQL Database Schema
-- Supports NextAuth.js sessions, RBAC, workspaces, and audit logging

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Users and Credentials
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  name VARCHAR(100) NOT NULL,
  email_verified TIMESTAMP WITH TIME ZONE,
  image VARCHAR(255),
  failed_login_attempts INT DEFAULT 0 NOT NULL,
  lockout_until TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);
CREATE INDEX idx_users_email ON users(email);

-- ---------------------------------------------------------------------------
-- NextAuth Database Sessions
-- ---------------------------------------------------------------------------
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  device_name VARCHAR(100),
  revoked_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX idx_sessions_token ON sessions(session_token);
CREATE INDEX idx_sessions_user ON sessions(user_id);

-- ---------------------------------------------------------------------------
-- Workspaces
-- ---------------------------------------------------------------------------
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);
CREATE INDEX idx_workspaces_slug ON workspaces(slug);

-- ---------------------------------------------------------------------------
-- User Workspace Membership & RBAC Roles
-- ---------------------------------------------------------------------------
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT
);

CREATE TABLE role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_workspaces (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  PRIMARY KEY (user_id, workspace_id)
);
CREATE INDEX idx_user_workspaces_search ON user_workspaces(user_id, workspace_id);

-- ---------------------------------------------------------------------------
-- Security Audit Logs
-- ---------------------------------------------------------------------------
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  details JSONB
);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);

-- ---------------------------------------------------------------------------
-- Seed Default Roles and Permissions
-- ---------------------------------------------------------------------------
INSERT INTO roles (name, description) VALUES
  ('admin', 'Full system access'),
  ('editor', 'Can edit and create content'),
  ('viewer', 'Read-only access');

INSERT INTO permissions (code, description) VALUES
  ('workspace:read', 'Read workspace data'),
  ('workspace:write', 'Write workspace data'),
  ('workspace:delete', 'Delete workspace data'),
  ('dashboard:read', 'Read dashboards'),
  ('dashboard:write', 'Create and edit dashboards'),
  ('dashboard:delete', 'Delete dashboards'),
  ('chat:read', 'Read chat history'),
  ('chat:write', 'Send chat messages'),
  ('user:manage', 'Manage users and roles');

-- Assign permissions to roles
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'admin';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'editor' AND p.code IN (
  'workspace:read', 'workspace:write',
  'dashboard:read', 'dashboard:write',
  'chat:read', 'chat:write'
);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'viewer' AND p.code IN (
  'workspace:read',
  'dashboard:read',
  'chat:read'
);

-- ---------------------------------------------------------------------------
-- Trigger to update updated_at timestamp
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------------------------------------------------------------------------
-- Password Reset Tokens
-- ---------------------------------------------------------------------------
CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  used BOOLEAN DEFAULT FALSE NOT NULL
);
CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);

