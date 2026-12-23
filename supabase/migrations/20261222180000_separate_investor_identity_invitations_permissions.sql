-- Separate investor identity, invitation lifecycle, and document-level permissions.
-- Access is mediated by Edge Functions using the service role; browser roles cannot
-- read or mutate these records directly.

CREATE TABLE IF NOT EXISTS public.investor_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  email_normalized text GENERATED ALWAYS AS (lower(btrim(email))) STORED,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS investor_identities_email_normalized_uidx
  ON public.investor_identities(email_normalized);

CREATE TABLE IF NOT EXISTS public.investor_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  investor_identity_id uuid REFERENCES public.investor_identities(id) ON DELETE SET NULL,
  invited_email text NOT NULL,
  invited_email_normalized text GENERATED ALWAYS AS (lower(btrim(invited_email))) STORED,
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','revoked','expired')),
  invited_by uuid NOT NULL REFERENCES auth.users(id),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by uuid
);
CREATE INDEX IF NOT EXISTS investor_invitations_company_created_idx
  ON public.investor_invitations(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS investor_invitations_email_idx
  ON public.investor_invitations(invited_email_normalized);

CREATE TABLE IF NOT EXISTS public.investor_document_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.investor_invitations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.governance_documents(id) ON DELETE CASCADE,
  can_view boolean NOT NULL DEFAULT true,
  can_download boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(invitation_id, document_id),
  CHECK (NOT can_download OR can_view)
);
CREATE INDEX IF NOT EXISTS investor_document_permissions_invitation_idx
  ON public.investor_document_permissions(invitation_id);

ALTER TABLE public.investor_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investor_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investor_document_permissions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.investor_identities FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.investor_invitations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.investor_document_permissions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.investor_identities TO service_role;
GRANT ALL ON public.investor_invitations TO service_role;
GRANT ALL ON public.investor_document_permissions TO service_role;

COMMENT ON TABLE public.investor_identities IS
  'Verified BizOS investor accounts. Identity is independent of any one company invitation.';
COMMENT ON TABLE public.investor_invitations IS
  'Company-scoped, revocable invitations. token_hash stores only a SHA-256 digest; raw token is returned once.';
COMMENT ON TABLE public.investor_document_permissions IS
  'Per-invitation document permissions; access never implies access to all company documents.';

-- Keep the invitation's company boundary intact even if a future server-side
-- caller accidentally attempts to attach a document from another company.
CREATE OR REPLACE FUNCTION public.enforce_investor_document_company()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  invitation_company uuid;
  document_company uuid;
BEGIN
  SELECT company_id INTO invitation_company
    FROM public.investor_invitations WHERE id = NEW.invitation_id;
  SELECT company_id INTO document_company
    FROM public.governance_documents WHERE id = NEW.document_id;
  IF invitation_company IS NULL OR document_company IS NULL
     OR invitation_company <> document_company THEN
    RAISE EXCEPTION 'Investor permission document must belong to the invitation company';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS investor_document_company_guard ON public.investor_document_permissions;
CREATE TRIGGER investor_document_company_guard
  BEFORE INSERT OR UPDATE OF invitation_id, document_id
  ON public.investor_document_permissions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_investor_document_company();

REVOKE ALL ON FUNCTION public.enforce_investor_document_company() FROM PUBLIC, anon, authenticated;
