-- ==============================================================================
-- Migration 0005: Batches, QR Traceability & Quality Inspections (produce_, quality_)
-- ==============================================================================

CREATE TABLE produce_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('BATCH', 'seq_samagna_batch_code', 6, TRUE),
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  season_id UUID NOT NULL REFERENCES produce_seasons(id) ON DELETE RESTRICT,
  centre_id UUID NOT NULL REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  shg_id UUID REFERENCES community_shgs(id) ON DELETE SET NULL,
  destination_warehouse_id UUID REFERENCES geo_warehouses(id) ON DELETE SET NULL,
  total_net_grams BIGINT NOT NULL CHECK (total_net_grams > 0),
  total_bags INT NOT NULL CHECK (total_bags > 0),
  status VARCHAR(32) NOT NULL DEFAULT 'AGGREGATING' CHECK (
    status IN ('AGGREGATING', 'READY_FOR_QC', 'QC_PASSED', 'QC_REJECTED', 'IN_TRANSIT', 'RECEIVED_AT_WAREHOUSE', 'QUARANTINED', 'STOCKED')
  ),
  created_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_produce_batches_centre_status ON produce_batches (centre_id, status);
CREATE INDEX idx_produce_batches_warehouse ON produce_batches (destination_warehouse_id, status);

CREATE TRIGGER trg_produce_batches_updated_at
  BEFORE UPDATE ON produce_batches
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE produce_batch_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES produce_batches(id) ON DELETE RESTRICT,
  collection_item_id UUID NOT NULL REFERENCES produce_collection_items(id) ON DELETE RESTRICT,
  allocated_grams BIGINT NOT NULL CHECK (allocated_grams > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_produce_batch_collection_item UNIQUE (batch_id, collection_item_id)
);

CREATE INDEX idx_produce_batch_items_coll_item ON produce_batch_items (collection_item_id);

-- Immutable QR code binding: cannot silently reassign a QR token to another batch
CREATE TABLE produce_batch_qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES produce_batches(id) ON DELETE RESTRICT,
  qr_payload_token VARCHAR(160) NOT NULL UNIQUE,
  qr_version INT NOT NULL DEFAULT 1 CHECK (qr_version > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED')),
  issued_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT
);

CREATE UNIQUE INDEX uq_produce_active_qr_per_batch
  ON produce_batch_qr_codes (batch_id)
  WHERE status = 'ACTIVE';

CREATE OR REPLACE FUNCTION samagna_lock_qr_batch_binding()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.batch_id IS DISTINCT FROM OLD.batch_id OR NEW.qr_payload_token IS DISTINCT FROM OLD.qr_payload_token THEN
    RAISE EXCEPTION 'QR code binding (batch_id / qr_payload_token) is immutable and cannot be reassigned.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_produce_qr_immutable_binding
  BEFORE UPDATE ON produce_batch_qr_codes
  FOR EACH ROW EXECUTE FUNCTION samagna_lock_qr_batch_binding();

-- Quality & Moisture Management (product-specific thresholds)
CREATE TABLE quality_standards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  standard_code VARCHAR(48) NOT NULL UNIQUE,
  grade_code VARCHAR(32) NOT NULL,
  max_moisture_bps INT NOT NULL CHECK (max_moisture_bps > 0 AND max_moisture_bps <= 10000),
  max_foreign_matter_bps INT NOT NULL DEFAULT 200 CHECK (max_foreign_matter_bps >= 0 AND max_foreign_matter_bps <= 10000),
  min_sound_kernel_bps INT CHECK (min_sound_kernel_bps IS NULL OR (min_sound_kernel_bps >= 0 AND min_sound_kernel_bps <= 10000)),
  effective_from TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  effective_to TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_quality_standards_product ON quality_standards (product_id, is_active);

CREATE TRIGGER trg_quality_standards_updated_at
  BEFORE UPDATE ON quality_standards
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE quality_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('QC', 'seq_samagna_inspection_code', 6, TRUE),
  batch_id UUID NOT NULL REFERENCES produce_batches(id) ON DELETE RESTRICT,
  standard_id UUID NOT NULL REFERENCES quality_standards(id) ON DELETE RESTRICT,
  inspector_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  centre_id UUID REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  warehouse_id UUID REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  inspection_stage VARCHAR(32) NOT NULL CHECK (inspection_stage IN ('CENTRE_INTAKE', 'PRE_DISPATCH', 'WAREHOUSE_ARRIVAL', 'PERIODIC_STORAGE')),
  overall_grade VARCHAR(32),
  status VARCHAR(24) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'PASSED', 'CONDITIONAL', 'REJECTED')),
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_quality_location_present CHECK (centre_id IS NOT NULL OR warehouse_id IS NOT NULL)
);

CREATE INDEX idx_quality_inspections_batch ON quality_inspections (batch_id, inspected_at DESC);

CREATE TRIGGER trg_quality_inspections_updated_at
  BEFORE UPDATE ON quality_inspections
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE quality_moisture_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID NOT NULL REFERENCES quality_inspections(id) ON DELETE CASCADE,
  sample_number INT NOT NULL CHECK (sample_number > 0),
  moisture_bps INT NOT NULL CHECK (moisture_bps >= 0 AND moisture_bps <= 10000),
  measurement_unit VARCHAR(32) NOT NULL DEFAULT 'BASIS_POINTS_PERCENT',
  instrument_ref VARCHAR(100),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_quality_moisture_sample UNIQUE (inspection_id, sample_number)
);

CREATE TABLE quality_inspection_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID NOT NULL REFERENCES quality_inspections(id) ON DELETE CASCADE,
  parameter_name VARCHAR(100) NOT NULL,
  measured_value VARCHAR(80) NOT NULL,
  unit VARCHAR(32) NOT NULL,
  passed BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE quality_inspection_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID NOT NULL REFERENCES quality_inspections(id) ON DELETE CASCADE,
  evidence_type VARCHAR(32) NOT NULL CHECK (evidence_type IN ('MOISTURE_METER_PHOTO', 'SAMPLE_PHOTO', 'LAB_REPORT')),
  storage_bucket VARCHAR(120) NOT NULL,
  storage_object_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash CHAR(64) NOT NULL,
  uploaded_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE quality_verification_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID NOT NULL UNIQUE REFERENCES quality_inspections(id) ON DELETE CASCADE,
  decided_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  decision VARCHAR(24) NOT NULL CHECK (decision IN ('APPROVED', 'QUARANTINED', 'REJECTED')),
  rejection_reason TEXT,
  notes TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_quality_rejection_reason CHECK (
    (decision IN ('QUARANTINED', 'REJECTED') AND rejection_reason IS NOT NULL AND length(trim(rejection_reason)) > 0)
    OR (decision = 'APPROVED')
  )
);
