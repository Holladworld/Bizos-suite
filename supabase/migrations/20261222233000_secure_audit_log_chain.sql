CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS document_id uuid REFERENCES public.governance_documents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS event text,
  ADD COLUMN IF NOT EXISTS target text,
  ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'info',
  ADD COLUMN IF NOT EXISTS ip_address text,
  ADD COLUMN IF NOT EXISTS user_agent text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS prev_hash text,
  ADD COLUMN IF NOT EXISTS hash text;
UPDATE public.audit_logs SET event = action WHERE event IS NULL;

CREATE OR REPLACE FUNCTION public.bizos_audit_digest(
  p_id uuid, p_company_id uuid, p_created_at timestamptz, p_action text,
  p_actor_id uuid, p_details text, p_metadata jsonb, p_prev_hash text
) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions, pg_temp
AS $$
 SELECT encode(extensions.digest(convert_to(jsonb_build_object(
  'id',p_id,'company_id',p_company_id,'created_at',p_created_at,'action',p_action,
  'actor_id',p_actor_id,'details',p_details,'metadata',coalesce(p_metadata,'{}'::jsonb),
  'prev_hash',p_prev_hash)::text,'UTF8'),'sha256'),'hex');
$$;

CREATE OR REPLACE FUNCTION public.bizos_audit_set_hash()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions, pg_temp
AS $$
DECLARE v_previous text;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(coalesce(NEW.company_id::text,'platform'),0));
 SELECT l.hash INTO v_previous FROM public.audit_logs l
  WHERE l.company_id IS NOT DISTINCT FROM NEW.company_id
  ORDER BY l.created_at DESC,l.id DESC LIMIT 1;
 NEW.event := coalesce(NEW.event,NEW.action);
 NEW.prev_hash := v_previous;
 NEW.hash := public.bizos_audit_digest(NEW.id,NEW.company_id,NEW.created_at,NEW.action,
  NEW.actor_id,NEW.details,NEW.metadata,NEW.prev_hash);
 RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.bizos_audit_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Audit log entries are append-only'; END;
$$;
DROP TRIGGER IF EXISTS audit_logs_set_hash ON public.audit_logs;
CREATE TRIGGER audit_logs_set_hash BEFORE INSERT ON public.audit_logs
 FOR EACH ROW EXECUTE FUNCTION public.bizos_audit_set_hash();
DROP TRIGGER IF EXISTS audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER audit_logs_immutable BEFORE UPDATE OR DELETE ON public.audit_logs
 FOR EACH ROW EXECUTE FUNCTION public.bizos_audit_immutable();

CREATE OR REPLACE FUNCTION public.verify_audit_chain(p_company_id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions, pg_temp
AS $$
DECLARE r public.audit_logs%ROWTYPE; v_previous text := NULL; v_expected text;
BEGIN
 IF NOT (public.bizos_is_company_owner(p_company_id) OR public.bizos_is_platform_admin()) THEN RETURN false; END IF;
 FOR r IN SELECT * FROM public.audit_logs WHERE company_id=p_company_id ORDER BY created_at ASC,id ASC LOOP
  IF r.prev_hash IS DISTINCT FROM v_previous THEN RETURN false; END IF;
  v_expected := public.bizos_audit_digest(r.id,r.company_id,r.created_at,r.action,r.actor_id,r.details,r.metadata,r.prev_hash);
  IF r.hash IS DISTINCT FROM v_expected THEN RETURN false; END IF;
  v_previous := r.hash;
 END LOOP;
 RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.bizos_audit_digest(uuid,uuid,timestamptz,text,uuid,text,jsonb,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.bizos_audit_set_hash() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.bizos_audit_immutable() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.verify_audit_chain(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.verify_audit_chain(uuid) TO authenticated;
