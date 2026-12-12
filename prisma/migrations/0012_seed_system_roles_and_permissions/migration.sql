-- ==============================================================================
-- Migration 0012: Deterministic System Roles & Permissions Seed (Demo Names)
-- Note: Zero user rows (iam_users) are seeded; user data is created exclusively
-- via self-registration.
-- ==============================================================================

ALTER TABLE iam_roles
  ADD COLUMN IF NOT EXISTS registration_mode VARCHAR(32) NOT NULL DEFAULT 'ADMIN_PROVISIONED_ONLY'
  CHECK (registration_mode IN (
    'OPEN_SELF_REGISTRATION',
    'VERIFIED_SELF_REGISTRATION',
    'ADMIN_PROVISIONED_ONLY',
    'SERVICE_IDENTITY_ONLY'
  ));

-- 1. Seed 14 Human Roles (13 base human roles + GRIEVANCE_OFFICER) + 1 SERVICE Identity (AI_AUDIT_ENGINE)
INSERT INTO iam_roles (
  role_code,
  display_name,
  description,
  identity_kind,
  portal_access_json,
  is_tech_admin_only,
  can_approve_finance,
  can_resolve_grievance,
  registration_mode,
  is_active
)
VALUES
  -- 5 Preserved Legacy Human Roles
  ('COLLECTOR', 'Forest Collector (Demo Role)', 'Primary forest produce gatherer viewing MSP rates, pickup submissions, receipts, and payout status.', 'HUMAN', '["PUBLIC_TRANSPARENCY","COMMUNITY"]'::jsonb, FALSE, FALSE, FALSE, 'OPEN_SELF_REGISTRATION', TRUE),
  ('SHG_FACILITATOR', 'SHG & Community Facilitator (Demo Role)', 'Aggregates hamlet collections and performs authorised assisted submissions for collectors.', 'HUMAN', '["PUBLIC_TRANSPARENCY","COMMUNITY","OPERATIONS"]'::jsonb, FALSE, FALSE, FALSE, 'VERIFIED_SELF_REGISTRATION', TRUE),
  ('COLLECTION_MANAGER', 'Collection Centre Manager (Demo Role)', 'Operates village/block collection centres, scale weighments (gross/tare/net), and batch creation.', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('WAREHOUSE_MANAGER', 'Warehouse & Depot Manager (Demo Role)', 'Handles depot arrivals, shrinkage verification, warehouse stock, allocations, and dispatches.', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('SUPERVISOR_ADMIN', 'District Operations Supervisor (Demo Role)', 'Oversees district operations, quarantines, and Supply Chain Monitor escalations.', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","AI_AUDIT_ADMIN","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),

  -- Tech Admin (Strictly restricted to Technology Administration)
  ('SUPER_ADMIN', 'Platform Technology Admin (Demo Role)', 'Technology administration only (IAM provisioning, system configuration). Blocked from finance approvals and grievance resolution.', 'HUMAN', '["PUBLIC_TRANSPARENCY","AI_AUDIT_ADMIN","SUPPLY_CHAIN_MONITOR"]'::jsonb, TRUE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),

  -- Remaining 7 Demo Human Roles across SAMAGNA Modules
  ('QUALITY_INSPECTOR', 'Quality & Moisture Inspector (Demo Role)', 'Records product-specific moisture readings, grade assessments, and quality verification decisions.', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('LOGISTICS_OPERATOR', 'Logistics & Transport Operator (Demo Role)', 'Manages transport vehicles, shipments, custody handoffs, transit inspections, and delivery confirmation.', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('FINANCE_INITIATOR', 'Procurement & Payout Maker (Demo Role)', 'Calculates collector MSP entitlements and initiates payout/settlement requests (maker only).', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('FINANCE_APPROVER', 'Finance & Payout Checker (Demo Role)', 'Independent dual-control checker for payout approvals, payment confirmation, and reconciliations.', 'HUMAN', '["PUBLIC_TRANSPARENCY","OPERATIONS","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, TRUE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('AUDIT_REVIEWER', 'Independent Human Auditor (Demo Role)', 'Reviews AI_AUDIT_ENGINE findings, manages verification tasks, and approves/rejects data corrections.', 'HUMAN', '["PUBLIC_TRANSPARENCY","AI_AUDIT_ADMIN","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, FALSE, 'ADMIN_PROVISIONED_ONLY', TRUE),
  ('MARKETPLACE_SELLER', 'Verified Marketplace Seller (Demo Role)', 'Verified SHG/FPO commercial seller managing product listings, orders, and settlements.', 'HUMAN', '["PUBLIC_TRANSPARENCY","MARKETPLACE"]'::jsonb, FALSE, FALSE, FALSE, 'VERIFIED_SELF_REGISTRATION', TRUE),
  ('MARKETPLACE_BUYER', 'Commercial Marketplace Buyer (Demo Role)', 'Authenticated retail (B2C) or bulk (B2B) buyer placing commercial marketplace orders.', 'HUMAN', '["PUBLIC_TRANSPARENCY","MARKETPLACE"]'::jsonb, FALSE, FALSE, FALSE, 'OPEN_SELF_REGISTRATION', TRUE),

  -- Required Addition: Grievance Officer
  ('GRIEVANCE_OFFICER', 'Independent Grievance Officer (Demo Role)', 'Investigates and resolves confidential grievances and appeals independently.', 'HUMAN', '["PUBLIC_TRANSPARENCY","AI_AUDIT_ADMIN","SUPPLY_CHAIN_MONITOR"]'::jsonb, FALSE, FALSE, TRUE, 'ADMIN_PROVISIONED_ONLY', TRUE),

  -- Required Non-Human Service Identity
  ('AI_AUDIT_ENGINE', 'AI Audit Anomaly Engine (Service Identity)', 'Non-human automated service identity generating anomaly findings for mandatory human review only.', 'SERVICE', '["AI_AUDIT_ADMIN"]'::jsonb, FALSE, FALSE, FALSE, 'SERVICE_IDENTITY_ONLY', TRUE)
ON CONFLICT (role_code) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  identity_kind = EXCLUDED.identity_kind,
  portal_access_json = EXCLUDED.portal_access_json,
  is_tech_admin_only = EXCLUDED.is_tech_admin_only,
  can_approve_finance = EXCLUDED.can_approve_finance,
  can_resolve_grievance = EXCLUDED.can_resolve_grievance,
  registration_mode = EXCLUDED.registration_mode,
  is_active = EXCLUDED.is_active;

-- 2. Seed Granular System Permissions
INSERT INTO iam_permissions (permission_code, module, description, is_sensitive_dual_control)
VALUES
  ('iam.users.manage', 'iam', 'Create, suspend, deactivate users and assign/revoke scoped roles.', FALSE),
  ('iam.roles.read', 'iam', 'Read system role definitions and permission mappings.', FALSE),
  ('geo.hierarchy.manage', 'geo', 'Manage districts, blocks, communities, collection centres, and warehouses.', FALSE),
  ('community.collection.submit', 'community', 'Submit direct or authorised assisted produce collection requests.', FALSE),
  ('community.collector.view_own', 'community', 'View own collector profile, receipts, and entitlement status.', FALSE),
  ('community.representative.assist', 'community', 'Submit collections on behalf of authorising collectors without impersonation.', FALSE),
  ('produce.weighment.record', 'produce', 'Record gross/tare/net weighments, evidence, and batch aggregation.', FALSE),
  ('produce.batch.qr_issue', 'produce', 'Generate batches and issue immutable batch QR codes.', FALSE),
  ('quality.inspection.record', 'quality', 'Record moisture readings, quality parameters, and inspection decisions.', FALSE),
  ('logistics.shipment.manage', 'logistics', 'Create shipments, transfer custody, log transit inspections, and confirm delivery.', FALSE),
  ('warehouse.receipt.confirm', 'warehouse', 'Confirm warehouse arrival reweighments and inward inventory.', FALSE),
  ('warehouse.stock.allocate', 'warehouse', 'Allocate warehouse stock between Govt MSP procurement and commercial marketplace.', TRUE),
  ('warehouse.stock.adjust_approve', 'warehouse', 'Approve warehouse stock adjustments (dual-control checker).', TRUE),
  ('finance.entitlement.calculate', 'finance', 'Calculate collector MSP entitlements and initiate payout requests (maker).', FALSE),
  ('finance.payout.approve', 'finance', 'Approve or reject initiated payout requests and settlements (checker).', TRUE),
  ('finance.payment.confirm', 'finance', 'Confirm bank/PFMS payment execution and reconcile financial records.', TRUE),
  ('audit.logs.read', 'audit', 'View append-only system audit logs across operational portals.', FALSE),
  ('audit.ai_finding.create', 'audit', 'Generate automated AI anomaly reports and findings (AI_AUDIT_ENGINE only).', FALSE),
  ('audit.verification.decide', 'audit', 'Review AI findings and issue mandatory human verification decisions.', FALSE),
  ('audit.correction.approve', 'audit', 'Approve or reject formal data correction requests (dual-control).', TRUE),
  ('grievance.case.submit', 'grievance', 'Submit confidential grievances and upload supporting evidence.', FALSE),
  ('grievance.case.resolve', 'grievance', 'Investigate confidential grievances and record formal resolutions.', TRUE),
  ('marketplace.seller.verify', 'marketplace', 'Independently verify SHG/FPO marketplace seller accounts.', TRUE),
  ('marketplace.listing.manage', 'marketplace', 'Create and manage commercial listings backed by commercial warehouse allocations.', FALSE),
  ('marketplace.order.place', 'marketplace', 'Place and track commercial B2C/B2B marketplace orders.', FALSE),
  ('marketplace.commission.configure', 'marketplace', 'Configure two-tier marketplace commission rules.', TRUE),
  ('dashboard.supply_chain_monitor.view', 'dashboard', 'Access the Central Supply Chain Monitor across authorised scopes.', FALSE),
  ('dashboard.public_snapshot.publish', 'dashboard', 'Publish k-anonymised public transparency aggregate snapshots.', FALSE)
ON CONFLICT (permission_code) DO UPDATE SET
  module = EXCLUDED.module,
  description = EXCLUDED.description,
  is_sensitive_dual_control = EXCLUDED.is_sensitive_dual_control;

-- 3. Deterministic Role -> Permission Mapping
WITH role_perm_pairs (role_code, permission_code) AS (
  VALUES
    -- COLLECTOR
    ('COLLECTOR', 'community.collection.submit'),
    ('COLLECTOR', 'community.collector.view_own'),
    ('COLLECTOR', 'grievance.case.submit'),
    -- SHG_FACILITATOR
    ('SHG_FACILITATOR', 'community.collection.submit'),
    ('SHG_FACILITATOR', 'community.representative.assist'),
    ('SHG_FACILITATOR', 'grievance.case.submit'),
    -- COLLECTION_MANAGER
    ('COLLECTION_MANAGER', 'produce.weighment.record'),
    ('COLLECTION_MANAGER', 'produce.batch.qr_issue'),
    ('COLLECTION_MANAGER', 'dashboard.supply_chain_monitor.view'),
    -- QUALITY_INSPECTOR
    ('QUALITY_INSPECTOR', 'quality.inspection.record'),
    ('QUALITY_INSPECTOR', 'dashboard.supply_chain_monitor.view'),
    -- LOGISTICS_OPERATOR
    ('LOGISTICS_OPERATOR', 'logistics.shipment.manage'),
    ('LOGISTICS_OPERATOR', 'dashboard.supply_chain_monitor.view'),
    -- WAREHOUSE_MANAGER
    ('WAREHOUSE_MANAGER', 'warehouse.receipt.confirm'),
    ('WAREHOUSE_MANAGER', 'warehouse.stock.allocate'),
    ('WAREHOUSE_MANAGER', 'dashboard.supply_chain_monitor.view'),
    -- FINANCE_INITIATOR (Maker)
    ('FINANCE_INITIATOR', 'finance.entitlement.calculate'),
    ('FINANCE_INITIATOR', 'dashboard.supply_chain_monitor.view'),
    -- FINANCE_APPROVER (Checker)
    ('FINANCE_APPROVER', 'finance.payout.approve'),
    ('FINANCE_APPROVER', 'finance.payment.confirm'),
    ('FINANCE_APPROVER', 'dashboard.supply_chain_monitor.view'),
    -- SUPERVISOR_ADMIN
    ('SUPERVISOR_ADMIN', 'warehouse.stock.adjust_approve'),
    ('SUPERVISOR_ADMIN', 'marketplace.seller.verify'),
    ('SUPERVISOR_ADMIN', 'marketplace.commission.configure'),
    ('SUPERVISOR_ADMIN', 'audit.logs.read'),
    ('SUPERVISOR_ADMIN', 'dashboard.supply_chain_monitor.view'),
    ('SUPERVISOR_ADMIN', 'dashboard.public_snapshot.publish'),
    -- SUPER_ADMIN (Tech Administration ONLY — zero finance approval or grievance resolution)
    ('SUPER_ADMIN', 'iam.users.manage'),
    ('SUPER_ADMIN', 'iam.roles.read'),
    ('SUPER_ADMIN', 'geo.hierarchy.manage'),
    ('SUPER_ADMIN', 'audit.logs.read'),
    ('SUPER_ADMIN', 'dashboard.supply_chain_monitor.view'),
    -- AUDIT_REVIEWER (Human)
    ('AUDIT_REVIEWER', 'audit.logs.read'),
    ('AUDIT_REVIEWER', 'audit.verification.decide'),
    ('AUDIT_REVIEWER', 'audit.correction.approve'),
    ('AUDIT_REVIEWER', 'dashboard.supply_chain_monitor.view'),
    -- GRIEVANCE_OFFICER
    ('GRIEVANCE_OFFICER', 'grievance.case.resolve'),
    ('GRIEVANCE_OFFICER', 'audit.logs.read'),
    ('GRIEVANCE_OFFICER', 'dashboard.supply_chain_monitor.view'),
    -- MARKETPLACE_SELLER
    ('MARKETPLACE_SELLER', 'marketplace.listing.manage'),
    ('MARKETPLACE_SELLER', 'grievance.case.submit'),
    -- MARKETPLACE_BUYER
    ('MARKETPLACE_BUYER', 'marketplace.order.place'),
    ('MARKETPLACE_BUYER', 'grievance.case.submit'),
    -- AI_AUDIT_ENGINE (Service identity — findings ONLY)
    ('AI_AUDIT_ENGINE', 'audit.ai_finding.create')
)
INSERT INTO iam_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM role_perm_pairs rp
JOIN iam_roles r ON r.role_code = rp.role_code
JOIN iam_permissions p ON p.permission_code = rp.permission_code
ON CONFLICT (role_id, permission_id) DO NOTHING;
