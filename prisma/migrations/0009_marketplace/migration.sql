-- ==============================================================================
-- Migration 0009: SAMAGNA Commercial E-Commerce Marketplace (marketplace_)
-- Two-tier configurable commission model, strictly separate from MSP payouts.
-- ==============================================================================

CREATE TABLE marketplace_sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('SEL', 'seq_samagna_seller_code', 6, TRUE),
  organisation_id UUID NOT NULL REFERENCES geo_organisations(id) ON DELETE RESTRICT,
  shg_id UUID REFERENCES community_shgs(id) ON DELETE SET NULL,
  owner_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  seller_category VARCHAR(32) NOT NULL CHECK (seller_category IN ('SHG', 'FPO', 'STATE_COOP', 'AUTHORISED_PRODUCER')),
  verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED', 'REJECTED')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_marketplace_sellers_updated_at
  BEFORE UPDATE ON marketplace_sellers
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE marketplace_seller_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES marketplace_sellers(id) ON DELETE CASCADE,
  verified_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  decision VARCHAR(24) NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED', 'SUSPENDED')),
  notes TEXT,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

-- Enforce independent officer verification (seller owner cannot self-verify)
CREATE OR REPLACE FUNCTION samagna_enforce_seller_verification_independence()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_owner UUID;
  v_identity_type VARCHAR(16);
BEGIN
  SELECT owner_user_id INTO v_owner FROM marketplace_sellers WHERE id = NEW.seller_id;
  SELECT identity_type INTO v_identity_type FROM iam_users WHERE id = NEW.verified_by_user_id;
  IF NEW.verified_by_user_id = v_owner THEN
    RAISE EXCEPTION 'Seller owner cannot self-verify their marketplace seller account.';
  END IF;
  IF v_identity_type <> 'HUMAN' THEN
    RAISE EXCEPTION 'Only an authorised human officer can verify a seller account.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_marketplace_seller_verif_independence
  BEFORE INSERT ON marketplace_seller_verifications
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_seller_verification_independence();

CREATE TABLE marketplace_buyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('BUY', 'seq_samagna_buyer_code', 6, TRUE),
  user_id UUID NOT NULL UNIQUE REFERENCES iam_users(id) ON DELETE RESTRICT,
  buyer_type VARCHAR(24) NOT NULL CHECK (buyer_type IN ('B2C_RETAIL', 'B2B_BULK')),
  business_name VARCHAR(200),
  gstin VARCHAR(20),
  verification_status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (verification_status IN ('PENDING', 'ACTIVE', 'SUSPENDED')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_marketplace_buyers_updated_at
  BEFORE UPDATE ON marketplace_buyers
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE marketplace_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('LST', 'seq_samagna_listing_code', 6, TRUE),
  seller_id UUID NOT NULL REFERENCES marketplace_sellers(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  warehouse_id UUID NOT NULL REFERENCES geo_warehouses(id) ON DELETE RESTRICT,
  title VARCHAR(200) NOT NULL,
  sale_channel VARCHAR(40) NOT NULL CHECK (sale_channel IN ('SAMAGNA_MARKETPLACE', 'INDEPENDENT_WAREHOUSE_ASSISTED')),
  unit_weight_grams BIGINT NOT NULL CHECK (unit_weight_grams > 0),
  unit_price_paise BIGINT NOT NULL CHECK (unit_price_paise > 0),
  min_order_units INT NOT NULL DEFAULT 1 CHECK (min_order_units > 0),
  available_units INT NOT NULL DEFAULT 0 CHECK (available_units >= 0),
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'PAUSED', 'ARCHIVED')),
  created_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_marketplace_listings_public ON marketplace_listings (status, product_id);

CREATE TRIGGER trg_marketplace_listings_updated_at
  BEFORE UPDATE ON marketplace_listings
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE marketplace_listing_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES marketplace_listings(id) ON DELETE CASCADE,
  stock_allocation_id UUID NOT NULL REFERENCES warehouse_stock_allocations(id) ON DELETE RESTRICT,
  allocated_grams BIGINT NOT NULL CHECK (allocated_grams > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_marketplace_listing_alloc UNIQUE (listing_id, stock_allocation_id)
);

-- Prevent stock allocated to Govt MSP procurement from ever being listed commercially
CREATE OR REPLACE FUNCTION samagna_prevent_msp_stock_commercial_listing()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_purpose VARCHAR(32);
BEGIN
  SELECT allocation_purpose INTO v_purpose FROM warehouse_stock_allocations WHERE id = NEW.stock_allocation_id;
  IF v_purpose IS DISTINCT FROM 'COMMERCIAL_MARKETPLACE' THEN
    RAISE EXCEPTION 'Only warehouse stock allocated for COMMERCIAL_MARKETPLACE can back marketplace listings (found: %).', v_purpose;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_marketplace_commercial_stock_only
  BEFORE INSERT OR UPDATE ON marketplace_listing_allocations
  FOR EACH ROW EXECUTE FUNCTION samagna_prevent_msp_stock_commercial_listing();

