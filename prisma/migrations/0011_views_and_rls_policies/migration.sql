-- ==============================================================================
-- Migration 0011: Operational Views, K-Anonymised Public View & Supabase RLS Policies
-- ==============================================================================

-- 1. Live Operational Supply Chain Monitor Views (Authorised Server-Side Use Only)
CREATE OR REPLACE VIEW v_supply_chain_batch_trace AS
SELECT
  b.id AS batch_id,
  b.batch_code,
  b.status AS batch_status,
  b.total_net_grams,
  b.total_bags,
  p.product_code,
  p.name_en AS product_name_en,
  cc.centre_code,
  cc.name_en AS centre_name_en,
  bl.block_code,
  d.district_code,
  wh.warehouse_code AS destination_warehouse_code,
  b.created_at
FROM produce_batches b
JOIN produce_products p ON p.id = b.product_id
JOIN geo_collection_centres cc ON cc.id = b.centre_id
JOIN geo_blocks bl ON bl.id = cc.block_id
JOIN geo_districts d ON d.id = bl.district_id
LEFT JOIN geo_warehouses wh ON wh.id = b.destination_warehouse_id;

CREATE OR REPLACE VIEW v_warehouse_stock_summary AS
SELECT
  wh.id AS warehouse_id,
  wh.warehouse_code,
  wh.name_en AS warehouse_name_en,
  p.id AS product_id,
  p.product_code,
  p.name_en AS product_name_en,
  SUM(wi.on_hand_grams) AS total_on_hand_grams,
  SUM(wi.allocated_grams) AS total_allocated_grams,
  SUM(wi.reserved_grams) AS total_reserved_grams,
  SUM(wi.available_grams) AS total_available_grams
FROM warehouse_inventory wi
JOIN geo_warehouses wh ON wh.id = wi.warehouse_id
JOIN produce_products p ON p.id = wi.product_id
WHERE wi.status <> 'DEPLETED'
GROUP BY wh.id, wh.warehouse_code, wh.name_en, p.id, p.product_code, p.name_en;

CREATE OR REPLACE VIEW v_public_transparency_metrics AS
SELECT
  s.snapshot_code,
  s.period_start,
  s.period_end,
  d.district_code,
  d.name_en AS district_name_en,
  p.product_code,
  p.name_en AS product_name_en,
  s.total_produce_grams,
  s.active_batches_count,
  s.total_entitlements_paise,
  s.total_paid_paise,
  s.conservation_indicator_json,
  s.published_at
FROM dashboard_public_aggregate_snapshots s
LEFT JOIN geo_districts d ON d.id = s.district_id
LEFT JOIN produce_products p ON p.id = s.product_id
WHERE s.is_suppressed_small_group = FALSE;

-- 2. Enable Row Level Security on ALL tables in public schema
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT LIKE '_prisma%'
  ) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);
  END LOOP;
END $$;

-- 3. Revoke direct PostgREST access from anon & authenticated across all tables/views
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

-- 4. Grant strictly limited public SELECT only on non-PII public transparency & published catalogue surfaces
GRANT SELECT ON TABLE
  dashboard_configurations,
  dashboard_public_aggregate_snapshots,
  produce_categories,
  produce_products,
  marketplace_listings
TO anon, authenticated;

GRANT SELECT ON TABLE v_public_transparency_metrics TO anon, authenticated;

CREATE POLICY p_public_dashboard_config_select ON dashboard_configurations
  FOR SELECT TO anon, authenticated
  USING (is_public = TRUE AND is_active = TRUE);

CREATE POLICY p_public_aggregates_select ON dashboard_public_aggregate_snapshots
  FOR SELECT TO anon, authenticated
  USING (is_suppressed_small_group = FALSE);

CREATE POLICY p_public_produce_categories_select ON produce_categories
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

CREATE POLICY p_public_produce_products_select ON produce_products
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

CREATE POLICY p_public_marketplace_listings_select ON marketplace_listings
  FOR SELECT TO anon, authenticated
  USING (status = 'PUBLISHED');

-- Note: Privileged server-side Prisma connections bypass RLS when connecting as postgres/service role.
-- Therefore, Next.js API handlers MUST still enforce server-side Auth.js session, role permissions,
-- and iam_user_assignment_scopes filters on every protected query.
