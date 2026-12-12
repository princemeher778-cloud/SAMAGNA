-- ==============================================================================
-- Migration 0006: Logistics, Custody & Warehouse Inventory (logistics_, warehouse_)
-- ==============================================================================

CREATE TABLE logistics_operators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_code VARCHAR(32) NOT NULL UNIQUE,
  organisation_id UUID REFERENCES geo_organisations(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  carrier_type VARCHAR(40) NOT NULL CHECK (carrier_type IN ('STATE_COOP_FLEET', 'SHG_TRANSPORT', 'REGISTERED_COMMERCIAL', 'THIRD_PARTY_LOGISTICS')),
  registration_number VARCHAR(100) NOT NULL,
  verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_logistics_operators_updated_at
  BEFORE UPDATE ON logistics_operators
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE logistics_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID NOT NULL REFERENCES logistics_operators(id) ON DELETE RESTRICT,
  registration_plate VARCHAR(32) NOT NULL UNIQUE,
  vehicle_type VARCHAR(64) NOT NULL,
  capacity_grams BIGINT NOT NULL CHECK (capacity_grams > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_logistics_vehicles_updated_at
  BEFORE UPDATE ON logistics_vehicles
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE logistics_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('SHIP', 'seq_samagna_shipment_code', 6, TRUE),
  operator_id UUID NOT NULL REFERENCES logistics_operators(id) ON DELETE RESTRICT,
  vehicle_id UUID NOT NULL REFERENCES logistics_vehicles(id) ON DELETE RESTRICT,
  origin_centre_id UUID REFERENCES geo_collection_centres(id) ON DELETE RESTRICT,
  origin_warehouse_id UUID REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  destination_warehouse_id UUID REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  destination_address TEXT,
  waybill_number VARCHAR(80),
  seal_tag_ref VARCHAR(120) NOT NULL,
  dispatched_gross_grams BIGINT NOT NULL CHECK (dispatched_gross_grams > 0),
  dispatched_net_grams BIGINT NOT NULL CHECK (dispatched_net_grams > 0),
  received_net_grams BIGINT CHECK (received_net_grams IS NULL OR received_net_grams >= 0),
  dispatched_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  received_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'CREATED' CHECK (
    status IN ('CREATED', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'DELIVERED_DISCREPANCY', 'CANCELLED')
  ),
  dispatched_at TIMESTAMPTZ,
  estimated_arrival_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_shipment_origin CHECK (origin_centre_id IS NOT NULL OR origin_warehouse_id IS NOT NULL),
  CONSTRAINT chk_shipment_destination CHECK (destination_warehouse_id IS NOT NULL OR destination_address IS NOT NULL)
);

CREATE INDEX idx_logistics_shipments_status ON logistics_shipments (status, dispatched_at DESC);
CREATE INDEX idx_logistics_shipments_dest_wh ON logistics_shipments (destination_warehouse_id, status);

CREATE TRIGGER trg_logistics_shipments_updated_at
  BEFORE UPDATE ON logistics_shipments
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE logistics_shipment_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES logistics_shipments(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL REFERENCES produce_batches(id) ON DELETE RESTRICT,
  dispatched_grams BIGINT NOT NULL CHECK (dispatched_grams > 0),
  received_grams BIGINT CHECK (received_grams IS NULL OR received_grams >= 0),
  variance_grams BIGINT,
  CONSTRAINT uq_logistics_shipment_batch UNIQUE (shipment_id, batch_id)
);

CREATE INDEX idx_logistics_shipment_items_batch ON logistics_shipment_items (batch_id);

CREATE TABLE logistics_custody_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES logistics_shipments(id) ON DELETE CASCADE,
  from_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  to_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  transfer_stage VARCHAR(40) NOT NULL CHECK (
    transfer_stage IN ('CENTRE_TO_CARRIER', 'CARRIER_TO_WAREHOUSE', 'WAREHOUSE_TO_CARRIER', 'CARRIER_TO_BUYER')
  ),
  seal_intact BOOLEAN NOT NULL DEFAULT TRUE,
  tarpaulin_secured BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  transferred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_custody_distinct_parties CHECK (from_user_id <> to_user_id)
);