CREATE TABLE marketplace_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('ORD', 'seq_samagna_order_code', 6, TRUE),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  buyer_id UUID NOT NULL REFERENCES marketplace_buyers(id) ON DELETE RESTRICT,
  seller_id UUID NOT NULL REFERENCES marketplace_sellers(id) ON DELETE RESTRICT,
  order_channel VARCHAR(40) NOT NULL CHECK (order_channel IN ('SAMAGNA_PLATFORM', 'INDEPENDENT_OFF_PLATFORM')),
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  shipping_paise BIGINT NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise = subtotal_paise + shipping_paise),
  payment_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED')),
  order_status VARCHAR(24) NOT NULL DEFAULT 'PLACED' CHECK (
    order_status IN ('PLACED', 'CONFIRMED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'REFUNDED')
  ),
  placed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_marketplace_orders_buyer ON marketplace_orders (buyer_id, placed_at DESC);
CREATE INDEX idx_marketplace_orders_seller ON marketplace_orders (seller_id, order_status);

CREATE TRIGGER trg_marketplace_orders_updated_at
  BEFORE UPDATE ON marketplace_orders
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE marketplace_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES marketplace_orders(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES marketplace_listings(id) ON DELETE RESTRICT,
  reservation_id UUID NOT NULL REFERENCES warehouse_stock_reservations(id) ON DELETE RESTRICT,
  quantity_units INT NOT NULL CHECK (quantity_units > 0),
  unit_price_paise BIGINT NOT NULL CHECK (unit_price_paise > 0),
  line_total_paise BIGINT NOT NULL CHECK (line_total_paise = quantity_units * unit_price_paise)
);

CREATE TABLE marketplace_order_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES marketplace_orders(id) ON DELETE CASCADE,
  from_status VARCHAR(24),
  to_status VARCHAR(24) NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  notes TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

-- Configurable two-tier commission model (zero hardcoded final rates)
CREATE TABLE marketplace_commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_code VARCHAR(48) NOT NULL UNIQUE,
  tier_type VARCHAR(40) NOT NULL CHECK (
    tier_type IN ('INDEPENDENT_SALE_WAREHOUSE_SERVICE', 'SAMAGNA_PLATFORM_SALE')
  ),
  warehouse_service_bps INT NOT NULL CHECK (warehouse_service_bps >= 0 AND warehouse_service_bps <= 5000),
  marketplace_selling_bps INT NOT NULL CHECK (marketplace_selling_bps >= 0 AND marketplace_selling_bps <= 5000),
  effective_from TIMESTAMPTZ NOT NULL,
  effective_to TIMESTAMPTZ,
  approved_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE marketplace_commission_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES marketplace_orders(id) ON DELETE RESTRICT,
  rule_id UUID NOT NULL REFERENCES marketplace_commission_rules(id) ON DELETE RESTRICT,
  gross_order_paise BIGINT NOT NULL CHECK (gross_order_paise >= 0),
  applied_warehouse_bps INT NOT NULL CHECK (applied_warehouse_bps >= 0),
  applied_selling_bps INT NOT NULL CHECK (applied_selling_bps >= 0),
  warehouse_fee_paise BIGINT NOT NULL CHECK (warehouse_fee_paise >= 0),
  selling_fee_paise BIGINT NOT NULL CHECK (selling_fee_paise >= 0),
  total_commission_paise BIGINT NOT NULL CHECK (total_commission_paise = warehouse_fee_paise + selling_fee_paise),
  net_seller_proceeds_paise BIGINT NOT NULL CHECK (net_seller_proceeds_paise = gross_order_paise - total_commission_paise),
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE marketplace_settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('MSTL', 'seq_samagna_settlement_code', 6, TRUE),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  seller_id UUID NOT NULL REFERENCES marketplace_sellers(id) ON DELETE RESTRICT,
  gross_paise BIGINT NOT NULL CHECK (gross_paise >= 0),
  commission_paise BIGINT NOT NULL CHECK (commission_paise >= 0),
  net_payable_paise BIGINT NOT NULL CHECK (net_payable_paise = gross_paise - commission_paise),
  initiated_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
    status IN ('PENDING_APPROVAL', 'APPROVED', 'PAID', 'FAILED')
  ),
  initiated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  paid_at TIMESTAMPTZ,
  CONSTRAINT chk_mkt_settlement_maker_checker CHECK (
    approved_by_user_id IS NULL OR approved_by_user_id <> initiated_by_user_id
  )
);

CREATE TABLE marketplace_settlement_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_id UUID NOT NULL REFERENCES marketplace_settlements(id) ON DELETE CASCADE,
  order_id UUID NOT NULL UNIQUE REFERENCES marketplace_orders(id) ON DELETE RESTRICT,
  commission_record_id UUID NOT NULL REFERENCES marketplace_commission_records(id) ON DELETE RESTRICT,
  net_order_paise BIGINT NOT NULL CHECK (net_order_paise >= 0)
);
