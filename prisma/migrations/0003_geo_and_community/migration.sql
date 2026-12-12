-- ==============================================================================
-- Migration 0003: Geography, Organisations & Community Collectors (geo_, community_)
-- ==============================================================================

CREATE TABLE geo_districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_code VARCHAR(32) NOT NULL UNIQUE,
  state_code VARCHAR(16) NOT NULL DEFAULT 'OD',
  name_en VARCHAR(150) NOT NULL,
  name_local VARCHAR(150),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_geo_districts_updated_at
  BEFORE UPDATE ON geo_districts
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE geo_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES geo_districts(id) ON DELETE RESTRICT,
  block_code VARCHAR(32) NOT NULL UNIQUE,
  name_en VARCHAR(150) NOT NULL,
  name_local VARCHAR(150),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_geo_blocks_district ON geo_blocks (district_id);

CREATE TRIGGER trg_geo_blocks_updated_at
  BEFORE UPDATE ON geo_blocks
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE geo_communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID NOT NULL REFERENCES geo_blocks(id) ON DELETE RESTRICT,
  community_code VARCHAR(32) NOT NULL UNIQUE,
  gram_panchayat VARCHAR(150) NOT NULL,
  village_name_en VARCHAR(150) NOT NULL,
  village_name_local VARCHAR(150),
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_geo_communities_block ON geo_communities (block_id);

CREATE TRIGGER trg_geo_communities_updated_at
  BEFORE UPDATE ON geo_communities
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE geo_warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('WH', 'seq_samagna_warehouse_code', 6, FALSE),
  district_id UUID NOT NULL REFERENCES geo_districts(id) ON DELETE RESTRICT,
  block_id UUID REFERENCES geo_blocks(id) ON DELETE RESTRICT,
  name_en VARCHAR(200) NOT NULL,
  name_local VARCHAR(200),
  address TEXT NOT NULL,
  total_capacity_grams BIGINT NOT NULL CHECK (total_capacity_grams > 0),
  status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'INACTIVE')),
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_geo_warehouses_district ON geo_warehouses (district_id);

CREATE TRIGGER trg_geo_warehouses_updated_at
  BEFORE UPDATE ON geo_warehouses
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE geo_collection_centres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('CC', 'seq_samagna_centre_code', 6, FALSE),
  block_id UUID NOT NULL REFERENCES geo_blocks(id) ON DELETE RESTRICT,
  community_id UUID REFERENCES geo_communities(id) ON DELETE SET NULL,
  default_warehouse_id UUID REFERENCES geo_warehouses(id) ON DELETE SET NULL,
  name_en VARCHAR(200) NOT NULL,
  name_local VARCHAR(200),
  storage_capacity_grams BIGINT NOT NULL CHECK (storage_capacity_grams > 0),
  status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SEASONAL_CLOSED', 'INACTIVE')),
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_geo_centres_block ON geo_collection_centres (block_id);
CREATE INDEX idx_geo_centres_warehouse ON geo_collection_centres (default_warehouse_id);

CREATE TRIGGER trg_geo_collection_centres_updated_at
  BEFORE UPDATE ON geo_collection_centres
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE geo_organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_code VARCHAR(48) NOT NULL UNIQUE,
  legal_name VARCHAR(250) NOT NULL,
  display_name VARCHAR(200) NOT NULL,
  org_type VARCHAR(40) NOT NULL CHECK (
    org_type IN ('STATE_AGENCY', 'SHG_FEDERATION', 'FPO', 'NGO_PARTNER', 'TRANSPORT_ORG', 'COMMERCIAL_BUYER', 'PROCESSING_PARTNER')
  ),
  registration_number VARCHAR(100),
  verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED', 'REJECTED')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_geo_organisations_updated_at
  BEFORE UPDATE ON geo_organisations
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE geo_organisation_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES geo_organisations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE CASCADE,
  org_role VARCHAR(40) NOT NULL DEFAULT 'MEMBER',
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INVITED', 'DEACTIVATED')),
  assigned_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  CONSTRAINT uq_geo_org_member UNIQUE (organisation_id, user_id)
);

-- Community & Collectors (Strict PII isolation)
CREATE TABLE community_collectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collector_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('COL', 'seq_samagna_collector_code', 6, TRUE),
  user_id UUID UNIQUE REFERENCES iam_users(id) ON DELETE SET NULL,
  community_id UUID NOT NULL REFERENCES geo_communities(id) ON DELETE RESTRICT,
  primary_centre_id UUID REFERENCES geo_collection_centres(id) ON DELETE SET NULL,
  display_alias VARCHAR(120) NOT NULL,
  verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED')),
  has_bank_account BOOLEAN NOT NULL DEFAULT FALSE,
  payment_eligibility_status VARCHAR(40) NOT NULL DEFAULT 'PENDING_BANK_OR_AUTH_METHOD' CHECK (
    payment_eligibility_status IN ('ELIGIBLE_BANK', 'ELIGIBLE_AUTHORISED_ALT', 'PENDING_BANK_OR_AUTH_METHOD', 'HOLD_COMPLIANCE')
  ),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_community_collectors_community ON community_collectors (community_id);
