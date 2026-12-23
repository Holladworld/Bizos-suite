-- Final RLS policy consolidation and company-update guard for BizOS.
-- This migration supersedes overlapping policies from the initial hardening pass.
-- Company ownership remains companies.founder_id; staff membership remains staff_members.

CREATE OR REPLACE FUNCTION public.bizos_is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.bizos_is_company_owner(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.companies c
    WHERE c.id = p_company_id
      AND c.founder_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.bizos_is_company_member(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.bizos_is_company_owner(p_company_id)
    OR EXISTS (
      SELECT 1
      FROM public.staff_members sm
      WHERE sm.company_id = p_company_id
        AND sm.user_id = (SELECT auth.uid())
    );
$$;

REVOKE ALL ON FUNCTION public.bizos_is_platform_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bizos_is_company_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bizos_is_company_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bizos_is_platform_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.bizos_is_company_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bizos_is_company_member(uuid) TO authenticated;

-- Consolidate each table/command to one authenticated policy. Public company
-- discovery remains anon-only and column-limited by the grants in the prior migration.
DROP POLICY IF EXISTS companies_select_members ON public.companies;
DROP POLICY IF EXISTS companies_select_public_listing ON public.companies;
DROP POLICY IF EXISTS companies_update_founder ON public.companies;
DROP POLICY IF EXISTS companies_update_score_members ON public.companies;
DROP POLICY IF EXISTS companies_select_scoped ON public.companies;
DROP POLICY IF EXISTS companies_select_public_anon ON public.companies;
DROP POLICY IF EXISTS companies_update_scoped ON public.companies;

CREATE POLICY companies_select_scoped ON public.companies
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(id))
    OR (SELECT public.bizos_is_platform_admin())
  );

CREATE POLICY companies_select_public_anon ON public.companies
  FOR SELECT TO anon
  USING (public_visibility = true);

CREATE POLICY companies_update_scoped ON public.companies
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(id))
    OR (SELECT public.bizos_is_platform_admin())
  )
  WITH CHECK (
    (SELECT public.bizos_is_company_member(id))
    OR (SELECT public.bizos_is_platform_admin())
  );

-- The existing generic updated_at trigger targets companies, but the actual
-- companies schema has no updated_at column. Remove that invalid trigger so
-- permitted company updates do not fail at runtime.
DROP TRIGGER IF EXISTS handle_updated_at ON public.companies;

-- Owners/admins may edit the fields granted to them. Staff members may update
-- governance_score only; column grants alone cannot express this role distinction.
CREATE OR REPLACE FUNCTION public.guard_company_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (SELECT public.bizos_is_platform_admin())
     OR (SELECT public.bizos_is_company_owner(OLD.id)) THEN
    RETURN NEW;
  END IF;

  IF NOT (SELECT public.bizos_is_company_member(OLD.id))
     OR NEW.id IS DISTINCT FROM OLD.id
     OR NEW.founder_id IS DISTINCT FROM OLD.founder_id THEN
    RAISE EXCEPTION 'Company update is outside the caller membership scope'
      USING ERRCODE = '42501';
  END IF;

  IF (to_jsonb(NEW) - 'governance_score')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'governance_score') THEN
    RAISE EXCEPTION 'Company members may update governance_score only'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS companies_update_guard ON public.companies;
CREATE TRIGGER companies_update_guard
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.guard_company_update();
REVOKE ALL ON FUNCTION public.guard_company_update() FROM PUBLIC, anon, authenticated;

-- Replace all remaining policies to use scalar-subquery auth checks and the
-- canonical company membership helpers. These names are stable for future audits.
DROP POLICY IF EXISTS profiles_select_self_or_admin ON public.profiles;
DROP POLICY IF EXISTS profiles_insert_self ON public.profiles;
DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_select_self_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.bizos_is_platform_admin()));
CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role IN ('founder', 'investor', 'agent')
  );
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS companies_insert_founder ON public.companies;
DROP POLICY IF EXISTS companies_delete_admin ON public.companies;
CREATE POLICY companies_insert_founder ON public.companies
  FOR INSERT TO authenticated
  WITH CHECK (founder_id = (SELECT auth.uid()));
