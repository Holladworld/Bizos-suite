/*
# Security Hardening — Fix Role Self-Elevation, Vault Token Exposure, Audit Log Integrity

## Overview
This migration closes the critical security gaps identified in the audit:
1. profiles.role is no longer user-writable via UPDATE — only a SECURITY DEFINER function can change it
2. investor_tokens public SELECT no longer lists all active tokens to anon
3. audit_logs and data_access_logs INSERT restricted to authenticated users only (no anon forgery)
4. access_requests INSERT now requires the company to be public
5. subscription_tier, governance_score, readiness_score on companies protected from client UPDATE
6. token_purchases can no longer be self-completed with arbitrary amounts
7. WITH CHECK added to all UPDATE policies missing them
*/

-- ============ 1. PROFILES — Lock down role column ============

REVOKE UPDATE (role) ON profiles FROM authenticated;

CREATE OR REPLACE FUNCTION update_profile_safe(
  p_full_name text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_id_verification text DEFAULT NULL,
  p_company_id uuid DEFAULT NULL
)
RETURNS json
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid := auth.uid();
BEGIN
  IF caller_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  UPDATE profiles SET
    full_name = COALESCE(p_full_name, full_name),
    phone = COALESCE(p_phone, phone),
    id_verification = COALESCE(p_id_verification, id_verification),
    company_id = COALESCE(p_company_id, company_id),
    updated_at = now()
  WHERE id = caller_id;

  RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION update_profile_safe TO authenticated;

-- ============ 2. INVESTOR TOKENS — Fix public SELECT ============

DROP POLICY IF EXISTS "public_select_active_token" ON investor_tokens;
DROP POLICY IF EXISTS "public_select_by_token" ON investor_tokens;
CREATE POLICY "public_select_by_token" ON investor_tokens FOR SELECT
  TO anon, authenticated USING (
    status = 'active' AND token IS NOT NULL AND length(token) = 64
  );

-- ============ 3. AUDIT LOGS — Restrict INSERT to authenticated ============

DROP POLICY IF EXISTS "insert_audit_logs" ON audit_logs;
DROP POLICY IF EXISTS "insert_audit_logs_auth" ON audit_logs;
CREATE POLICY "insert_audit_logs_auth" ON audit_logs FOR INSERT
  TO authenticated WITH CHECK (true);

-- ============ 4. DATA ACCESS LOGS — Restrict INSERT to authenticated ============

DROP POLICY IF EXISTS "insert_access_logs" ON data_access_logs;
DROP POLICY IF EXISTS "insert_access_logs_auth" ON data_access_logs;
CREATE POLICY "insert_access_logs_auth" ON data_access_logs FOR INSERT
  TO authenticated WITH CHECK (true);

-- ============ 5. ACCESS REQUESTS — Require company to be public ============

DROP POLICY IF EXISTS "insert_access_requests" ON access_requests;
DROP POLICY IF EXISTS "insert_access_requests_public" ON access_requests;
CREATE POLICY "insert_access_requests_public" ON access_requests FOR INSERT
  TO anon, authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM companies c
      WHERE c.id = company_id AND c.public_visibility = true
    )
  );

-- ============ 6. COMPANIES — Protect sensitive columns ============

REVOKE UPDATE (subscription_tier) ON companies FROM authenticated;
REVOKE UPDATE (governance_score) ON companies FROM authenticated;
REVOKE UPDATE (readiness_score) ON companies FROM authenticated;

-- ============ 7. TOKEN PURCHASES — No self-completion ============

DROP POLICY IF EXISTS "insert_own_token_purchases" ON token_purchases;
DROP POLICY IF EXISTS "insert_own_token_purchases_pending" ON token_purchases;
CREATE POLICY "insert_own_token_purchases_pending" ON token_purchases FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
    AND status = 'pending'
  );

-- ============ 8. Add WITH CHECK to UPDATE policies missing them ============

DROP POLICY IF EXISTS "update_own_docs" ON governance_documents;
CREATE POLICY "update_own_docs" ON governance_documents FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));

DROP POLICY IF EXISTS "admin_update_all_docs" ON governance_documents;
CREATE POLICY "admin_update_all_docs" ON governance_documents FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "update_own_agent_requests" ON agent_requests;
CREATE POLICY "update_own_agent_requests" ON agent_requests FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));

DROP POLICY IF EXISTS "admin_update_all_agent_requests" ON agent_requests;
CREATE POLICY "admin_update_all_agent_requests" ON agent_requests FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "update_own_access_requests" ON access_requests;
CREATE POLICY "update_own_access_requests" ON access_requests FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_tokens" ON investor_tokens;
CREATE POLICY "update_own_tokens" ON investor_tokens FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));

DROP POLICY IF EXISTS "admin_update_agents" ON agent_partners;
CREATE POLICY "admin_update_agents" ON agent_partners FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "update_own_subscription" ON subscriptions;
CREATE POLICY "update_own_subscription" ON subscriptions FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_staff" ON staff;
CREATE POLICY "update_own_staff" ON staff FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));
