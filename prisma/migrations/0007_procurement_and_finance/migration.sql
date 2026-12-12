-- ==============================================================================
-- Migration 0007: Procurement, Collector Entitlements, Payments & Ledger (finance_)
-- All monetary amounts are BIGINT in integer paise (1 INR = 100 paise).
-- ==============================================================================

CREATE TABLE finance_procurement_programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  programme_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  sponsoring_agency VARCHAR(200) NOT NULL,
  is_official_govt_scheme BOOLEAN NOT NULL DEFAULT TRUE,
  effective_from DATE NOT NULL,
  effective_to DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'CLOSED')),
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_finance_programmes_updated_at
  BEFORE UPDATE ON finance_procurement_programmes
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE finance_procurement_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  programme_id UUID NOT NULL REFERENCES finance_procurement_programmes(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES produce_products(id) ON DELETE RESTRICT,
  price_paise_per_kg BIGINT NOT NULL CHECK (price_paise_per_kg > 0),
  source_notification_ref VARCHAR(150) NOT NULL,
  is_official_verified BOOLEAN NOT NULL DEFAULT FALSE,
  effective_from TIMESTAMPTZ NOT NULL,
  effective_to TIMESTAMPTZ,
  approved_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_finance_prices_prod_eff ON finance_procurement_prices (product_id, effective_from DESC);

CREATE TABLE finance_collector_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entitlement_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('ENT', 'seq_samagna_entitlement_code', 6, TRUE),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE RESTRICT,
  collection_item_id UUID NOT NULL UNIQUE REFERENCES produce_collection_items(id) ON DELETE RESTRICT,
  weighment_id UUID NOT NULL REFERENCES produce_weighment_records(id) ON DELETE RESTRICT,
  programme_id UUID NOT NULL REFERENCES finance_procurement_programmes(id) ON DELETE RESTRICT,
  price_id UUID NOT NULL REFERENCES finance_procurement_prices(id) ON DELETE RESTRICT,
  accepted_net_grams BIGINT NOT NULL CHECK (accepted_net_grams > 0),
  rate_paise_per_kg BIGINT NOT NULL CHECK (rate_paise_per_kg > 0),
  gross_entitlement_paise BIGINT NOT NULL CHECK (gross_entitlement_paise >= 0),
  commission_deduction_paise BIGINT NOT NULL DEFAULT 0 CHECK (commission_deduction_paise = 0),
  net_entitlement_paise BIGINT NOT NULL CHECK (net_entitlement_paise = gross_entitlement_paise),
  eligibility_status VARCHAR(32) NOT NULL CHECK (
    eligibility_status IN ('ELIGIBLE_FOR_PAYOUT', 'PENDING_BANK_ACCOUNT', 'PENDING_ALT_AUTH', 'ON_HOLD_DISPUTE')
  ),
  payment_status VARCHAR(24) NOT NULL DEFAULT 'UNPAID' CHECK (
    payment_status IN ('UNPAID', 'QUEUED', 'PAID', 'FAILED')
  ),
  calculated_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_finance_entitlements_collector ON finance_collector_entitlements (collector_id, payment_status);

CREATE TRIGGER trg_finance_entitlements_updated_at
  BEFORE UPDATE ON finance_collector_entitlements
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE finance_entitlement_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entitlement_id UUID NOT NULL REFERENCES finance_collector_entitlements(id) ON DELETE RESTRICT,
  delta_paise BIGINT NOT NULL CHECK (delta_paise <> 0),
  reason TEXT NOT NULL,
  requested_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  decided_at TIMESTAMPTZ,
  CONSTRAINT chk_entitlement_adj_maker_checker CHECK (
    approved_by_user_id IS NULL OR approved_by_user_id <> requested_by_user_id
  )
);

CREATE TABLE finance_payout_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('PAY', 'seq_samagna_payout_code', 6, TRUE),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  entitlement_id UUID NOT NULL REFERENCES finance_collector_entitlements(id) ON DELETE RESTRICT,
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE RESTRICT,
  payout_method VARCHAR(32) NOT NULL CHECK (payout_method IN ('DBT_BANK', 'AUTHORISED_ALT_CHANNEL')),
  authorised_payee_user_id UUID REFERENCES iam_users(id) ON DELETE RESTRICT,
  official_alt_auth_ref VARCHAR(120),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  initiated_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  status VARCHAR(24) NOT NULL DEFAULT 'INITIATED' CHECK (
    status IN ('INITIATED', 'APPROVED', 'REJECTED', 'DISBURSED', 'CONFIRMED', 'FAILED')
  ),
  initiated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_alt_channel_requires_auth CHECK (
    (payout_method = 'DBT_BANK')
    OR (payout_method = 'AUTHORISED_ALT_CHANNEL' AND official_alt_auth_ref IS NOT NULL AND length(trim(official_alt_auth_ref)) > 0)
  )
);

CREATE INDEX idx_finance_payout_requests_status ON finance_payout_requests (status, initiated_at DESC);

CREATE TRIGGER trg_finance_payout_requests_updated_at
  BEFORE UPDATE ON finance_payout_requests
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE finance_payout_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_request_id UUID NOT NULL REFERENCES finance_payout_requests(id) ON DELETE RESTRICT,
  approver_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  decision VARCHAR(20) NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
  remarks TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

