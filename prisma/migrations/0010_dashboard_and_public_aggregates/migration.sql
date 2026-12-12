-- ==============================================================================
-- Migration 0010: Dashboard Configurations & K-Anonymised Public Snapshots (dashboard_)
-- ==============================================================================

CREATE TABLE dashboard_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_order INT NOT NULL UNIQUE CHECK (portal_order >= 1),
  portal_code VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_dashboard_configurations_updated_at
  BEFORE UPDATE ON dashboard_configurations
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

-- Deterministic portal metadata (exact approved 5-portal order + Supply Chain Monitor)
INSERT INTO dashboard_configurations (portal_order, portal_code, title, description, is_public, is_active)
VALUES
  (1, 'PUBLIC_TRANSPARENCY', 'Public Transparency Dashboard', 'K-anonymised public overview of MFP procurement and conservation metrics.', TRUE, TRUE),
  (2, 'COMMUNITY', 'Community Portal', 'Collector, SHG, and authorised community representative portal.', FALSE, TRUE),
  (3, 'OPERATIONS', 'Operations Portal', 'Collection centre intake, weighment, quality, logistics, and warehouse operations.', FALSE, TRUE),
  (4, 'AI_AUDIT_ADMIN', 'AI Audit & Administration Portal', 'AI audit findings, human verification, grievance oversight, and technology admin.', FALSE, TRUE),
  (5, 'MARKETPLACE', 'SAMAGNA E-commerce Marketplace', 'Verified SHG/FPO commercial marketplace and B2B/B2C ordering.', FALSE, TRUE),
  (6, 'SUPPLY_CHAIN_MONITOR', 'Central Supply Chain Monitor', 'Real-time cross-stage traceability monitor for authorised users.', FALSE, TRUE)
ON CONFLICT (portal_code) DO NOTHING;

CREATE TABLE dashboard_user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES iam_users(id) ON DELETE CASCADE,
  default_portal_code VARCHAR(40) REFERENCES dashboard_configurations(portal_code) ON DELETE SET NULL,
  widget_layout_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  notification_prefs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_dashboard_user_preferences_updated_at
  BEFORE UPDATE ON dashboard_user_preferences
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE dashboard_filter_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  portal_code VARCHAR(40) NOT NULL REFERENCES dashboard_configurations(portal_code) ON DELETE CASCADE,
  preset_name VARCHAR(120) NOT NULL,
  filter_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_dashboard_user_preset UNIQUE (user_id, portal_code, preset_name)
);

CREATE TABLE dashboard_public_aggregate_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('SNAP', 'seq_samagna_snapshot_code', 6, TRUE),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  district_id UUID REFERENCES geo_districts(id) ON DELETE RESTRICT,
  product_id UUID REFERENCES produce_products(id) ON DELETE RESTRICT,
  k_anonymity_threshold INT NOT NULL DEFAULT 5 CHECK (k_anonymity_threshold >= 5),
  distinct_collectors_bucket_count INT NOT NULL CHECK (distinct_collectors_bucket_count >= 0),
  is_suppressed_small_group BOOLEAN GENERATED ALWAYS AS (distinct_collectors_bucket_count < k_anonymity_threshold) STORED,
  total_produce_grams BIGINT,
  active_batches_count INT NOT NULL DEFAULT 0 CHECK (active_batches_count >= 0),
  total_entitlements_paise BIGINT,
  total_paid_paise BIGINT,
  conservation_indicator_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_snapshot_period CHECK (period_end >= period_start),
  CONSTRAINT chk_snapshot_suppression_guard CHECK (
    (distinct_collectors_bucket_count < k_anonymity_threshold AND total_produce_grams IS NULL AND total_entitlements_paise IS NULL AND total_paid_paise IS NULL)
    OR (distinct_collectors_bucket_count >= k_anonymity_threshold)
  )
);

CREATE INDEX idx_dashboard_public_snapshots_period ON dashboard_public_aggregate_snapshots (period_end DESC, district_id);