CREATE POLICY companies_delete_admin ON public.companies
  FOR DELETE TO authenticated
  USING ((SELECT public.bizos_is_platform_admin()));

DROP POLICY IF EXISTS staff_members_select_scoped ON public.staff_members;
DROP POLICY IF EXISTS staff_members_insert_owner ON public.staff_members;
DROP POLICY IF EXISTS staff_members_update_owner ON public.staff_members;
DROP POLICY IF EXISTS staff_members_delete_owner ON public.staff_members;
CREATE POLICY staff_members_select_scoped ON public.staff_members
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY staff_members_insert_owner ON public.staff_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY staff_members_update_owner ON public.staff_members
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  )
  WITH CHECK (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY staff_members_delete_owner ON public.staff_members
  FOR DELETE TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );

DROP POLICY IF EXISTS agents_admin_only ON public.agents;
CREATE POLICY agents_admin_only ON public.agents
  FOR ALL TO authenticated
  USING ((SELECT public.bizos_is_platform_admin()))
  WITH CHECK ((SELECT public.bizos_is_platform_admin()));

DROP POLICY IF EXISTS agent_requests_company_members ON public.agent_requests;
DROP POLICY IF EXISTS agent_requests_create_company_members ON public.agent_requests;
DROP POLICY IF EXISTS agent_requests_update_owner_admin ON public.agent_requests;
DROP POLICY IF EXISTS agent_requests_delete_admin ON public.agent_requests;
CREATE POLICY agent_requests_company_members ON public.agent_requests
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY agent_requests_create_company_members ON public.agent_requests
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.bizos_is_company_member(company_id)));
CREATE POLICY agent_requests_update_owner_admin ON public.agent_requests
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  )
  WITH CHECK (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY agent_requests_delete_admin ON public.agent_requests
  FOR DELETE TO authenticated
  USING ((SELECT public.bizos_is_platform_admin()));

DROP POLICY IF EXISTS invoices_select_company_owner ON public.invoices;
CREATE POLICY invoices_select_company_owner ON public.invoices
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );

DROP POLICY IF EXISTS payments_select_company_owner ON public.payments;
DROP POLICY IF EXISTS subscriptions_select_company_owner ON public.subscriptions;
DROP POLICY IF EXISTS audit_logs_select_company_owner ON public.audit_logs;
CREATE POLICY payments_select_company_owner ON public.payments
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY subscriptions_select_company_owner ON public.subscriptions
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY audit_logs_select_company_owner ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    company_id IS NOT NULL
    AND (
      (SELECT public.bizos_is_company_owner(company_id))
      OR (SELECT public.bizos_is_platform_admin())
    )
  );

