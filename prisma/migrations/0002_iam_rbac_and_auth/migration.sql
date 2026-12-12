-- ==============================================================================
-- Migration 0002: Identity, Access Management & Auth.js Integration (iam_)
-- ==============================================================================

CREATE TABLE iam_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('USR', 'seq_samagna_user_code', 6, TRUE),
  identity_type VARCHAR(16) NOT NULL CHECK (identity_type IN ('HUMAN', 'SERVICE')),
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) UNIQUE,
  email_verified TIMESTAMPTZ,
  phone_e164 VARCHAR(20),
  password_hash TEXT,
  full_name VARCHAR(200) NOT NULL,
  full_name_local VARCHAR(200),
  preferred_locale VARCHAR(8) NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'or')),
  account_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
  can_interactive_login BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_iam_service_no_login CHECK (
    (identity_type = 'SERVICE' AND can_interactive_login = FALSE AND password_hash IS NULL)
    OR (identity_type = 'HUMAN')
  )
);

CREATE TRIGGER trg_iam_users_updated_at
  BEFORE UPDATE ON iam_users
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE iam_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_code VARCHAR(64) NOT NULL UNIQUE,
  display_name VARCHAR(150) NOT NULL,
  description TEXT,
  identity_kind VARCHAR(16) NOT NULL CHECK (identity_kind IN ('HUMAN', 'SERVICE')),
  portal_access_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_tech_admin_only BOOLEAN NOT NULL DEFAULT FALSE,
  can_approve_finance BOOLEAN NOT NULL DEFAULT FALSE,
  can_resolve_grievance BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_super_admin_tech_only CHECK (
    (role_code = 'SUPER_ADMIN' AND is_tech_admin_only = TRUE AND can_approve_finance = FALSE AND can_resolve_grievance = FALSE)
    OR (role_code <> 'SUPER_ADMIN')
  ),
  CONSTRAINT chk_service_role_restrictions CHECK (
    (identity_kind = 'SERVICE' AND can_approve_finance = FALSE AND can_resolve_grievance = FALSE)
    OR (identity_kind = 'HUMAN')
  )
);

CREATE TRIGGER trg_iam_roles_updated_at
  BEFORE UPDATE ON iam_roles
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE iam_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_code VARCHAR(100) NOT NULL UNIQUE,
  module VARCHAR(48) NOT NULL,
  description TEXT NOT NULL,
  is_sensitive_dual_control BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE iam_role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES iam_roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES iam_permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_iam_role_permission UNIQUE (role_id, permission_id)
);

CREATE TABLE iam_user_role_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES iam_roles(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  valid_to TIMESTAMPTZ,
  assignment_reason TEXT NOT NULL,
  assigned_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  previous_assignment_id UUID REFERENCES iam_user_role_assignments(id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  revoked_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_assignment_dates CHECK (valid_to IS NULL OR valid_to > valid_from),
  CONSTRAINT chk_revocation_consistency CHECK (
    (is_active = TRUE AND revoked_at IS NULL)
    OR (is_active = FALSE)
  )
);

-- Enforce strictly ONE active role per user while allowing multiple historical rows
CREATE UNIQUE INDEX uq_iam_active_role_per_user
  ON iam_user_role_assignments (user_id)
  WHERE is_active = TRUE;

CREATE INDEX idx_iam_role_assignments_role ON iam_user_role_assignments (role_id, is_active);

CREATE TRIGGER trg_iam_role_assignments_updated_at
  BEFORE UPDATE ON iam_user_role_assignments
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

-- Ensure HUMAN users only receive HUMAN roles and SERVICE users only receive SERVICE roles
CREATE OR REPLACE FUNCTION samagna_validate_role_assignment_kind()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_user_type VARCHAR(16);
  v_role_kind VARCHAR(16);
BEGIN
  SELECT identity_type INTO v_user_type FROM iam_users WHERE id = NEW.user_id;
  SELECT identity_kind INTO v_role_kind FROM iam_roles WHERE id = NEW.role_id;
  IF v_user_type IS DISTINCT FROM v_role_kind THEN
    RAISE EXCEPTION 'User identity_type (%) must match role identity_kind (%).', v_user_type, v_role_kind;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_iam_validate_role_assignment_kind
  BEFORE INSERT OR UPDATE ON iam_user_role_assignments
  FOR EACH ROW EXECUTE FUNCTION samagna_validate_role_assignment_kind();

CREATE TABLE iam_user_assignment_scopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES iam_user_role_assignments(id) ON DELETE CASCADE,
  scope_type VARCHAR(32) NOT NULL CHECK (
    scope_type IN ('STATE', 'DISTRICT', 'BLOCK', 'COMMUNITY', 'COLLECTION_CENTRE', 'WAREHOUSE', 'SHG', 'SELLER', 'ORGANISATION')
  ),
  scope_entity_id UUID NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  valid_to TIMESTAMPTZ,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_iam_assignment_scope UNIQUE (assignment_id, scope_type, scope_entity_id)
);

CREATE INDEX idx_iam_scopes_entity ON iam_user_assignment_scopes (scope_type, scope_entity_id) WHERE is_active = TRUE;

-- Auth.js standard adapter tables
CREATE TABLE iam_auth_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  type VARCHAR(64) NOT NULL,
  provider VARCHAR(64) NOT NULL,
  provider_account_id VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type VARCHAR(64),
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_iam_auth_provider_account UNIQUE (provider, provider_account_id)
);

CREATE TABLE iam_auth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token VARCHAR(255) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  ip_hash VARCHAR(128),
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_iam_auth_sessions_user ON iam_auth_sessions (user_id);

CREATE TABLE iam_auth_verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (identifier, token)
);

CREATE TABLE iam_user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  channel VARCHAR(24) NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP', 'SMS', 'EMAIL')),
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  entity_type VARCHAR(64),
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_iam_notifications_unread ON iam_user_notifications (user_id, is_read, created_at DESC);

CREATE TABLE iam_login_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  attempted_identifier VARCHAR(255) NOT NULL,
  event_type VARCHAR(40) NOT NULL CHECK (
    event_type IN ('LOGIN_SUCCESS', 'LOGIN_FAILED', 'SUSPENDED_BLOCKED', 'DEACTIVATED_BLOCKED', 'SERVICE_LOGIN_DENIED', 'LOGOUT', 'SESSION_REVOKED')
  ),
  ip_hash VARCHAR(128),
  user_agent TEXT,
  failure_reason TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_iam_login_events_user_time ON iam_login_audit_events (user_id, occurred_at DESC);

CREATE TRIGGER trg_iam_login_audit_append_only
  BEFORE UPDATE OR DELETE ON iam_login_audit_events
  FOR EACH ROW EXECUTE FUNCTION samagna_prevent_mutation();