CREATE INDEX idx_logistics_custody_shipment ON logistics_custody_transfers (shipment_id, transferred_at);

CREATE TABLE logistics_transit_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES logistics_shipments(id) ON DELETE CASCADE,
  inspector_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  checkpoint_name VARCHAR(150) NOT NULL,
  observed_temp_tenths_c INT,
  observed_moisture_bps INT,
  discrepancy_type VARCHAR(32) NOT NULL DEFAULT 'NONE' CHECK (
    discrepancy_type IN ('NONE', 'DELAY', 'EN_ROUTE_DAMAGE', 'SEAL_TAMPERED', 'WEIGHT_VARIANCE', 'WEATHER')
  ),
  damage_grams BIGINT NOT NULL DEFAULT 0 CHECK (damage_grams >= 0),
  notes TEXT,
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE logistics_tracking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES logistics_shipments(id) ON DELETE CASCADE,
  recorded_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  event_type VARCHAR(48) NOT NULL,
  location_label VARCHAR(200) NOT NULL,
  notes TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_logistics_tracking_shipment ON logistics_tracking_events (shipment_id, occurred_at);

CREATE TABLE logistics_transport_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES logistics_shipments(id) ON DELETE CASCADE,
  evidence_type VARCHAR(32) NOT NULL CHECK (evidence_type IN ('WAYBILL_SCAN', 'SEAL_PHOTO', 'DAMAGE_PHOTO', 'POD_SIGNATURE')),
  storage_bucket VARCHAR(120) NOT NULL,
  storage_object_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash CHAR(64) NOT NULL,
  uploaded_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

-- Warehouse & Inventory
CREATE TABLE warehouse_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('RCPT', 'seq_samagna_receipt_code', 6, TRUE),
  warehouse_id UUID NOT NULL REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  shipment_id UUID NOT NULL UNIQUE REFERENCES logistics_shipments(id) ON DELETE RESTRICT,
  received_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  arrival_gross_grams BIGINT NOT NULL,
  arrival_tare_grams BIGINT NOT NULL,
  arrival_net_grams BIGINT NOT NULL,
  allowable_shrinkage_grams BIGINT NOT NULL DEFAULT 0 CHECK (allowable_shrinkage_grams >= 0),
  unexplained_variance_grams BIGINT NOT NULL DEFAULT 0,
  quarantine_triggered BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_wh_receipt_arithmetic CHECK (
    arrival_gross_grams > 0
    AND arrival_tare_grams >= 0
    AND arrival_net_grams >= 0
    AND arrival_net_grams = arrival_gross_grams - arrival_tare_grams
  )
);

CREATE TABLE warehouse_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  batch_id UUID NOT NULL REFERENCES produce_batches(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  storage_bay_code VARCHAR(48),
  grade_code VARCHAR(32) NOT NULL,
  on_hand_grams BIGINT NOT NULL DEFAULT 0,
  allocated_grams BIGINT NOT NULL DEFAULT 0,
  reserved_grams BIGINT NOT NULL DEFAULT 0,
  available_grams BIGINT GENERATED ALWAYS AS (on_hand_grams - allocated_grams - reserved_grams) STORED,
  status VARCHAR(24) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'QUARANTINED', 'DEPLETED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_warehouse_inventory_batch UNIQUE (warehouse_id, batch_id),
  CONSTRAINT chk_warehouse_non_negative_stock CHECK (
    on_hand_grams >= 0
    AND allocated_grams >= 0
    AND reserved_grams >= 0
    AND (allocated_grams + reserved_grams) <= on_hand_grams
  )
);

CREATE INDEX idx_warehouse_inventory_wh_prod ON warehouse_inventory (warehouse_id, product_id, status);

