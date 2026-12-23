-- Schema-correct profile and investor-token hardening.
-- The live BizOS schema has no investor_tokens table, no profiles.company_id,
-- and uses companies.founder_id plus staff_members(user_id, company_id).
-- RLS for the existing application tables is applied in the companion migration.

-- Restrict direct profile updates to fields that actually exist in this schema.
REVOKE UPDATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (full_name, phone, id_type, id_number, home_address, fund_name, stage_focus, check_size)
  ON TABLE public.profiles TO authenticated;

-- Profile writes must remain self-scoped. This function deliberately does not
-- accept or assign a company_id: company ownership is represented by
-- companies.founder_id and staff access by staff_members.
CREATE OR REPLACE FUNCTION public.update_profile_safe(
  p_full_name text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_id_verification text DEFAULT NULL,
  p_company_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_id uuid := auth.uid();
BEGIN
  IF caller_id IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;

  IF p_company_id IS NOT NULL THEN
    RETURN json_build_object('error', 'Company membership is managed through company ownership and staff membership');
  END IF;

  UPDATE public.profiles
     SET full_name = COALESCE(p_full_name, full_name),
         phone = COALESCE(p_phone, phone)
   WHERE id = caller_id;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Profile not found');
  END IF;
  RETURN json_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.update_profile_safe(text, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_profile_safe(text, text, text, uuid) TO authenticated;
