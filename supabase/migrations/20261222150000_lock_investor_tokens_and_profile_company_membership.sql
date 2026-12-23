-- Schema-correct profile hardening for the live BizOS model.
-- The schema has no investor_tokens table and no profiles.company_id column.
-- Ownership is companies.founder_id; staff membership is staff_members.

REVOKE UPDATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (full_name, phone, id_type, id_number, home_address, fund_name, stage_focus, check_size)
  ON TABLE public.profiles TO authenticated;

DROP FUNCTION IF EXISTS public.update_profile_safe(text, text, text, uuid);
DROP FUNCTION IF EXISTS public.update_profile_safe(text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.update_profile_safe(
  p_full_name text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_id_type text DEFAULT NULL,
  p_id_number text DEFAULT NULL,
  p_home_address text DEFAULT NULL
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

  UPDATE public.profiles
     SET full_name = COALESCE(p_full_name, full_name),
         phone = COALESCE(p_phone, phone),
         id_type = COALESCE(p_id_type, id_type),
         id_number = COALESCE(p_id_number, id_number),
         home_address = COALESCE(p_home_address, home_address)
   WHERE id = caller_id;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Profile not found');
  END IF;
  RETURN json_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.update_profile_safe(text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_profile_safe(text, text, text, text, text) TO authenticated;
