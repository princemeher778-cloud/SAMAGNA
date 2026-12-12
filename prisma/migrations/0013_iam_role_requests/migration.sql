-- ==============================================================================
-- Migration 0013: Persistent Onboarding Role Requests (iam_role_requests)
-- Backward-compatible additive migration for Phase 2 RBAC & governance.
-- ==============================================================================

CREATE TABLE iam_role_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code VARCHAR(32) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  requested_role_id UUID NOT NULL REFERENCES iam_roles(id) ON DELETE RESTRICT,
  requested_scope_type VARCHAR(32) NOT NULL CHECK (
    requested_scope_type IN ('STATE', 'DISTRICT', 'BLOCK', 'COMMUNITY', 'COLLECTION_CENTRE', 'WAREHOUSE', 'SHG', 'SELLER', 'ORGANISATION')
  ),
  requested_scope_entity_id UUID,
  community_category VARCHAR(64),
  organisation_name VARCHAR(200),
  justification TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('PENDING', 'APPROVED', 'REJECTED', 'ADDITIONAL_INFO_REQUIRED', 'CANCELLED')
  ),
  reviewed_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  reviewer_notes TEXT,
  resulting_assignment_id UUID REFERENCES iam_user_role_assignments(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_role_request_not_self_reviewed CHECK (
    reviewed_by_user_id IS NULL OR reviewed_by_user_id <> user_id
  )
);

-- Prevent duplicate pending requests for the same user and role
CREATE UNIQUE INDEX uq_iam_pending_role_request_per_user_role
  ON iam_role_requests (user_id, requested_role_id)
  WHERE status = 'PENDING';

CREATE INDEX idx_iam_role_requests_status_created
  ON iam_role_requests (status, created_at DESC);

CREATE INDEX idx_iam_role_requests_user
  ON iam_role_requests (user_id, created_at DESC);

CREATE TRIGGER trg_iam_role_requests_updated_at
  BEFORE UPDATE ON iam_role_requests
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

ALTER TABLE public.iam_role_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.iam_role_requests FROM anon, authenticated;
