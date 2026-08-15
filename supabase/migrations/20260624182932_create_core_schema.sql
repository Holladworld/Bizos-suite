/*
# Create Bizos Suite Core Schema

## Overview
This migration creates the complete database schema for the Bizos Suite governance platform,
including profiles, companies, governance documents, agent requests, access requests,
investor tokens, subscriptions, tokens, invoices, staff, and audit logs.

## New Tables
1. profiles — User profiles linked to auth.users with role (admin/founder/staff)
2. companies — Company records with subscription tier, public visibility, governance score
3. governance_documents — Compliance documents with status flow and categories
4. agent_partners — Compliance agent directory
5. agent_requests — Agent-assisted document requests with timeline
6. access_requests — Investor access requests to company vaults
7. investor_tokens — Time-limited vault access tokens for investors
8. subscriptions — Company subscription records
9. token_purchases — Agent service token purchase records
10. invoices — Billing invoice history
11. staff — Company staff members
12. data_access_logs — Audit trail for all data access events
13. audit_logs — Document action audit trail

## Security
- RLS enabled on ALL tables
- Owner-scoped policies using auth.uid()
- Public read on companies where public_visibility = true (for /discover)
- Platform Admin (role='admin') has elevated access via policies
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid(),
  email text UNIQUE NOT NULL,
  full_name text,
  phone text,
  role text NOT NULL DEFAULT 'founder' CHECK (role IN ('admin', 'founder', 'staff', 'investor')),
  company_id uuid,
  id_verification text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Admins can see all profiles
DROP POLICY IF EXISTS "admin_select_all_profiles" ON profiles;
CREATE POLICY "admin_select_all_profiles" ON profiles FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============ COMPANIES ============
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  country text DEFAULT 'Nigeria',
  currency text DEFAULT 'NGN',
  industry text,
  corporate_address text,
  subscription_tier text DEFAULT 'seed' CHECK (subscription_tier IN ('seed', 'growth', 'enterprise')),
  public_visibility boolean DEFAULT false,
  governance_score integer DEFAULT 0,
  readiness_score integer DEFAULT 0,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Owner can CRUD their own company
DROP POLICY IF EXISTS "select_own_company" ON companies;
CREATE POLICY "select_own_company" ON companies FOR SELECT
  TO authenticated USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_company" ON companies;
CREATE POLICY "insert_own_company" ON companies FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_company" ON companies;
CREATE POLICY "update_own_company" ON companies FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_company" ON companies;
CREATE POLICY "delete_own_company" ON companies FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

-- Public can read public companies (for /discover)
DROP POLICY IF EXISTS "public_select_visible_companies" ON companies;
CREATE POLICY "public_select_visible_companies" ON companies FOR SELECT
  TO anon, authenticated USING (public_visibility = true);

-- Admins can see all companies
DROP POLICY IF EXISTS "admin_select_all_companies" ON companies;
CREATE POLICY "admin_select_all_companies" ON companies FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- Staff can read their company
DROP POLICY IF EXISTS "staff_select_company" ON companies;
CREATE POLICY "staff_select_company" ON companies FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.company_id = companies.id AND p.role = 'staff')
  );

-- ============ GOVERNANCE DOCUMENTS ============
CREATE TABLE IF NOT EXISTS governance_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  label text NOT NULL,
  category integer NOT NULL DEFAULT 1 CHECK (category IN (1,2,3,4,5)),
  status text NOT NULL DEFAULT 'missing' CHECK (status IN (
    'missing', 'uploaded', 'pending', 'draft', 'awaiting', 'verified', 'rejected', 'archived', 'closed'
  )),
  file_url text,
  file_name text,
  uploaded_by text,
  uploaded_by_id uuid,
  reject_reason text,
  verified_by uuid,
  verified_at timestamptz,
  critical boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE governance_documents ENABLE ROW LEVEL SECURITY;

-- Company owner can CRUD their docs
DROP POLICY IF EXISTS "select_own_docs" ON governance_documents;
CREATE POLICY "select_own_docs" ON governance_documents FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_docs" ON governance_documents;
CREATE POLICY "insert_own_docs" ON governance_documents FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_docs" ON governance_documents;
CREATE POLICY "update_own_docs" ON governance_documents FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- Admins can see and update all docs
DROP POLICY IF EXISTS "admin_select_all_docs" ON governance_documents;
CREATE POLICY "admin_select_all_docs" ON governance_documents FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "admin_update_all_docs" ON governance_documents;
CREATE POLICY "admin_update_all_docs" ON governance_documents FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- Staff can read their company docs
DROP POLICY IF EXISTS "staff_select_docs" ON governance_documents;
CREATE POLICY "staff_select_docs" ON governance_documents FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.company_id = governance_documents.company_id AND p.role = 'staff')
  );

-- ============ AGENT PARTNERS ============
CREATE TABLE IF NOT EXISTS agent_partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text,
  commission_rate numeric DEFAULT 0,
  status text DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_partners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_crud_agents" ON agent_partners;
CREATE POLICY "admin_crud_agents" ON agent_partners FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "admin_insert_agents" ON agent_partners;
CREATE POLICY "admin_insert_agents" ON agent_partners FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "admin_update_agents" ON agent_partners;
CREATE POLICY "admin_update_agents" ON agent_partners FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============ AGENT REQUESTS ============
CREATE TABLE IF NOT EXISTS agent_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  document_name text NOT NULL,
  agent_id uuid REFERENCES agent_partners(id),
  status text NOT NULL DEFAULT 'Assigned' CHECK (status IN ('Assigned', 'Drafting', 'Draft Ready', 'Client Review', 'Finalized')),
  assigned_date timestamptz DEFAULT now(),
  draft_uploaded_date timestamptz,
  client_approved_date timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_agent_requests" ON agent_requests;
CREATE POLICY "select_own_agent_requests" ON agent_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_agent_requests" ON agent_requests;
CREATE POLICY "insert_own_agent_requests" ON agent_requests FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_agent_requests" ON agent_requests;
CREATE POLICY "update_own_agent_requests" ON agent_requests FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "admin_select_all_agent_requests" ON agent_requests;
CREATE POLICY "admin_select_all_agent_requests" ON agent_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "admin_update_all_agent_requests" ON agent_requests;
CREATE POLICY "admin_update_all_agent_requests" ON agent_requests FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============ ACCESS REQUESTS ============
CREATE TABLE IF NOT EXISTS access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  investor_name text NOT NULL,
  investor_fund text,
  investor_email text NOT NULL,
  investor_role text,
  stage_focus text[],
  check_size text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Denied', 'Suspended')),
  account_status text DEFAULT 'Active' CHECK (account_status IN ('Active', 'Pending Verification', 'Suspended')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE access_requests ENABLE ROW LEVEL SECURITY;

-- Company owner can see and manage access requests for their company
DROP POLICY IF EXISTS "select_own_access_requests" ON access_requests;
CREATE POLICY "select_own_access_requests" ON access_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_access_requests" ON access_requests;
CREATE POLICY "update_own_access_requests" ON access_requests FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- Anyone can create an access request (investors from /discover)
DROP POLICY IF EXISTS "insert_access_requests" ON access_requests;
CREATE POLICY "insert_access_requests" ON access_requests FOR INSERT
  TO anon, authenticated WITH CHECK (true);

-- Admins can see all access requests
DROP POLICY IF EXISTS "admin_select_all_access_requests" ON access_requests;
CREATE POLICY "admin_select_all_access_requests" ON access_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============ INVESTOR TOKENS ============
CREATE TABLE IF NOT EXISTS investor_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  investor_email text NOT NULL,
  investor_name text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  expires_at timestamptz DEFAULT now() + interval '30 days',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE investor_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_tokens" ON investor_tokens;
CREATE POLICY "select_own_tokens" ON investor_tokens FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_tokens" ON investor_tokens;
CREATE POLICY "insert_own_tokens" ON investor_tokens FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_tokens" ON investor_tokens;
CREATE POLICY "update_own_tokens" ON investor_tokens FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- Public can validate tokens by the token string (for vault access)
DROP POLICY IF EXISTS "public_select_active_token" ON investor_tokens;
CREATE POLICY "public_select_active_token" ON investor_tokens FOR SELECT
  TO anon, authenticated USING (status = 'active');

-- ============ SUBSCRIPTIONS ============
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'seed' CHECK (plan IN ('seed', 'growth', 'enterprise')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'canceled')),
  renewal_date date,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_subscription" ON subscriptions;
CREATE POLICY "select_own_subscription" ON subscriptions FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_subscription" ON subscriptions;
CREATE POLICY "insert_own_subscription" ON subscriptions FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_subscription" ON subscriptions;
CREATE POLICY "update_own_subscription" ON subscriptions FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- ============ TOKEN PURCHASES ============
CREATE TABLE IF NOT EXISTS token_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  token_count integer NOT NULL DEFAULT 1,
  amount numeric NOT NULL DEFAULT 0,
  status text DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'failed')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE token_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_token_purchases" ON token_purchases;
CREATE POLICY "select_own_token_purchases" ON token_purchases FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_token_purchases" ON token_purchases;
CREATE POLICY "insert_own_token_purchases" ON token_purchases FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- ============ INVOICES ============
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  invoice_id text UNIQUE NOT NULL,
  service_type text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  currency text DEFAULT 'NGN',
  status text DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue')),
  date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_invoices" ON invoices;
CREATE POLICY "select_own_invoices" ON invoices FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_invoices" ON invoices;
CREATE POLICY "insert_own_invoices" ON invoices FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- ============ STAFF ============
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES profiles(id),
  name text NOT NULL,
  email text NOT NULL,
  role text DEFAULT 'staff',
  permissions text[] DEFAULT ARRAY['read'],
  created_at timestamptz DEFAULT now()
);

ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_staff" ON staff;
CREATE POLICY "select_own_staff" ON staff FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_staff" ON staff;
CREATE POLICY "insert_own_staff" ON staff FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_staff" ON staff;
CREATE POLICY "update_own_staff" ON staff FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_staff" ON staff;
CREATE POLICY "delete_own_staff" ON staff FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

-- ============ DATA ACCESS LOGS ============
CREATE TABLE IF NOT EXISTS data_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid,
  investor_id uuid,
  document_id uuid,
  action text NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE data_access_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "insert_access_logs" ON data_access_logs;
CREATE POLICY "insert_access_logs" ON data_access_logs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "select_own_access_logs" ON data_access_logs;
CREATE POLICY "select_own_access_logs" ON data_access_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "admin_select_all_access_logs" ON data_access_logs;
CREATE POLICY "admin_select_all_access_logs" ON data_access_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============ AUDIT LOGS ============
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid,
  document_id uuid,
  action text NOT NULL,
  actor text,
  actor_id uuid,
  details text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "insert_audit_logs" ON audit_logs;
CREATE POLICY "insert_audit_logs" ON audit_logs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "select_own_audit_logs" ON audit_logs;
CREATE POLICY "select_own_audit_logs" ON audit_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "admin_select_all_audit_logs" ON audit_logs;
CREATE POLICY "admin_select_all_audit_logs" ON audit_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============ INDEXES ============
CREATE INDEX IF NOT EXISTS idx_profiles_company ON profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_companies_owner ON companies(owner_id);
CREATE INDEX IF NOT EXISTS idx_docs_company ON governance_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_docs_status ON governance_documents(status);
CREATE INDEX IF NOT EXISTS idx_access_requests_company ON access_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_agent_requests_company ON agent_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_investor_tokens_company ON investor_tokens(company_id);
CREATE INDEX IF NOT EXISTS idx_invoices_company ON invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company ON audit_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_data_access_logs_company ON data_access_logs(company_id);

-- ============ UPDATED_AT TRIGGER ============
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS companies_updated_at ON companies;
CREATE TRIGGER companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS governance_documents_updated_at ON governance_documents;
CREATE TRIGGER governance_documents_updated_at BEFORE UPDATE ON governance_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
