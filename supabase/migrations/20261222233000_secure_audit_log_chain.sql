-- Integrity-protected, append-only audit trail for BizOS.
-- Every audit field that can affect interpretation is included in the digest.
-- A per-company sequence, protected by an advisory transaction lock, defines chain order.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Keep historical document IDs in access logs without blocking document deletion.
ALTER TABLE public.data_access_logs
  DROP CONSTRAINT IF EXISTS data_access_logs_document_id_fkey;

ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS document_id uuid,
  ADD COLUMN IF NOT EXISTS event text,
  ADD COLUMN IF NOT EXISTS target text,
  ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'info',
  ADD COLUMN IF NOT EXISTS ip_address text,
  ADD COLUMN IF NOT EXISTS user_agent text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS prev_hash text,
  ADD COLUMN IF NOT EXISTS hash text,
  ADD COLUMN IF NOT EXISTS sequence_no bigint;

ALTER TABLE public.audit_logs
  DROP CONSTRAINT IF EXISTS audit_logs_company_id_fkey,
  DROP CONSTRAINT IF EXISTS audit_logs_actor_id_fkey,
  DROP CONSTRAINT IF EXISTS audit_logs_document_id_fkey;

UPDATE public.audit_logs
   SET event = coalesce(event, action),
       metadata = coalesce(metadata, '{}'::jsonb),
       severity = coalesce(severity, 'info');

