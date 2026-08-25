/* QA-013: Agent/Investor permission isolation.
   Agents are identified by the authenticated email matching agent_partners.email.
   Investors must use a specific token; the token table is no longer enumerable by anon.
*/

-- Agent requests: company owners/admins plus the assigned agent may read.
DROP POLICY IF EXISTS "agent_select_assigned_requests" ON public.agent_requests;
CREATE POLICY "agent_select_assigned_requests" ON public.agent_requests
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.agent_partners a
    JOIN auth.users u ON lower(u.email) = lower(a.email)
    WHERE a.id = agent_requests.agent_id
      AND u.id = auth.uid()
      AND a.status = 'Active'
  )
);

DROP POLICY IF EXISTS "agent_update_assigned_requests" ON public.agent_requests;
CREATE POLICY "agent_update_assigned_requests" ON public.agent_requests
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.agent_partners a
    JOIN auth.users u ON lower(u.email) = lower(a.email)
    WHERE a.id = agent_requests.agent_id
      AND u.id = auth.uid()
      AND a.status = 'Active'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.agent_partners a
    JOIN auth.users u ON lower(u.email) = lower(a.email)
    WHERE a.id = agent_requests.agent_id
      AND u.id = auth.uid()
      AND a.status = 'Active'
  )
);

-- Agent draft files: assigned agents can access only their own requests.
DROP POLICY IF EXISTS "agent_request_files_select_assigned" ON public.agent_request_files;
CREATE POLICY "agent_request_files_select_assigned" ON public.agent_request_files
FOR SELECT TO authenticated
USING (
  uploaded_by = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.agent_requests r
    JOIN public.agent_partners a ON a.id = r.agent_id
    JOIN auth.users u ON lower(u.email) = lower(a.email)
    WHERE r.id = agent_request_files.request_id
      AND u.id = auth.uid()
      AND a.status = 'Active'
  )
  OR EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.id = agent_request_files.company_id AND c.owner_id = auth.uid()
  )
);

-- Investor token enumeration is not a permission boundary. Remove public table reads.
DROP POLICY IF EXISTS "public_select_active_token" ON public.investor_tokens;
DROP POLICY IF EXISTS "public_select_by_token" ON public.investor_tokens;

-- Public vault clients should validate a supplied token through the existing application API/RPC,
-- not enumerate investor_tokens with an unrestricted SELECT policy.
REVOKE SELECT ON public.investor_tokens FROM anon;

-- Company owners retain token management; admins retain platform access through existing policies.
