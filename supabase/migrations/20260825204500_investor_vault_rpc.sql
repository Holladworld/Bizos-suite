CREATE OR REPLACE FUNCTION public.get_investor_vault_documents(lookup_token text)
RETURNS TABLE (
  id uuid,
  label text,
  category integer,
  status text,
  file_url text,
  file_name text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT gd.id, gd.label, gd.category, gd.status, gd.file_url, gd.file_name, gd.created_at, gd.updated_at
  FROM public.governance_documents gd
  JOIN public.investor_tokens it ON it.company_id = gd.company_id
  WHERE it.token = lookup_token
    AND it.status = 'active'
    AND (it.expires_at IS NULL OR it.expires_at > now())
    AND gd.status IN ('verified', 'awaiting')
  ORDER BY gd.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_investor_vault_documents(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_investor_vault_documents(text) TO anon, authenticated;
