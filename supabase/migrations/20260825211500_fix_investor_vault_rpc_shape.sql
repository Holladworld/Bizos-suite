DROP FUNCTION IF EXISTS public.get_investor_vault_by_token(text);

CREATE FUNCTION public.get_investor_vault_by_token(lookup_token text)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  country text,
  currency text,
  industry text,
  governance_score integer,
  readiness_score integer,
  investor_email text,
  investor_name text,
  status text,
  expires_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.name,
    c.slug,
    c.country,
    c.currency,
    c.industry,
    c.governance_score,
    c.readiness_score,
    it.investor_email,
    it.investor_name,
    it.status,
    it.expires_at
  FROM public.investor_tokens it
  JOIN public.companies c ON c.id = it.company_id
  WHERE it.token = lookup_token
    AND it.status = 'active'
    AND (it.expires_at IS NULL OR it.expires_at > now())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_investor_vault_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_investor_vault_by_token(text) TO anon, authenticated;