CREATE TRIGGER trg_warehouse_inventory_updated_at
  BEFORE UPDATE ON warehouse_inventory
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE warehouse_inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  inventory_id UUID NOT NULL REFERENCES warehouse_inventory(id) ON DELETE RESTRICT,
  movement_type VARCHAR(32) NOT NULL CHECK (
    movement_type IN ('INWARD_RECEIPT', 'ALLOCATE_MSP', 'ALLOCATE_MARKETPLACE', 'RESERVE', 'RELEASE', 'DISPATCH', 'ADJUSTMENT')
  ),
  delta_grams BIGINT NOT NULL,
  balance_after_grams BIGINT NOT NULL CHECK (balance_after_grams >= 0),
  reference_type VARCHAR(48) NOT NULL,
  reference_id UUID NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  notes TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_warehouse_movements_inv_time ON warehouse_inventory_movements (inventory_id, occurred_at DESC);

CREATE TABLE warehouse_stock_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID NOT NULL REFERENCES warehouse_inventory(id) ON DELETE RESTRICT,
  allocation_purpose VARCHAR(32) NOT NULL CHECK (
    allocation_purpose IN ('GOVT_MSP_PROCUREMENT', 'COMMERCIAL_MARKETPLACE', 'PROCESSING_JOB')
  ),
  allocated_grams BIGINT NOT NULL CHECK (allocated_grams > 0),
  consumed_grams BIGINT NOT NULL DEFAULT 0 CHECK (consumed_grams >= 0),
  authorisation_ref VARCHAR(100) NOT NULL,
  authorised_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXHAUSTED', 'RELEASED')),
  allocated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_allocation_consumption CHECK (consumed_grams <= allocated_grams)
);

CREATE INDEX idx_warehouse_allocations_purpose ON warehouse_stock_allocations (inventory_id, allocation_purpose, status);

CREATE TABLE warehouse_stock_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  inventory_id UUID NOT NULL REFERENCES warehouse_inventory(id) ON DELETE RESTRICT,
  allocation_id UUID NOT NULL REFERENCES warehouse_stock_allocations(id) ON DELETE RESTRICT,
  reserved_grams BIGINT NOT NULL CHECK (reserved_grams > 0),
  order_ref_id UUID,
  expires_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'HELD' CHECK (status IN ('HELD', 'COMMITTED', 'RELEASED', 'EXPIRED')),
  created_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_warehouse_stock_reservations_updated_at
  BEFORE UPDATE ON warehouse_stock_reservations
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE warehouse_stock_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID NOT NULL REFERENCES warehouse_inventory(id) ON DELETE RESTRICT,
  adjustment_grams BIGINT NOT NULL CHECK (adjustment_grams <> 0),
  reason TEXT NOT NULL,
  requested_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  decided_at TIMESTAMPTZ,
  CONSTRAINT chk_wh_adjustment_maker_checker CHECK (
    approved_by_user_id IS NULL OR approved_by_user_id <> requested_by_user_id
  )
);

CREATE TABLE warehouse_dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('DISP', 'seq_samagna_dispatch_code', 6, TRUE),
  warehouse_id UUID NOT NULL REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  shipment_id UUID REFERENCES logistics_shipments(id) ON DELETE SET NULL,
  allocation_id UUID NOT NULL REFERENCES warehouse_stock_allocations(id) ON DELETE RESTRICT,
  dispatched_grams BIGINT NOT NULL CHECK (dispatched_grams > 0),
  dispatched_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE warehouse_stock_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  inventory_id UUID NOT NULL REFERENCES warehouse_inventory(id) ON DELETE RESTRICT,
  book_grams BIGINT NOT NULL CHECK (book_grams >= 0),
  physical_grams BIGINT NOT NULL CHECK (physical_grams >= 0),
  variance_grams BIGINT NOT NULL,
  verified_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  notes TEXT,
  status VARCHAR(24) NOT NULL DEFAULT 'VERIFIED' CHECK (status IN ('VERIFIED', 'VARIANCE_OPEN', 'RECONCILED')),
  reconciled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);
