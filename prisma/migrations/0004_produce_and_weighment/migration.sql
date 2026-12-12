-- ==============================================================================
-- Migration 0004: Produce Catalogue, Collections & Weighments (produce_)
-- ==============================================================================

CREATE TABLE produce_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_code VARCHAR(32) NOT NULL UNIQUE,
  name_en VARCHAR(150) NOT NULL,
  name_local VARCHAR(150),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_produce_categories_updated_at
  BEFORE UPDATE ON produce_categories
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE produce_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES produce_categories(id) ON DELETE RESTRICT,
  product_code VARCHAR(32) NOT NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name_en VARCHAR(180) NOT NULL,
  name_local VARCHAR(180),
  scientific_name VARCHAR(180),
  standard_unit VARCHAR(16) NOT NULL DEFAULT 'GRAMS' CHECK (standard_unit = 'GRAMS'),
  default_tare_grams BIGINT NOT NULL DEFAULT 0 CHECK (default_tare_grams >= 0),
  allowable_transit_shrinkage_bps INT NOT NULL DEFAULT 150 CHECK (allowable_transit_shrinkage_bps >= 0 AND allowable_transit_shrinkage_bps <= 5000),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_produce_products_category ON produce_products (category_id);

CREATE TRIGGER trg_produce_products_updated_at
  BEFORE UPDATE ON produce_products
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE produce_seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'OPEN', 'CLOSED')),
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_produce_season_dates CHECK (end_date >= start_date)
);

CREATE TRIGGER trg_produce_seasons_updated_at
  BEFORE UPDATE ON produce_seasons
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE produce_collection_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_code VARCHAR(40) NOT NULL UNIQUE,
  centre_id UUID NOT NULL REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  season_id UUID NOT NULL REFERENCES produce_seasons(id) ON DELETE RESTRICT,
  opened_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  closed_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  closed_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'RECONCILED'))
);

CREATE INDEX idx_produce_sessions_centre ON produce_collection_sessions (centre_id, status);

CREATE TABLE produce_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('COLL', 'seq_samagna_collection_code', 6, TRUE),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  session_id UUID NOT NULL REFERENCES produce_collection_sessions(id) ON DELETE RESTRICT,
  centre_id UUID NOT NULL REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE RESTRICT,
  shg_id UUID REFERENCES community_shgs(id) ON DELETE SET NULL,
  assisted_by_rep_id UUID REFERENCES community_representatives(id) ON DELETE SET NULL,
  recorded_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  submission_mode VARCHAR(24) NOT NULL CHECK (submission_mode IN ('DIRECT', 'ASSISTED', 'OFFLINE_SYNCED')),
  status VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('DRAFT', 'SUBMITTED', 'WEIGHED', 'VERIFIED', 'REJECTED')),
  notes TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_produce_collections_collector ON produce_collections (collector_id, submitted_at DESC);
CREATE INDEX idx_produce_collections_centre_status ON produce_collections (centre_id, status);

CREATE TRIGGER trg_produce_collections_updated_at
  BEFORE UPDATE ON produce_collections
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE produce_collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES produce_collections(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  declared_bag_count INT NOT NULL DEFAULT 1 CHECK (declared_bag_count > 0),
  accepted_net_grams BIGINT CHECK (accepted_net_grams IS NULL OR accepted_net_grams > 0),
  preliminary_grade VARCHAR(32),
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING_WEIGHMENT' CHECK (status IN ('PENDING_WEIGHMENT', 'WEIGHED', 'VERIFIED', 'BATCHED', 'REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_produce_collection_items_coll ON produce_collection_items (collection_id);
CREATE INDEX idx_produce_collection_items_prod ON produce_collection_items (product_id, status);

CREATE TRIGGER trg_produce_collection_items_updated_at
  BEFORE UPDATE ON produce_collection_items
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

-- Preserves original weighments and correction history (append-style versioning)
CREATE TABLE produce_weighment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_item_id UUID NOT NULL REFERENCES produce_collection_items(id) ON DELETE RESTRICT,
  centre_id UUID NOT NULL REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  operator_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  supersedes_weighment_id UUID REFERENCES produce_weighment_records(id) ON DELETE RESTRICT,
  gross_weight_grams BIGINT NOT NULL,
  tare_weight_grams BIGINT NOT NULL,
  net_weight_grams BIGINT NOT NULL,
  bag_count INT NOT NULL DEFAULT 1 CHECK (bag_count > 0),
  scale_device_ref VARCHAR(80),
  is_current BOOLEAN NOT NULL DEFAULT TRUE,
  correction_reason TEXT,
  weighed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_weighment_arithmetic CHECK (
    gross_weight_grams > 0
    AND tare_weight_grams >= 0
    AND net_weight_grams > 0
    AND net_weight_grams = gross_weight_grams - tare_weight_grams
  ),
  CONSTRAINT chk_weighment_correction_reason CHECK (
    (supersedes_weighment_id IS NULL) OR (correction_reason IS NOT NULL AND length(trim(correction_reason)) > 0)
  )
);

CREATE UNIQUE INDEX uq_produce_current_weighment
  ON produce_weighment_records (collection_item_id)
  WHERE is_current = TRUE;

CREATE INDEX idx_produce_weighments_centre_time ON produce_weighment_records (centre_id, weighed_at DESC);

CREATE TABLE produce_weighment_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weighment_id UUID NOT NULL REFERENCES produce_weighment_records(id) ON DELETE CASCADE,
  evidence_type VARCHAR(32) NOT NULL CHECK (evidence_type IN ('SCALE_READOUT', 'PRODUCE_PHOTO', 'RECEIPT_SCAN', 'VOICE_NOTE')),
  storage_bucket VARCHAR(120) NOT NULL,
  storage_object_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash CHAR(64) NOT NULL,
  uploaded_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_produce_weighment_evidence_w ON produce_weighment_evidence (weighment_id);
