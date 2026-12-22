-- Close the public investor-token read path and enforce company membership
-- for profile company assignments. Investor access is served by the vault-access
-- Edge Function, which validates the supplied token without exposing token rows.

-- No public client role should be able to enumerate investor token records.
DROP POLICY IF EXISTS "public_select_active_token" ON public.investor_tokens;
DROP POLICY IF EXISTS "public_select_by_token" ON public.investor_tokens;
REVOKE SELECT ON TABLE public.investor_tokens FROM PUBLIC, anon;

-- Remove the table-level UPDATE grant: a table-level grant overrides a
-- column-level revoke. Re-grant only the non-sensitive profile columns that
-- the client may edit directly; company_id is changed only by the RPC below.
REVOKE UPDATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (full_name, phone, id_verification)
  ON TABLE public.profiles TO authenticated;

-- Replace the previous SECURITY DEFINER RPC, which accepted any company_id.
CREATE OR REPLACE FUNCTION public.update_profile_safe(
  p_full_name text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_id_verification text DEFAULT NULL,
  p_company_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid := auth.uid();
BEGIN
  IF caller_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  -- A profile may only be associated with a company it owns or a company
  -- for which an owner-created staff membership already exists.
  IF p_company_id IS NOT NULL AND NOT (
    EXISTS (
      SELECT 1
      FROM public.companies c
      WHERE c.id = p_company_id
        AND c.owner_id = caller_id
    )
    OR EXISTS (
      SELECT 1
      FROM public.staff s
      WHERE s.company_id = p_company_id
        AND s.profile_id = caller_id
    )
  ) THEN
    RETURN json_build_object('error', 'Company membership could not be verified');
  END IF;

  UPDATE public.profiles
  SET
    full_name = COALESCE(p_full_name, full_name),
    phone = COALESCE(p_phone, phone),
    id_verification = COALESCE(p_id_verification, id_verification),
    company_id = COALESCE(p_company_id, company_id),
    updated_at = now()
  WHERE id = caller_id;

  RETURN json_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.update_profile_safe(text, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_profile_safe(text, text, text, uuid) TO authenticated;
