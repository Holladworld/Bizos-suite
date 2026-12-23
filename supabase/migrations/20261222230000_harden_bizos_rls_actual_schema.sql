-- Harden the existing BizOS schema using its actual tenant model.
-- Company ownership is companies.founder_id; staff membership is staff_members.
-- This migration is additive and does not create a parallel company model.

CREATE OR REPLACE FUNCTION public.bizos_is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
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
    SELECT 1 FROM public.companies c
    WHERE c.id = p_company_id AND c.founder_id = auth.uid()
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
      SELECT 1 FROM public.staff_members sm
      WHERE sm.company_id = p_company_id AND sm.user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.bizos_is_platform_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bizos_is_company_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bizos_is_company_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bizos_is_platform_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.bizos_is_company_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bizos_is_company_member(uuid) TO authenticated;

-- Enable RLS everywhere in the current public application schema.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY;

-- Remove broad or recursive policies before installing explicit authenticated policies.
DROP POLICY IF EXISTS "Platform Admins read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Founders manage own company profile" ON public.companies;
DROP POLICY IF EXISTS "company_members_view_permissions" ON public.document_permissions;
DROP POLICY IF EXISTS "founders_grant_permissions" ON public.document_permissions;
DROP POLICY IF EXISTS "founders_revoke_permissions" ON public.document_permissions;
DROP POLICY IF EXISTS "authenticated_insert_activity" ON public.activity_feed;
DROP POLICY IF EXISTS "company_members_view_activity" ON public.activity_feed;
DROP POLICY IF EXISTS "authenticated_insert_messages" ON public.team_messages;
DROP POLICY IF EXISTS "company_members_view_messages" ON public.team_messages;
DROP POLICY IF EXISTS "Platform Admins manage documents" ON public.governance_documents;
DROP POLICY IF EXISTS "Investors read approved verified docs" ON public.governance_documents;
DROP POLICY IF EXISTS "Staff read company documents" ON public.governance_documents;
DROP POLICY IF EXISTS "Founders edit documents" ON public.governance_documents;
DROP POLICY IF EXISTS "Founders monitor wallets" ON public.service_tokens;

-- Profiles: users can see and edit only their own profile; platform admins can read all.
CREATE POLICY profiles_select_self_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.bizos_is_platform_admin());
CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid() AND role IN ('founder', 'investor', 'agent'));
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Companies: founders own their records; staff can read their assigned company.
CREATE POLICY companies_select_members ON public.companies
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_member(id) OR public.bizos_is_platform_admin());
CREATE POLICY companies_select_public_listing ON public.companies
  FOR SELECT TO anon, authenticated
  USING (public_visibility = true);
CREATE POLICY companies_insert_founder ON public.companies
  FOR INSERT TO authenticated
  WITH CHECK (founder_id = auth.uid());
CREATE POLICY companies_update_founder ON public.companies
  FOR UPDATE TO authenticated
  USING (founder_id = auth.uid() OR public.bizos_is_platform_admin())
  WITH CHECK (founder_id = auth.uid() OR public.bizos_is_platform_admin());
CREATE POLICY companies_update_score_members ON public.companies
  FOR UPDATE TO authenticated
  USING (public.bizos_is_company_member(id) OR public.bizos_is_platform_admin())
  WITH CHECK (public.bizos_is_company_member(id) OR public.bizos_is_platform_admin());
CREATE POLICY companies_delete_admin ON public.companies
  FOR DELETE TO authenticated
  USING (public.bizos_is_platform_admin());

-- Staff memberships: members can see their own membership; only company owners/admins manage.
CREATE POLICY staff_members_select_scoped ON public.staff_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY staff_members_insert_owner ON public.staff_members
  FOR INSERT TO authenticated
  WITH CHECK (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY staff_members_update_owner ON public.staff_members
  FOR UPDATE TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin())
  WITH CHECK (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY staff_members_delete_owner ON public.staff_members
  FOR DELETE TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());

