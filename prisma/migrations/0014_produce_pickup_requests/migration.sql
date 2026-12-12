-- ==============================================================================
-- Migration 0014: Persistent Collector Pickup Requests (produce_pickup_requests)
-- Backward-compatible additive migration for Phase 3A Collector-to-Collection.
-- Note: A pickup request is NOT a physical collection or batch.
-- ==============================================================================

CREATE TABLE produce_pickup_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code VARCHAR(32) NOT NULL UNIQUE,
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE RESTRICT,
  submitted_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  community_id UUID NOT NULL REFERENCES geo_communities(id) ON DELETE RESTRICT,
  centre_id UUID NOT NULL REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  requested_quantity_grams BIGINT NOT NULL CHECK (requested_quantity_grams > 0),
  preferred_pickup_date DATE NOT NULL,
  preferred_window VARCHAR(32) NOT NULL DEFAULT 'ANYTIME' CHECK (
    preferred_window IN ('MORNING', 'AFTERNOON', 'ANYTIME')
  ),
  notes TEXT,
  photo_storage_path TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED' CHECK (
    status IN (
      'DRAFT',
      'SUBMITTED',
      'ACKNOWLEDGED',
      'SCHEDULED',
      'PICKUP_ASSIGNED',
      'COLLECTED',
      'WEIGHMENT_PENDING',
      'ACCEPTED',
      'REJECTED',
      'CANCELLED'
    )
  ),
  assigned_staff_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  scheduled_for TIMESTAMPTZ,
  arrived_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancelled_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  cancellation_reason TEXT,
  linked_collection_id UUID REFERENCES produce_collections(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_pickup_requests_collector_created
  ON produce_pickup_requests (collector_id, created_at DESC);

CREATE INDEX idx_pickup_requests_community_status
  ON produce_pickup_requests (community_id, status, created_at DESC);

CREATE INDEX idx_pickup_requests_centre_status
  ON produce_pickup_requests (centre_id, status, preferred_pickup_date);

CREATE TRIGGER trg_produce_pickup_requests_updated_at
  BEFORE UPDATE ON produce_pickup_requests
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

ALTER TABLE public.produce_pickup_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.produce_pickup_requests FROM anon, authenticated;