DROP POLICY IF EXISTS access_requests_select_scoped ON public.access_requests;
DROP POLICY IF EXISTS access_requests_insert_self ON public.access_requests;
DROP POLICY IF EXISTS access_requests_update_company_owner ON public.access_requests;
CREATE POLICY access_requests_select_scoped ON public.access_requests
  FOR SELECT TO authenticated
  USING (
    investor_id = (SELECT auth.uid())
    OR (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY access_requests_insert_self ON public.access_requests
  FOR INSERT TO authenticated
  WITH CHECK (investor_id = (SELECT auth.uid()));
CREATE POLICY access_requests_update_company_owner ON public.access_requests
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  )
  WITH CHECK (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );

DROP POLICY IF EXISTS data_access_logs_select_company_owner ON public.data_access_logs;
CREATE POLICY data_access_logs_select_company_owner ON public.data_access_logs
  FOR SELECT TO authenticated
  USING (
    company_id IS NOT NULL
    AND (
      (SELECT public.bizos_is_company_owner(company_id))
      OR (SELECT public.bizos_is_platform_admin())
    )
  );

DROP POLICY IF EXISTS governance_documents_select_members ON public.governance_documents;
DROP POLICY IF EXISTS governance_documents_insert_members ON public.governance_documents;
DROP POLICY IF EXISTS governance_documents_update_owner ON public.governance_documents;
DROP POLICY IF EXISTS governance_documents_delete_owner ON public.governance_documents;
CREATE POLICY governance_documents_select_members ON public.governance_documents
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY governance_documents_insert_members ON public.governance_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT public.bizos_is_company_member(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY governance_documents_update_owner ON public.governance_documents
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  )
  WITH CHECK (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY governance_documents_delete_owner ON public.governance_documents
  FOR DELETE TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );

DROP POLICY IF EXISTS service_tokens_select_owner ON public.service_tokens;
CREATE POLICY service_tokens_select_owner ON public.service_tokens
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_owner(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );

DROP POLICY IF EXISTS document_permissions_select_members ON public.document_permissions;
DROP POLICY IF EXISTS document_permissions_insert_owner ON public.document_permissions;
DROP POLICY IF EXISTS document_permissions_delete_owner ON public.document_permissions;
CREATE POLICY document_permissions_select_members ON public.document_permissions
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.governance_documents d
    WHERE d.id = document_permissions.document_id
      AND (
        (SELECT public.bizos_is_company_member(d.company_id))
        OR (SELECT public.bizos_is_platform_admin())
      )
  ));
CREATE POLICY document_permissions_insert_owner ON public.document_permissions
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1
    FROM public.governance_documents d
    JOIN public.staff_members sm
      ON sm.company_id = d.company_id
     AND sm.user_id = document_permissions.staff_id
    WHERE d.id = document_permissions.document_id
      AND (
        (SELECT public.bizos_is_company_owner(d.company_id))
        OR (SELECT public.bizos_is_platform_admin())
      )
  ));
CREATE POLICY document_permissions_delete_owner ON public.document_permissions
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.governance_documents d
    WHERE d.id = document_permissions.document_id
      AND (
        (SELECT public.bizos_is_company_owner(d.company_id))
        OR (SELECT public.bizos_is_platform_admin())
      )
  ));

DROP POLICY IF EXISTS activity_feed_select_members ON public.activity_feed;
DROP POLICY IF EXISTS activity_feed_insert_actor ON public.activity_feed;
CREATE POLICY activity_feed_select_members ON public.activity_feed
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY activity_feed_insert_actor ON public.activity_feed
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = (SELECT auth.uid())
    AND (SELECT public.bizos_is_company_member(company_id))
  );

DROP POLICY IF EXISTS team_messages_select_members ON public.team_messages;
DROP POLICY IF EXISTS team_messages_insert_sender ON public.team_messages;
CREATE POLICY team_messages_select_members ON public.team_messages
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(company_id))
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY team_messages_insert_sender ON public.team_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (SELECT auth.uid())
    AND (SELECT public.bizos_is_company_member(company_id))
    AND (
      document_id IS NULL OR EXISTS (
        SELECT 1
        FROM public.governance_documents d
        WHERE d.id = team_messages.document_id
          AND d.company_id = team_messages.company_id
      )
    )
  );

-- Investor invitation and permission tables intentionally have RLS enabled with
-- no browser policies: the investor-invitations and vault-access Edge Functions
-- access them only through the service role after verifying the caller's identity.