CREATE OR REPLACE FUNCTION public.bizos_audit_digest(p_payload jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions, pg_temp
AS $$
  SELECT encode(
    extensions.digest(convert_to(coalesce(p_payload, '{}'::jsonb)::text, 'UTF8'), 'sha256'),
    'hex'
  );
$$;

-- Backfill a deterministic sequence and hash chain for any rows that predate this migration.
DROP TRIGGER IF EXISTS audit_logs_set_hash ON public.audit_logs;
DROP TRIGGER IF EXISTS audit_logs_immutable ON public.audit_logs;

DO $$
DECLARE
  v_company record;
  v_row record;
  v_previous text;
  v_sequence bigint;
  v_hash text;
BEGIN
  FOR v_company IN
    SELECT DISTINCT company_id FROM public.audit_logs
  LOOP
    v_previous := NULL;
    v_sequence := 0;
    FOR v_row IN
      SELECT * FROM public.audit_logs
       WHERE company_id IS NOT DISTINCT FROM v_company.company_id
       ORDER BY created_at ASC, id ASC
    LOOP
      v_sequence := v_sequence + 1;
      v_hash := public.bizos_audit_digest(jsonb_build_object(
        'id', v_row.id,
        'company_id', v_row.company_id,
        'document_id', v_row.document_id,
        'created_at_epoch', extract(epoch FROM v_row.created_at),
        'action', v_row.action,
        'event', coalesce(v_row.event, v_row.action),
        'actor', v_row.actor,
        'actor_id', v_row.actor_id,
        'target', v_row.target,
        'details', v_row.details,
        'severity', coalesce(v_row.severity, 'info'),
        'ip_address', v_row.ip_address,
        'user_agent', v_row.user_agent,
        'metadata', coalesce(v_row.metadata, '{}'::jsonb),
        'sequence_no', v_sequence,
        'prev_hash', v_previous
      ));
      UPDATE public.audit_logs
         SET sequence_no = v_sequence,
             event = coalesce(event, action),
             metadata = coalesce(metadata, '{}'::jsonb),
             severity = coalesce(severity, 'info'),
             prev_hash = v_previous,
             hash = v_hash
       WHERE id = v_row.id;
      v_previous := v_hash;
    END LOOP;
  END LOOP;
END;
$$;

ALTER TABLE public.audit_logs
  ALTER COLUMN sequence_no SET NOT NULL,
  ALTER COLUMN event SET NOT NULL,
  ALTER COLUMN metadata SET DEFAULT '{}'::jsonb,
  ALTER COLUMN metadata SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS audit_logs_company_sequence_uidx
  ON public.audit_logs(company_id, sequence_no)
  WHERE company_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS audit_logs_platform_sequence_uidx
  ON public.audit_logs(sequence_no)
  WHERE company_id IS NULL;
CREATE INDEX IF NOT EXISTS audit_logs_company_sequence_desc_idx
  ON public.audit_logs(company_id, sequence_no DESC);

CREATE OR REPLACE FUNCTION public.bizos_audit_set_hash()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_previous text;
  v_sequence bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(
    hashtextextended(coalesce(NEW.company_id::text, 'platform'), 0)
  );

  SELECT coalesce(max(l.sequence_no), 0) + 1
    INTO v_sequence
    FROM public.audit_logs l
   WHERE l.company_id IS NOT DISTINCT FROM NEW.company_id;

  SELECT l.hash
    INTO v_previous
    FROM public.audit_logs l
   WHERE l.company_id IS NOT DISTINCT FROM NEW.company_id
   ORDER BY l.sequence_no DESC
   LIMIT 1;

  NEW.created_at := clock_timestamp();
  NEW.event := coalesce(nullif(btrim(NEW.event), ''), NEW.action);
  NEW.metadata := coalesce(NEW.metadata, '{}'::jsonb);
  NEW.severity := coalesce(NEW.severity, 'info');
  NEW.actor := coalesce(nullif(btrim(NEW.actor), ''), 'system');
  NEW.sequence_no := v_sequence;
  NEW.prev_hash := v_previous;
  NEW.hash := public.bizos_audit_digest(jsonb_build_object(
    'id', NEW.id,
    'company_id', NEW.company_id,
    'document_id', NEW.document_id,
    'created_at_epoch', extract(epoch FROM NEW.created_at),
    'action', NEW.action,
    'event', NEW.event,
    'actor', NEW.actor,
    'actor_id', NEW.actor_id,
    'target', NEW.target,
    'details', NEW.details,
    'severity', NEW.severity,
    'ip_address', NEW.ip_address,
    'user_agent', NEW.user_agent,
    'metadata', NEW.metadata,
    'sequence_no', NEW.sequence_no,
    'prev_hash', NEW.prev_hash
  ));
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.bizos_audit_immutable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'Audit log entries are append-only';
END;
$$;

CREATE TRIGGER audit_logs_set_hash
  BEFORE INSERT ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.bizos_audit_set_hash();
CREATE TRIGGER audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.bizos_audit_immutable();

CREATE OR REPLACE FUNCTION public.verify_audit_chain(p_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  r public.audit_logs%ROWTYPE;
  v_previous text := NULL;
  v_expected text;
  v_sequence bigint := 0;
BEGIN
  IF p_company_id IS NULL
     OR NOT (public.bizos_is_company_owner(p_company_id) OR public.bizos_is_platform_admin()) THEN
    RETURN false;
  END IF;

  FOR r IN
    SELECT * FROM public.audit_logs
     WHERE company_id = p_company_id
     ORDER BY sequence_no ASC
  LOOP
    v_sequence := v_sequence + 1;
    IF r.sequence_no <> v_sequence OR r.prev_hash IS DISTINCT FROM v_previous THEN
      RETURN false;
    END IF;

    v_expected := public.bizos_audit_digest(jsonb_build_object(
      'id', r.id,
      'company_id', r.company_id,
      'document_id', r.document_id,
      'created_at_epoch', extract(epoch FROM r.created_at),
      'action', r.action,
      'event', r.event,
      'actor', r.actor,
      'actor_id', r.actor_id,
      'target', r.target,
      'details', r.details,
      'severity', r.severity,
      'ip_address', r.ip_address,
      'user_agent', r.user_agent,
      'metadata', r.metadata,
      'sequence_no', r.sequence_no,
      'prev_hash', r.prev_hash
    ));
    IF r.hash IS DISTINCT FROM v_expected THEN
      RETURN false;
    END IF;
    v_previous := r.hash;
  END LOOP;
  RETURN true;
END;
$$;

-- Record investor vault access in both the access-specific table and the unified audit log.
CREATE OR REPLACE FUNCTION public.record_investor_access(
  p_company_id uuid,
  p_investor_id uuid,
  p_document_id uuid,
  p_action text,
  p_invitation_id uuid,
  p_ip_address text,
  p_user_agent text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_document_id uuid := p_document_id;
  v_investor_profile_id uuid;
BEGIN
  IF p_company_id IS NULL OR p_investor_id IS NULL OR p_action IS NULL
     OR p_action NOT IN ('investor_invitation_access', 'investor_document_url_issued') THEN
    RAISE EXCEPTION 'Invalid investor access event';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id = p_company_id) THEN
    RAISE EXCEPTION 'Company not found';
  END IF;

  IF p_action = 'investor_invitation_access' AND v_document_id IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation access event cannot reference a document';
  END IF;
  IF p_action = 'investor_document_url_issued' AND (
    v_document_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.governance_documents
       WHERE id = v_document_id AND company_id = p_company_id
    )
  ) THEN
    RAISE EXCEPTION 'Document does not belong to company';
  END IF;

  SELECT id INTO v_investor_profile_id
    FROM public.profiles
   WHERE id = p_investor_id;

  INSERT INTO public.data_access_logs(
    company_id, investor_id, document_id, action, ip_address, user_agent
  ) VALUES (
    p_company_id, v_investor_profile_id, v_document_id, p_action, p_ip_address, p_user_agent
  );

  INSERT INTO public.audit_logs(
    company_id, document_id, action, event, actor, actor_id, target,
    details, severity, ip_address, user_agent, metadata
  ) VALUES (
    p_company_id, v_document_id, p_action, p_action,
    'Investor', p_investor_id,
    coalesce(v_document_id::text, 'company vault'),
    CASE WHEN v_document_id IS NULL
      THEN 'Investor opened a company invitation'
      ELSE 'A signed document URL was issued to an invited investor'
    END,
    'info', p_ip_address, p_user_agent,
    jsonb_build_object('invitation_id', p_invitation_id)
  );

  RETURN true;
END;
$$;

-- Governance document mutations are logged in the same transaction as the document change.
CREATE OR REPLACE FUNCTION public.audit_governance_document_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_doc public.governance_documents%ROWTYPE;
  v_actor_id uuid;
  v_actor text;
  v_action text;
  v_details text;
  v_before_status text;
  v_after_status text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_doc := OLD;
    v_action := 'document.deleted';
    v_details := format('Deleted document: %s', OLD.document_name);
    v_before_status := OLD.status;
    v_after_status := NULL;
  ELSIF TG_OP = 'INSERT' THEN
    v_doc := NEW;
    v_action := 'document.uploaded';
    v_details := format('Uploaded document: %s', NEW.document_name);
    v_before_status := NULL;
    v_after_status := NEW.status;
  ELSE
    v_doc := NEW;
    v_before_status := OLD.status;
    v_after_status := NEW.status;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      v_action := CASE NEW.status
        WHEN 'Verified' THEN 'document.verified'
        WHEN 'Rejected' THEN 'document.rejected'
        ELSE 'document.status_changed'
      END;
      v_details := format('Document status changed from %s to %s', OLD.status, NEW.status);
    ELSE
      v_action := 'document.updated';
      v_details := format('Updated document: %s', NEW.document_name);
    END IF;
  END IF;

  v_actor_id := auth.uid();
  IF v_actor_id IS NULL THEN
    v_actor_id := coalesce(v_doc.verified_by, v_doc.uploaded_by);
  END IF;
  SELECT coalesce(nullif(btrim(p.email), ''), nullif(btrim(p.full_name), ''))
    INTO v_actor
    FROM public.profiles p
   WHERE p.id = v_actor_id;
  v_actor := coalesce(v_actor, 'system');

  INSERT INTO public.audit_logs(
    company_id, document_id, action, event, actor, actor_id, target,
    details, severity, metadata
  ) VALUES (
    v_doc.company_id, v_doc.id, v_action, v_action, v_actor, v_actor_id,
    v_doc.document_name, v_details,
    CASE WHEN v_action IN ('document.deleted', 'document.rejected') THEN 'warning' ELSE 'info' END,
    jsonb_build_object(
      'category', v_doc.category,
      'status_before', v_before_status,
      'status_after', v_after_status,
      'uploaded_by_role', v_doc.uploaded_by_role,
      'is_confidential', v_doc.is_confidential
    )
  );

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS governance_documents_audit ON public.governance_documents;
CREATE TRIGGER governance_documents_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.governance_documents
  FOR EACH ROW EXECUTE FUNCTION public.audit_governance_document_change();

-- Invitation lifecycle events are attributable to the owner or the verified investor.
CREATE OR REPLACE FUNCTION public.audit_investor_invitation_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_invite public.investor_invitations%ROWTYPE;
  v_actor_id uuid;
  v_actor text;
  v_action text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_invite := OLD;
    v_action := 'investor.invitation_deleted';
  ELSIF TG_OP = 'INSERT' THEN
    v_invite := NEW;
    v_action := 'investor.invitation_created';
  ELSE
    v_invite := NEW;
    IF NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.investor_identity_id IS NOT DISTINCT FROM OLD.investor_identity_id THEN
      RETURN NEW;
    END IF;
    v_action := CASE
      WHEN NEW.status = 'revoked' AND OLD.status IS DISTINCT FROM 'revoked' THEN 'investor.invitation_revoked'
      WHEN NEW.status = 'accepted' AND OLD.status IS DISTINCT FROM 'accepted' THEN 'investor.invitation_accepted'
      ELSE 'investor.invitation_updated'
    END;
  END IF;

  v_actor_id := coalesce(
    auth.uid(),
    CASE
      WHEN v_action = 'investor.invitation_revoked' THEN v_invite.revoked_by
      WHEN v_action = 'investor.invitation_accepted' THEN (
        SELECT ii.user_id FROM public.investor_identities ii WHERE ii.id = v_invite.investor_identity_id
      )
      ELSE v_invite.invited_by
    END
  );
  SELECT coalesce(nullif(btrim(p.email), ''), nullif(btrim(p.full_name), ''))
    INTO v_actor
    FROM public.profiles p
   WHERE p.id = v_actor_id;
  IF v_actor IS NULL THEN
    SELECT ii.email INTO v_actor FROM public.investor_identities ii WHERE ii.user_id = v_actor_id;
  END IF;

  INSERT INTO public.audit_logs(
    company_id, action, event, actor, actor_id, target, details, severity, metadata
  ) VALUES (
    v_invite.company_id, v_action, v_action, coalesce(v_actor, 'system'), v_actor_id,
    v_invite.invited_email,
    format('Investor invitation %s (%s)', v_action, v_invite.status),
    CASE WHEN v_action = 'investor.invitation_revoked' THEN 'warning' ELSE 'info' END,
    jsonb_build_object('invitation_id', v_invite.id, 'status', v_invite.status, 'expires_at', v_invite.expires_at)
  );

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS investor_invitations_audit ON public.investor_invitations;
CREATE TRIGGER investor_invitations_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.investor_invitations
  FOR EACH ROW EXECUTE FUNCTION public.audit_investor_invitation_change();

-- Per-document investor permission changes are logged independently of invitation access.
CREATE OR REPLACE FUNCTION public.audit_investor_document_permission_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_permission public.investor_document_permissions%ROWTYPE;
  v_invite public.investor_invitations%ROWTYPE;
  v_actor_id uuid;
  v_actor text;
  v_action text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_permission := OLD;
    v_action := 'document.permission_revoked';
  ELSIF TG_OP = 'INSERT' THEN
    v_permission := NEW;
    v_action := 'document.permission_granted';
  ELSE
    v_permission := NEW;
    v_action := 'document.permission_updated';
  END IF;

  SELECT * INTO v_invite
    FROM public.investor_invitations
   WHERE id = v_permission.invitation_id;
  IF NOT FOUND THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  v_actor_id := coalesce(auth.uid(), v_invite.revoked_by, v_invite.invited_by);
  SELECT coalesce(nullif(btrim(p.email), ''), nullif(btrim(p.full_name), ''))
    INTO v_actor
    FROM public.profiles p
   WHERE p.id = v_actor_id;

  INSERT INTO public.audit_logs(
    company_id, document_id, action, event, actor, actor_id, target,
    details, severity, metadata
  ) VALUES (
    v_invite.company_id, v_permission.document_id, v_action, v_action,
    coalesce(v_actor, 'system'), v_actor_id, v_permission.document_id::text,
    format('Investor document permission %s', v_action), 'info',
    jsonb_build_object(
      'invitation_id', v_permission.invitation_id,
      'permission_id', v_permission.id,
      'can_view', CASE WHEN TG_OP = 'DELETE' THEN OLD.can_view ELSE NEW.can_view END,
      'can_download', CASE WHEN TG_OP = 'DELETE' THEN OLD.can_download ELSE NEW.can_download END
    )
  );

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS investor_document_permissions_audit ON public.investor_document_permissions;
CREATE TRIGGER investor_document_permissions_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.investor_document_permissions
  FOR EACH ROW EXECUTE FUNCTION public.audit_investor_document_permission_change();

REVOKE ALL ON FUNCTION public.audit_governance_document_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_investor_invitation_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.audit_investor_document_permission_change() FROM PUBLIC, anon, authenticated;

-- Payment lifecycle records are written by the database in the same transaction as payment state.
CREATE OR REPLACE FUNCTION public.audit_payment_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor text;
  v_action text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'payment.initiated';
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    v_action := CASE NEW.status
      WHEN 'success' THEN 'payment.success'
      WHEN 'failed' THEN 'payment.failed'
      WHEN 'cancelled' THEN 'payment.cancelled'
      ELSE 'payment.status_changed'
    END;
  ELSE
    RETURN NEW;
  END IF;

  SELECT coalesce(nullif(btrim(p.email), ''), nullif(btrim(p.full_name), ''))
    INTO v_actor
    FROM public.profiles p
   WHERE p.id = NEW.user_id;

  INSERT INTO public.audit_logs(
    company_id, action, event, actor, actor_id, target, details, severity, metadata
  ) VALUES (
    NEW.company_id, v_action, v_action, coalesce(v_actor, 'user:' || NEW.user_id::text),
    NEW.user_id, NEW.reference,
    format('Payment %s: %s %s for %s plan', v_action, NEW.amount, NEW.currency, NEW.plan),
    CASE WHEN NEW.status IN ('failed', 'cancelled') THEN 'warning' ELSE 'info' END,
    jsonb_build_object(
      'payment_id', NEW.id,
      'reference', NEW.reference,
      'plan', NEW.plan,
      'amount', NEW.amount,
      'currency', NEW.currency,
      'status', NEW.status
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payments_audit ON public.payments;
CREATE TRIGGER payments_audit
  AFTER INSERT OR UPDATE OF status ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.audit_payment_change();
REVOKE ALL ON FUNCTION public.audit_payment_change() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.bizos_audit_digest(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.bizos_audit_set_hash() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.bizos_audit_immutable() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.verify_audit_chain(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_audit_chain(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.record_investor_access(uuid,uuid,uuid,text,uuid,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_investor_access(uuid,uuid,uuid,text,uuid,text,text)
  TO service_role;
