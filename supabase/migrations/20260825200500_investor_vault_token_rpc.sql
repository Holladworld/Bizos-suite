CREATE OR REPLACE FUNCTION public.get_investor_vault_by_token(p_token text)
RETURNS TABLE (
  company_id uuid,
  company_name text,
  company_slug text,
  investor_email text,
  token_expires_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.id, c.name, c.slug, t.investor_email, t.expires_at
  FROM public.investor_tokens t
  JOIN public.companies c ON c.id = t.company_id
  WHERE t.token = p_token
    AND t.status = 'active'
    AND t.expires_at > now()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_investor_vault_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_investor_vault_by_token(text) TO anon, authenticated;