-- Accept invitations atomically. This closes the race where a concurrent revoke
-- could otherwise be overwritten by the vault Edge Function after its initial read.
CREATE OR REPLACE FUNCTION public.accept_investor_invitation(
  p_invitation_id uuid,
  p_user_id uuid,
  p_email text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_identity_id uuid;
BEGIN
  SELECT ii.id
    INTO v_identity_id
    FROM public.investor_identities ii
   WHERE ii.user_id = p_user_id
     AND ii.email_normalized = lower(btrim(p_email));

  IF v_identity_id IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.investor_invitations i
     SET investor_identity_id = v_identity_id,
         status = 'accepted',
         accepted_at = COALESCE(i.accepted_at, now())
   WHERE i.id = p_invitation_id
     AND i.invited_email_normalized = lower(btrim(p_email))
     AND i.status IN ('pending', 'accepted')
     AND i.expires_at > now();

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_investor_invitation(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_investor_invitation(uuid, uuid, text)
  TO service_role;

-- A company member must not be able to attach a document belonging to another
-- company to an agent request, even if they know or guess its UUID.
CREATE OR REPLACE FUNCTION public.guard_agent_request_company_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.document_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.governance_documents d
    WHERE d.id = NEW.document_id
      AND d.company_id = NEW.company_id
  ) THEN
    RAISE EXCEPTION 'Agent request document must belong to the same company'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS agent_request_company_scope_guard ON public.agent_requests;
CREATE TRIGGER agent_request_company_scope_guard
  BEFORE INSERT OR UPDATE OF company_id, document_id
  ON public.agent_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_agent_request_company_scope();

REVOKE ALL ON FUNCTION public.guard_agent_request_company_scope()
  FROM PUBLIC, anon, authenticated;

-- Agent records contain private contact and commission fields. Keep full records
-- admin-only, allow an authenticated agent to read only their own record, and
-- expose a deliberately limited public directory view for marketplace browsing.
ALTER TABLE public.agents
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS agents_user_id_uidx
  ON public.agents(user_id);

DROP POLICY IF EXISTS agents_admin_only ON public.agents;
DROP POLICY IF EXISTS agents_select_admin_or_self ON public.agents;
DROP POLICY IF EXISTS agents_insert_admin ON public.agents;
DROP POLICY IF EXISTS agents_update_admin ON public.agents;
DROP POLICY IF EXISTS agents_delete_admin ON public.agents;

CREATE POLICY agents_select_admin_or_self ON public.agents
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.bizos_is_platform_admin())
  );
CREATE POLICY agents_insert_admin ON public.agents
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.bizos_is_platform_admin()));
CREATE POLICY agents_update_admin ON public.agents
  FOR UPDATE TO authenticated
  USING ((SELECT public.bizos_is_platform_admin()))
  WITH CHECK ((SELECT public.bizos_is_platform_admin()));
CREATE POLICY agents_delete_admin ON public.agents
  FOR DELETE TO authenticated
  USING ((SELECT public.bizos_is_platform_admin()));

CREATE OR REPLACE VIEW public.public_agent_directory
WITH (security_barrier = true)
AS
SELECT id, full_name, country, status, created_at
FROM public.agents
WHERE status = 'active';

REVOKE ALL ON public.public_agent_directory FROM PUBLIC;
GRANT SELECT ON public.public_agent_directory TO anon, authenticated;

-- Assigned agents can see only the requests explicitly assigned to their
-- linked agent record. Company members/admins retain their existing visibility.
DROP POLICY IF EXISTS agent_requests_company_members ON public.agent_requests;
CREATE POLICY agent_requests_company_members ON public.agent_requests
  FOR SELECT TO authenticated
  USING (
    (SELECT public.bizos_is_company_member(company_id))
    OR (SELECT public.bizos_is_platform_admin())
    OR EXISTS (
      SELECT 1
      FROM public.agents a
      WHERE a.id = agent_requests.agent_id
        AND a.user_id = (SELECT auth.uid())
        AND a.status = 'active'
    )
  );


-- Explicit deny policies document the intentional service-role-only access
-- model and prevent "RLS enabled, no policy" lint warnings. Browser roles
-- remain unable to access these tables; service_role bypasses RLS.
DROP POLICY IF EXISTS investor_identities_deny_browser ON public.investor_identities;
CREATE POLICY investor_identities_deny_browser
  ON public.investor_identities FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS investor_invitations_deny_browser ON public.investor_invitations;
CREATE POLICY investor_invitations_deny_browser
  ON public.investor_invitations FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS investor_document_permissions_deny_browser ON public.investor_document_permissions;
CREATE POLICY investor_document_permissions_deny_browser
  ON public.investor_document_permissions FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);