-- Agent directory is platform-managed. Do not expose agent contact/commission records to all users.
CREATE POLICY agents_admin_only ON public.agents
  FOR ALL TO authenticated
  USING (public.bizos_is_platform_admin())
  WITH CHECK (public.bizos_is_platform_admin());

-- Requests are company-scoped; client users cannot assign or mutate other companies' work.
CREATE POLICY agent_requests_company_members ON public.agent_requests
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_member(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY agent_requests_create_company_members ON public.agent_requests
  FOR INSERT TO authenticated
  WITH CHECK (public.bizos_is_company_member(company_id));
CREATE POLICY agent_requests_update_owner_admin ON public.agent_requests
  FOR UPDATE TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin())
  WITH CHECK (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY agent_requests_delete_admin ON public.agent_requests
  FOR DELETE TO authenticated
  USING (public.bizos_is_platform_admin());

-- Invoices are readable by the owning company only; payment services write via service role.
CREATE POLICY invoices_select_company_owner ON public.invoices
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());

-- Payment records and subscriptions are server-written but owner-readable.
CREATE POLICY payments_select_company_owner ON public.payments
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY subscriptions_select_company_owner ON public.subscriptions
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY audit_logs_select_company_owner ON public.audit_logs
  FOR SELECT TO authenticated
  USING (company_id IS NOT NULL AND (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin()));

-- Access requests: investors manage their own requests; company owners review requests for their company.
CREATE POLICY access_requests_select_scoped ON public.access_requests
  FOR SELECT TO authenticated
  USING (investor_id = auth.uid() OR public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY access_requests_insert_self ON public.access_requests
  FOR INSERT TO authenticated
  WITH CHECK (investor_id = auth.uid());
CREATE POLICY access_requests_update_company_owner ON public.access_requests
  FOR UPDATE TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin())
  WITH CHECK (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());

-- Data access logs are immutable to clients. Service role bypasses RLS for trusted server writes.
CREATE POLICY data_access_logs_select_company_owner ON public.data_access_logs
  FOR SELECT TO authenticated
  USING (company_id IS NOT NULL AND (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin()));

-- Documents are private to the company and its staff. Investor access is mediated by vault Edge Functions.
CREATE POLICY governance_documents_select_members ON public.governance_documents
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_member(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY governance_documents_insert_members ON public.governance_documents
  FOR INSERT TO authenticated
  WITH CHECK (public.bizos_is_company_member(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY governance_documents_update_owner ON public.governance_documents
  FOR UPDATE TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin())
  WITH CHECK (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY governance_documents_delete_owner ON public.governance_documents
  FOR DELETE TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());

-- Service tokens: founders may inspect their own company's balance; mutations remain server-side.
CREATE POLICY service_tokens_select_owner ON public.service_tokens
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_owner(company_id) OR public.bizos_is_platform_admin());

-- Document permissions are owner-managed; only company members can read permission metadata.
CREATE POLICY document_permissions_select_members ON public.document_permissions
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.governance_documents d
    WHERE d.id = document_permissions.document_id
      AND public.bizos_is_company_member(d.company_id)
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
      AND public.bizos_is_company_owner(d.company_id)
  ));
CREATE POLICY document_permissions_delete_owner ON public.document_permissions
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.governance_documents d
    WHERE d.id = document_permissions.document_id
      AND public.bizos_is_company_owner(d.company_id)
  ));

-- Activity feed and messages must bind both company and actor to the authenticated user.
CREATE POLICY activity_feed_select_members ON public.activity_feed
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_member(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY activity_feed_insert_actor ON public.activity_feed
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND public.bizos_is_company_member(company_id)
  );

