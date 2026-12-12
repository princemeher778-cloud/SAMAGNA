-- ==============================================================================
-- Migration 0001: Extensions & Database Foundations
-- Target: Supabase Cloud PostgreSQL
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Atomic reference code sequences (never used as PKs; UUIDs are always PKs)
CREATE SEQUENCE IF NOT EXISTS seq_samagna_user_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_collector_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_centre_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_warehouse_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_shg_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_collection_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_batch_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_inspection_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_shipment_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_receipt_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_dispatch_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_entitlement_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_payout_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_payment_ref START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_reconciliation_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_ai_report_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_ai_finding_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_grievance_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_seller_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_buyer_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_listing_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_order_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_settlement_code START 1;
CREATE SEQUENCE IF NOT EXISTS seq_samagna_snapshot_code START 1;

-- Concurrency-safe reference code generator
CREATE OR REPLACE FUNCTION samagna_next_ref_code(
  p_prefix TEXT,
  p_seq_name REGCLASS,
  p_pad_width INT DEFAULT 6,
  p_include_year BOOLEAN DEFAULT TRUE
)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_seq BIGINT;
  v_year TEXT;
BEGIN
  v_seq := nextval(p_seq_name);
  IF p_include_year THEN
    v_year := to_char(timezone('UTC', now()), 'YYYY');
    RETURN p_prefix || '-' || v_year || '-' || lpad(v_seq::TEXT, p_pad_width, '0');
  ELSE
    RETURN p_prefix || '-' || lpad(v_seq::TEXT, p_pad_width, '0');
  END IF;
END;
$$;

-- Standard UTC updated_at trigger function
CREATE OR REPLACE FUNCTION samagna_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := timezone('UTC', now());
  RETURN NEW;
END;
$$;

-- Append-only enforcement trigger (prevents UPDATE/DELETE on audit & financial ledgers)
CREATE OR REPLACE FUNCTION samagna_prevent_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; % operations are prohibited.', TG_TABLE_NAME, TG_OP;
END;
$$;