-- Enforce strict maker-checker separation, block SUPER_ADMIN & AI_AUDIT_ENGINE from financial approvals
CREATE OR REPLACE FUNCTION samagna_enforce_finance_approval_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_initiator UUID;
  v_identity_type VARCHAR(16);
  v_can_approve BOOLEAN;
  v_is_tech_only BOOLEAN;
BEGIN
  SELECT initiated_by_user_id INTO v_initiator FROM finance_payout_requests WHERE id = NEW.payout_request_id;
  IF NEW.approver_user_id = v_initiator THEN
    RAISE EXCEPTION 'Maker-checker violation: initiator cannot approve their own payout request.';
  END IF;

  SELECT u.identity_type, COALESCE(r.can_approve_finance, FALSE), COALESCE(r.is_tech_admin_only, FALSE)
  INTO v_identity_type, v_can_approve, v_is_tech_only
  FROM iam_users u
  LEFT JOIN iam_user_role_assignments ura ON ura.user_id = u.id AND ura.is_active = TRUE
  LEFT JOIN iam_roles r ON r.id = ura.role_id
  WHERE u.id = NEW.approver_user_id;

  IF v_identity_type = 'SERVICE' OR v_is_tech_only = TRUE OR v_can_approve = FALSE THEN
    RAISE EXCEPTION 'User % is not authorised to approve financial payouts (SERVICE/SUPER_ADMIN blocked).', NEW.approver_user_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_finance_payout_approval_guard
  BEFORE INSERT ON finance_payout_approvals
  FOR EACH ROW EXECUTE FUNCTION samagna_enforce_finance_approval_guard();

CREATE TABLE finance_payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_ref VARCHAR(40) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('TXN', 'seq_samagna_payment_ref', 6, TRUE),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  payout_request_id UUID NOT NULL REFERENCES finance_payout_requests(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  payment_rail VARCHAR(32) NOT NULL CHECK (payment_rail IN ('PFMS_DBT', 'NEFT', 'IMPS', 'AUTHORISED_VOUCHER')),
  external_utr_ref VARCHAR(120),
  status VARCHAR(24) NOT NULL DEFAULT 'INITIATED' CHECK (
    status IN ('INITIATED', 'SETTLEMENT_PENDING', 'CONFIRMED', 'REVERSED', 'FAILED')
  ),
  confirmed_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_payment_confirmed_requires_ref CHECK (
    (status <> 'CONFIRMED') OR (confirmed_at IS NOT NULL AND external_utr_ref IS NOT NULL)
  )
);

CREATE TRIGGER trg_finance_payment_records_updated_at
  BEFORE UPDATE ON finance_payment_records
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE finance_payment_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_record_id UUID NOT NULL REFERENCES finance_payment_records(id) ON DELETE CASCADE,
  evidence_type VARCHAR(32) NOT NULL CHECK (evidence_type IN ('BANK_ADVICE', 'PFMS_ACK', 'SIGNED_VOUCHER')),
  storage_bucket VARCHAR(120) NOT NULL,
  storage_object_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash CHAR(64) NOT NULL,
  uploaded_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE finance_ledger_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_code VARCHAR(32) NOT NULL UNIQUE,
  account_name VARCHAR(150) NOT NULL,
  account_type VARCHAR(20) NOT NULL CHECK (account_type IN ('ASSET', 'LIABILITY', 'REVENUE', 'EXPENSE')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TABLE finance_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  transaction_group_id UUID NOT NULL,
  account_id UUID NOT NULL REFERENCES finance_ledger_accounts(id) ON DELETE RESTRICT,
  entry_side VARCHAR(8) NOT NULL CHECK (entry_side IN ('DEBIT', 'CREDIT')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  reference_type VARCHAR(48) NOT NULL,
  reference_id UUID NOT NULL,
  narration TEXT NOT NULL,
  created_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_finance_ledger_account_time ON finance_ledger_entries (account_id, posted_at DESC);
CREATE INDEX idx_finance_ledger_tx_group ON finance_ledger_entries (transaction_group_id);

CREATE TRIGGER trg_finance_ledger_append_only
  BEFORE UPDATE OR DELETE ON finance_ledger_entries
  FOR EACH ROW EXECUTE FUNCTION samagna_prevent_mutation();

CREATE TABLE finance_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reconciliation_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('REC', 'seq_samagna_reconciliation_code', 6, TRUE),
  domain VARCHAR(32) NOT NULL CHECK (domain IN ('MSP_PAYOUT', 'MARKETPLACE_ORDER', 'SELLER_SETTLEMENT')),
  reference_id UUID NOT NULL,
  expected_paise BIGINT NOT NULL,
  actual_paise BIGINT NOT NULL,
  variance_paise BIGINT GENERATED ALWAYS AS (actual_paise - expected_paise) STORED,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RECONCILED', 'VARIANCE_FLAGGED')),
  reconciled_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  notes TEXT,
  reconciled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT chk_fin_recon_maker_checker CHECK (
    approved_by_user_id IS NULL OR approved_by_user_id <> reconciled_by_user_id
  )
);

CREATE TABLE finance_refund_correction_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  source_type VARCHAR(40) NOT NULL CHECK (source_type IN ('MARKETPLACE_ORDER', 'SELLER_SETTLEMENT', 'COMMISSION_RECORD')),
  source_id UUID NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  reason TEXT NOT NULL,
  requested_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PROCESSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  decided_at TIMESTAMPTZ,
  CONSTRAINT chk_refund_maker_checker CHECK (
    approved_by_user_id IS NULL OR approved_by_user_id <> requested_by_user_id
  )
);