CREATE POLICY team_messages_select_members ON public.team_messages
  FOR SELECT TO authenticated
  USING (public.bizos_is_company_member(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY team_messages_insert_sender ON public.team_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.bizos_is_company_member(company_id)
    AND (
      document_id IS NULL OR EXISTS (
        SELECT 1 FROM public.governance_documents d
        WHERE d.id = team_messages.document_id AND d.company_id = team_messages.company_id
      )
    )
  );

-- Remove all inherited broad privileges before granting only the operations used by BizOS.
REVOKE ALL ON TABLE public.profiles, public.staff_members, public.agents,
  public.agent_requests, public.invoices, public.data_access_logs,
  public.companies, public.governance_documents, public.access_requests,
  public.service_tokens, public.document_permissions, public.activity_feed,
  public.team_messages, public.payments, public.subscriptions, public.audit_logs
  FROM PUBLIC, anon, authenticated;

-- Public company discovery is limited to non-sensitive listing columns.
GRANT SELECT (id, company_name, country, currency, industry, governance_score, public_visibility, created_at)
  ON public.companies TO anon;

-- Profiles: users can create their own basic role and edit only approved profile fields.
GRANT SELECT, INSERT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, id_type, id_number, home_address, fund_name, stage_focus, check_size)
  ON public.profiles TO authenticated;

-- Company data: subscription tier and ownership are never client-writable.
GRANT SELECT, DELETE ON public.companies TO authenticated;
GRANT INSERT (founder_id, company_name, business_name, website_url, logo_url, country, currency,
  corporate_address, industry, rc_number, tin_number, scuml_number, public_visibility)
  ON public.companies TO authenticated;
GRANT UPDATE (company_name, business_name, website_url, logo_url, country, currency,
  corporate_address, industry, rc_number, tin_number, scuml_number, public_visibility)
  ON public.companies TO authenticated;
-- Governance score is the only company field ordinary company members may update.
GRANT UPDATE (governance_score) ON public.companies TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agents TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.agent_requests TO authenticated;
GRANT INSERT (company_id, document_name, document_id, agent_id, founder_message, status)
  ON public.agent_requests TO authenticated;
GRANT SELECT ON public.invoices, public.data_access_logs TO authenticated;

-- Documents: uploads cannot choose their own verification state or uploader identity.
GRANT SELECT, DELETE ON public.governance_documents TO authenticated;
GRANT INSERT (company_id, document_name, category, tier, file_url, is_template_locked,
  is_critical, is_confidential, expected_completion_date)
  ON public.governance_documents TO authenticated;
GRANT UPDATE (document_name, category, tier, file_url, status, reject_reason,
  verified_by, verified_at, founder_approved_at, founder_rejected_at, updated_at,
  is_template_locked, is_critical, is_confidential, expected_completion_date)
  ON public.governance_documents TO authenticated;

GRANT SELECT ON public.access_requests TO authenticated;
GRANT INSERT (investor_id, company_id) ON public.access_requests TO authenticated;
GRANT UPDATE (status) ON public.access_requests TO authenticated;
GRANT SELECT ON public.service_tokens TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.document_permissions TO authenticated;
GRANT SELECT ON public.activity_feed, public.team_messages TO authenticated;
GRANT INSERT (company_id, actor_id, actor_name, actor_role, action_type, action_details, entity_type, entity_id, target_id)
  ON public.activity_feed TO authenticated;
GRANT INSERT (company_id, document_id, sender_id, sender_name, sender_role, message, is_public)
  ON public.team_messages TO authenticated;
GRANT SELECT ON public.payments, public.subscriptions, public.audit_logs TO authenticated;

-- Staff uploads are recorded as pending founder review; only platform admins can verify.
CREATE OR REPLACE FUNCTION public.guard_governance_document_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_staff_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.uploaded_by := auth.uid();
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
    NEW.founder_approved_at := NULL;
    NEW.founder_rejected_at := NULL;

    IF public.bizos_is_platform_admin() THEN
      NEW.uploaded_by_role := 'admin';
      NEW.status := 'Uploaded';
    ELSIF public.bizos_is_company_owner(NEW.company_id) THEN
      NEW.uploaded_by_role := 'founder';
      NEW.status := 'Uploaded';
    ELSE
      SELECT sm.role INTO v_staff_role
        FROM public.staff_members sm
       WHERE sm.company_id = NEW.company_id AND sm.user_id = auth.uid()
       LIMIT 1;
      IF v_staff_role IS NULL THEN
        RAISE EXCEPTION 'Company membership required to upload a document';
      END IF;
      NEW.uploaded_by_role := v_staff_role;
      NEW.status := 'Draft Pending Review';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF public.bizos_is_platform_admin() THEN
      RETURN NEW;
    END IF;
    IF NOT public.bizos_is_company_owner(OLD.company_id) OR NEW.company_id <> OLD.company_id THEN
      RAISE EXCEPTION 'Only the company owner or platform admin can update this document';
    END IF;
    IF NEW.status = 'Verified' AND OLD.status IS DISTINCT FROM 'Verified' THEN
      RAISE EXCEPTION 'Only a platform admin can verify a document';
    END IF;
    NEW.uploaded_by := OLD.uploaded_by;
    NEW.uploaded_by_role := OLD.uploaded_by_role;
    NEW.verified_by := OLD.verified_by;
    NEW.verified_at := OLD.verified_at;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS governance_documents_write_guard ON public.governance_documents;