CREATE INDEX idx_community_collectors_centre ON community_collectors (primary_centre_id);

CREATE TRIGGER trg_community_collectors_updated_at
  BEFORE UPDATE ON community_collectors
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

-- Isolated restricted PII & bank details (never exposed publicly)
CREATE TABLE community_collector_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collector_id UUID NOT NULL UNIQUE REFERENCES community_collectors(id) ON DELETE CASCADE,
  full_name VARCHAR(200) NOT NULL,
  full_name_local VARCHAR(200),
  gender VARCHAR(24),
  birth_year SMALLINT,
  phone_masked VARCHAR(24),
  phone_hash VARCHAR(128),
  bank_account_holder VARCHAR(200),
  bank_name VARCHAR(150),
  bank_ifsc VARCHAR(20),
  bank_account_last4 VARCHAR(4),
  bank_account_hash VARCHAR(128),
  dbt_beneficiary_ref_masked VARCHAR(64),
  alternative_payout_auth_ref VARCHAR(100),
  alternative_payout_approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  updated_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_community_collector_profiles_updated_at
  BEFORE UPDATE ON community_collector_profiles
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE community_shgs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_code VARCHAR(32) NOT NULL UNIQUE DEFAULT samagna_next_ref_code('SHG', 'seq_samagna_shg_code', 6, FALSE),
  community_id UUID NOT NULL REFERENCES geo_communities(id) ON DELETE RESTRICT,
  organisation_id UUID REFERENCES geo_organisations(id) ON DELETE SET NULL,
  primary_centre_id UUID REFERENCES geo_collection_centres(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  registration_ref VARCHAR(100),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'INACTIVE')),
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_community_shgs_community ON community_shgs (community_id);

CREATE TRIGGER trg_community_shgs_updated_at
  BEFORE UPDATE ON community_shgs
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE community_shg_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id UUID NOT NULL REFERENCES community_shgs(id) ON DELETE CASCADE,
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE CASCADE,
  member_role VARCHAR(24) NOT NULL DEFAULT 'MEMBER' CHECK (member_role IN ('MEMBER', 'SECRETARY', 'PRESIDENT', 'TREASURER')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  joined_on DATE NOT NULL DEFAULT CURRENT_DATE,
  left_on DATE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE UNIQUE INDEX uq_community_active_shg_member
  ON community_shg_members (shg_id, collector_id)
  WHERE is_active = TRUE;

CREATE TABLE community_representatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES iam_users(id) ON DELETE RESTRICT,
  shg_id UUID REFERENCES community_shgs(id) ON DELETE SET NULL,
  community_id UUID NOT NULL REFERENCES geo_communities(id) ON DELETE RESTRICT,
  rep_code VARCHAR(32) NOT NULL UNIQUE,
  verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE TRIGGER trg_community_representatives_updated_at
  BEFORE UPDATE ON community_representatives
  FOR EACH ROW EXECUTE FUNCTION samagna_set_updated_at();

CREATE TABLE community_representative_authorisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE CASCADE,
  representative_id UUID NOT NULL REFERENCES community_representatives(id) ON DELETE RESTRICT,
  scope VARCHAR(32) NOT NULL CHECK (scope IN ('ASSIST_SUBMISSION', 'WITNESS_WEIGHMENT', 'VIEW_STATUS')),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED', 'EXPIRED')),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  valid_to TIMESTAMPTZ,
  approved_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  revoked_by_user_id UUID REFERENCES iam_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now())
);

CREATE INDEX idx_community_rep_auth_collector ON community_representative_authorisations (collector_id, status);

CREATE TABLE community_consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collector_id UUID NOT NULL REFERENCES community_collectors(id) ON DELETE CASCADE,
  consent_type VARCHAR(40) NOT NULL CHECK (consent_type IN ('DATA_PROCESSING', 'ASSISTED_ACCESS', 'ALT_PAYOUT_MANDATE', 'KYC_VERIFICATION')),
  storage_bucket VARCHAR(120) NOT NULL,
  storage_object_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash CHAR(64) NOT NULL,
  captured_by_user_id UUID NOT NULL REFERENCES iam_users(id) ON DELETE RESTRICT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('UTC', now()),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX idx_community_consent_collector ON community_consent_records (collector_id, consent_type);
