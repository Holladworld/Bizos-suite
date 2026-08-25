/* QA-013: permission isolation
   - Link agent partners to auth users so assigned-agent checks are enforceable.
   - Restrict agent requests to company owners, platform admins, or the assigned agent.
   - Restrict request files to the company owner/admin or assigned agent.
   - Replace public investor-token table reads with a narrowly scoped token lookup RPC.
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'agent_partners' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.agent_partners ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_partners_user_id
  ON public.agent_partners(user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.agent_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_agent_requests" ON public.agent_requests;
CREATE POLICY "select_scoped_agent_requests" ON public.agent_requests FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.companies c WHERE c.id = agent_requests.company_id AND c.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (SELECT 1 FROM public.agent_partners ap WHERE ap.id = agent_requests.agent_id AND ap.user_id = auth.uid())
);

DROP POLICY IF EXISTS "update_own_agent_requests" ON public.agent_requests;
CREATE POLICY "update_scoped_agent_requests" ON public.agent_requests FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.companies c WHERE c.id = agent_requests.company_id AND c.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (SELECT 1 FROM public.agent_partners ap WHERE ap.id = agent_requests.agent_id AND ap.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.companies c WHERE c.id = agent_requests.company_id AND c.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (SELECT 1 FROM public.agent_partners ap WHERE ap.id = agent_requests.agent_id AND ap.user_id = auth.uid())
);

ALTER TABLE public.agent_request_files ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "agent_request_files_select_company_members" ON public.agent_request_files;
DROP POLICY IF EXISTS "agent_request_files_insert_agent" ON public.agent_request_files;
DROP POLICY IF EXISTS "agent_request_files_update_owner" ON public.agent_request_files;

CREATE POLICY "agent_request_files_select_scoped" ON public.agent_request_files FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.companies c WHERE c.id = agent_request_files.company_id AND c.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (
    SELECT 1 FROM public.agent_requests ar
    JOIN public.agent_partners ap ON ap.id = ar.agent_id
    WHERE ar.id = agent_request_files.request_id AND ap.user_id = auth.uid()
  )
);

CREATE POLICY "agent_request_files_insert_scoped" ON public.agent_request_files FOR INSERT
TO authenticated WITH CHECK (
  uploaded_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.agent_requests ar
    JOIN public.agent_partners ap ON ap.id = ar.agent_id
    WHERE ar.id = agent_request_files.request_id AND ap.user_id = auth.uid()
  )
);

CREATE POLICY "agent_request_files_update_scoped" ON public.agent_request_files FOR UPDATE
TO authenticated USING (
  uploaded_by = auth.uid()
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
) WITH CHECK (
  uploaded_by = auth.uid()
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

-- Never expose the investor token table directly to anonymous users.
DROP POLICY IF EXISTS "public_select_active_token" ON public.investor_tokens;

CREATE OR REPLACE FUNCTION public.get_investor_vault_by_token(lookup_token text)
RETURNS TABLE (
  id uuid,
  company_id uuid,
  investor_email text,
  investor_name text,
  status text,
  expires_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT it.id, it.company_id, it.investor_email, it.investor_name, it.status, it.expires_at
  FROM public.investor_tokens it
  WHERE it.token = lookup_token
    AND it.status = 'active'
    AND (it.expires_at IS NULL OR it.expires_at > now())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_investor_vault_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_investor_vault_by_token(text) TO anon, authenticated;