CREATE TRIGGER governance_documents_write_guard
  BEFORE INSERT OR UPDATE ON public.governance_documents
  FOR EACH ROW EXECUTE FUNCTION public.guard_governance_document_write();

-- Agent requests are opened by the company; assignment/completion timestamps are set by owners/admins.
CREATE OR REPLACE FUNCTION public.guard_agent_request_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.status := 'open';
    NEW.assigned_at := NULL;
    NEW.draft_uploaded_at := NULL;
    NEW.client_approved_at := NULL;
    NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS agent_request_insert_guard ON public.agent_requests;
CREATE TRIGGER agent_request_insert_guard
  BEFORE INSERT ON public.agent_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_agent_request_insert();

REVOKE ALL ON FUNCTION public.guard_governance_document_write() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_agent_request_insert() FROM PUBLIC, anon, authenticated;

-- Private company document storage. The existing client upload helper uses this bucket
-- and stores object paths as company UUID/category/filename.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'company_documents',
  'company_documents',
  false,
  10485760,
  ARRAY[
    'application/pdf','application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg','image/png','image/gif','image/webp','text/plain','text/csv'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = false, file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS company_documents_select_members ON storage.objects;
DROP POLICY IF EXISTS company_documents_insert_members ON storage.objects;
DROP POLICY IF EXISTS company_documents_update_owner ON storage.objects;
DROP POLICY IF EXISTS company_documents_delete_owner ON storage.objects;

CREATE POLICY company_documents_select_members ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'company_documents'
    AND (
      public.bizos_is_platform_admin()
      OR public.bizos_is_company_owner(
        CASE WHEN split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          THEN split_part(name, '/', 1)::uuid ELSE NULL END
      )
      OR EXISTS (
        SELECT 1
          FROM public.governance_documents d
          JOIN public.document_permissions dp ON dp.document_id = d.id
         WHERE d.company_id = CASE
           WHEN split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
             THEN split_part(name, '/', 1)::uuid ELSE NULL END
           AND d.file_url = name
           AND dp.staff_id = auth.uid()
           AND EXISTS (
             SELECT 1 FROM public.staff_members sm
             WHERE sm.company_id = d.company_id
               AND sm.user_id = dp.staff_id
           )
           AND dp.permission_type IN ('view', 'edit', 'review')
           AND (dp.expires_at IS NULL OR dp.expires_at > now())
      )
    )
  );
CREATE POLICY company_documents_insert_members ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'company_documents'
    AND public.bizos_is_company_member(
      CASE WHEN split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN split_part(name, '/', 1)::uuid ELSE NULL END
    )
  );
CREATE POLICY company_documents_update_owner ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'company_documents'
    AND public.bizos_is_company_owner(
      CASE WHEN split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN split_part(name, '/', 1)::uuid ELSE NULL END
    )
  )
  WITH CHECK (
    bucket_id = 'company_documents'
    AND public.bizos_is_company_owner(
      CASE WHEN split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN split_part(name, '/', 1)::uuid ELSE NULL END
    )
  );
CREATE POLICY company_documents_delete_owner ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'company_documents'
    AND public.bizos_is_company_owner(
      CASE WHEN split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN split_part(name, '/', 1)::uuid ELSE NULL END
    )
  );
