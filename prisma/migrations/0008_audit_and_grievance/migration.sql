-- ==============================================================================
-- Migration 0008: Audit Trail, AI Audit Engine & Grievances (audit_, grievance_)
-- ==============================================================================

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  actor_role_code VARCHAR(64) NOT NULL,
  portal_code VARCHAR(40) NOT NULL,
  action_type VARCHAR(64) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id UUID,
  previous_state_json JSONB,
  new_state_json JSONB,
  previous_hash CHAR(64),
  event_hash CHAR(64) NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id, occurred_at DESC);
CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_user_id, occurred_at DESC);

CREATE TRIGGER trg_audit_logs_append_only
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION samagna_prevent_mutation();

CREATE TABLE audit_ai_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('AIRPT', 'seq_samagna_ai_report_code', 6, TRUE),
  generated_by_service_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  scope_type VARCHAR(32) NOT NULL,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  findings_count INT NOT NULL DEFAULT 0 CHECK (findings_count >= 0),
  summary_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE audit_ai_findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finding_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('AIFND', 'seq_samagna_ai_finding_code', 6, TRUE),
  report_id UUID NOT NULL REFERENCES audit_ai_reports(id) ON DELETE RESTRICT,
  generated_by_service_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  anomaly_category VARCHAR(48) NOT NULL CHECK (
    anomaly_category IN ('WEIGHMENT_VARIANCE', 'MOISTURE_OUTLIER', 'PAYOUT_DELAY', 'DUPLICATE_PATTERN', 'SHRINKAGE_ANOMALY', 'MARKETPLACE_PRICING_OUTLIER')
  ),
  severity VARCHAR(16) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  source_entity_type VARCHAR(64) NOT NULL,
  source_entity_id UUID NOT NULL,
  reason_summary TEXT NOT NULL,
  confidence_bps INT NOT NULL CHECK (confidence_bps >= 0 AND confidence_bps <= 10000),
  status VARCHAR(32) NOT NULL DEFAULT 'OPEN_FOR_HUMAN_REVIEW' CHECK (
    status IN ('OPEN_FOR_HUMAN_REVIEW', 'UNDER_REVIEW', 'CONFIRMED_ISSUE', 'DISMISSED_FALSE_POSITIVE', 'ESCALATED')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_audit_ai_findings_status ON audit_ai_findings (status, severity, created_at DESC);

CREATE TRIGGER trg_audit_ai_findings_updated_at
  BEFORE UPDATE ON audit_ai_findings
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

-- Ensure AI findings are generated strictly by AI_AUDIT_ENGINE service identity
CREATE OR REPLACE FUNCTION samagna_enforce_ai_service_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_role_code VARCHAR(64);
  v_identity_type VARCHAR(16);
BEGIN
  SELECT u.identity_type, r.role_code
  INTO v_identity_type, v_role_code
  FROM iam_users u
  JOIN iam_user_role_assignments ura ON ura.user_id = u.id AND ura.is_active = TRUE
  JOIN iam_roles r ON r.id = ura.role_id
  WHERE u.id = NEW.generated_by_service_user_id;

  IF v_identity_type IS DISTINCT FROM 'SERVICE' OR v_role_code IS DISTINCT FROM 'AI_AUDIT_ENGINE' THEN
    RAISE EXCEPTION 'Only the non-human AI_AUDIT_ENGINE service identity may create AI audit reports/findings.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_ai_reports_service_only
  BEFORE INSERT ON audit_ai_reports
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_ai_service_identity();

CREATE TRIGGER trg_audit_ai_findings_service_only
  BEFORE INSERT ON audit_ai_findings
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_ai_service_identity();

CREATE TABLE audit_ai_finding_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finding_id UUID NOT NULL REFERENCES audit_ai_findings(id) ON DELETE CASCADE,
  evidence_kind VARCHAR(48) NOT NULL,
  source_table VARCHAR(64) NOT NULL,
  source_record_id UUID NOT NULL,
  metric_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE audit_verification_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finding_id UUID REFERENCES audit_ai_findings(id) ON DELETE SET NULL,
  assigned_to_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  assigned_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  task_type VARCHAR(40) NOT NULL,
  priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  due_at TIMESTAMPTZ,
  status VARCHAR(24) NOT NULL DEFAULT 'ASSIGNED' CHECK (status IN ('ASSIGNED', 'IN_REVIEW', 'DECIDED', 'CLOSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_audit_verification_tasks_updated_at
  BEFORE UPDATE ON audit_verification_tasks
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE audit_verification_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL UNIQUE REFERENCES audit_verification_tasks(id) ON DELETE RESTRICT,
  decided_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  outcome VARCHAR(32) NOT NULL CHECK (
    outcome IN ('VALIDATED_NO_ACTION', 'CORRECTION_REQUIRED', 'ESCALATE_GRIEVANCE', 'HOLD_SETTLEMENT')
  ),
  rationale TEXT NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

-- AI_AUDIT_ENGINE cannot make human verification decisions
CREATE OR REPLACE FUNCTION samagna_enforce_human_auditor_decision()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_identity_type VARCHAR(16);
BEGIN
  SELECT identity_type INTO v_identity_type FROM iam_users WHERE id = NEW.decided_by_user_id;
  IF v_identity_type <> 'HUMAN' THEN
    RAISE EXCEPTION 'Human review is mandatory; non-human service identities cannot issue verification decisions.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_human_decision_only
  BEFORE INSERT ON audit_verification_decisions
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_human_auditor_decision();

CREATE TABLE audit_correction_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_task_id UUID REFERENCES audit_verification_tasks(id) ON DELETE SET NULL,
  target_table VARCHAR(64) NOT NULL,
  target_record_id UUID NOT NULL,
  field_name VARCHAR(64) NOT NULL,
  original_value_json JSONB NOT NULL,
  proposed_value_json JSONB NOT NULL,
  reason TEXT NOT NULL,
  requested_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE audit_correction_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  correction_request_id UUID NOT NULL UNIQUE REFERENCES audit_correction_requests(id) ON DELETE RESTRICT,
  approved_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  decision VARCHAR(20) NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
  remarks TEXT NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE OR REPLACE FUNCTION samagna_enforce_correction_maker_checker()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_requester UUID;
  v_identity_type VARCHAR(16);
BEGIN
  SELECT requested_by_user_id INTO v_requester FROM audit_correction_requests WHERE id = NEW.correction_request_id;
  SELECT identity_type INTO v_identity_type FROM iam_users WHERE id = NEW.approved_by_user_id;
  IF NEW.approved_by_user_id = v_requester THEN
    RAISE EXCEPTION 'Maker-checker violation: requester cannot approve their own correction request.';
  END IF;
  IF v_identity_type <> 'HUMAN' THEN
    RAISE EXCEPTION 'Only human officers may approve correction requests.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_correction_maker_checker
  BEFORE INSERT ON audit_correction_approvals
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_correction_maker_checker();

-- Grievance Management
CREATE TABLE grievance_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  sla_hours INT NOT NULL DEFAULT 72 CHECK (sla_hours > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE grievance_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('GRV', 'seq_samagna_grievance_code', 6, TRUE),
  category_id UUID NOT NULL REFERENCES grievance_categories(id) ON DELETE RESTRICT,
  submitted_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  collector_id UUID REFERENCES community_collectors(id) ON DELETE SET NULL,
  district_id UUID REFERENCES geo_districts(id) ON DELETE SET NULL,
  against_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  subject_entity_type VARCHAR(64),
  subject_entity_id UUID,
  is_confidential BOOLEAN NOT NULL DEFAULT TRUE,
  summary TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED' CHECK (
    status IN ('SUBMITTED', 'ASSIGNED', 'INVESTIGATING', 'RESOLVED', 'APPEALED', 'CLOSED')
  ),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_grievance_cases_status ON grievance_cases (status, submitted_at DESC);

CREATE TRIGGER trg_grievance_cases_updated_at
  BEFORE UPDATE ON grievance_cases
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE grievance_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id UUID NOT NULL REFERENCES grievance_cases(id) ON DELETE CASCADE,
  evidence_type VARCHAR(32) NOT NULL,
  storage_bucket VARCHAR(120) NOT NULL,
  storage_object_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash CHAR(64) NOT NULL,
  uploaded_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE grievance_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id UUID NOT NULL REFERENCES grievance_cases(id) ON DELETE CASCADE,
  officer_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  assigned_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE grievance_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id UUID NOT NULL REFERENCES grievance_cases(id) ON DELETE CASCADE,
  officer_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  investigation_notes TEXT NOT NULL,
  verified_facts_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE grievance_resolutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id UUID NOT NULL REFERENCES grievance_cases(id) ON DELETE RESTRICT,
  resolved_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  resolution_type VARCHAR(32) NOT NULL,
  resolution_summary TEXT NOT NULL,
  remedial_action_ref VARCHAR(120),
  resolved_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

-- Enforce grievance independence: block submitter, accused user, SUPER_ADMIN & SERVICE
CREATE OR REPLACE FUNCTION samagna_enforce_grievance_independence()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_submitter UUID;
  v_against UUID;
  v_actor UUID;
  v_identity_type VARCHAR(16);
  v_can_resolve BOOLEAN;
  v_is_tech_only BOOLEAN;
BEGIN
  IF TG_TABLE_NAME = 'grievance_assignments' THEN
    v_actor := NEW.officer_user_id;
  ELSE
    v_actor := NEW.resolved_by_user_id;
  END IF;

  SELECT submitted_by_user_id, against_user_id INTO v_submitter, v_against FROM grievance_cases WHERE id = NEW.grievance_id;

  IF v_actor = v_submitter OR v_actor = v_against THEN
    RAISE EXCEPTION 'Conflict of interest: submitter or subject user cannot be assigned or resolve this grievance.';
  END IF;

  SELECT u.identity_type, COALESCE(r.can_resolve_grievance, FALSE), COALESCE(r.is_tech_admin_only, FALSE)
  INTO v_identity_type, v_can_resolve, v_is_tech_only
  FROM iam_users u
  LEFT JOIN iam_user_role_assignments ura ON ura.user_id = u.id AND ura.is_active = TRUE
  LEFT JOIN iam_roles r ON r.id = ura.role_id
  WHERE u.id = v_actor;

  IF v_identity_type = 'SERVICE' OR v_is_tech_only = TRUE OR v_can_resolve = FALSE THEN
    RAISE EXCEPTION 'User % lacks grievance resolution authority (SUPER_ADMIN/SERVICE blocked).', v_actor;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_grievance_assignment_independence
  BEFORE INSERT ON grievance_assignments
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_grievance_independence();

CREATE TRIGGER trg_grievance_resolution_independence
  BEFORE INSERT ON grievance_resolutions
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_grievance_independence();

CREATE TABLE grievance_appeals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id UUID NOT NULL REFERENCES grievance_cases(id) ON DELETE RESTRICT,
  resolution_id UUID NOT NULL REFERENCES grievance_resolutions(id) ON DELETE RESTRICT,
  appealed_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  appeal_reason TEXT NOT NULL,
  reviewed_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  outcome VARCHAR(32),
  status VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED', 'UNDER_REVIEW', 'UPHELD', 'OVERTURNED')),
  appealed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  decided_at TIMESTAMPTZ
);
