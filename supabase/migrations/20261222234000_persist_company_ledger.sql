CREATE TABLE IF NOT EXISTS public.ledger_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
 created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
 description text NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 500),
 amount numeric(14,2) NOT NULL CHECK (amount <> 0),
 currency text NOT NULL DEFAULT 'NGN',
 category text NOT NULL DEFAULT 'Other',
 entry_type text NOT NULL CHECK (entry_type IN ('Income','Expense')),
 entry_date date NOT NULL DEFAULT CURRENT_DATE,
 receipt_path text,
 reference text,
 correction_of uuid REFERENCES public.ledger_entries(id) ON DELETE RESTRICT,
 correction_type text,
 correction_reason text,
 locked boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((entry_type='Income' AND amount > 0) OR (entry_type='Expense' AND amount < 0))
);
CREATE INDEX IF NOT EXISTS ledger_entries_company_date_idx
 ON public.ledger_entries(company_id,entry_date DESC,created_at DESC);
CREATE INDEX IF NOT EXISTS ledger_entries_correction_idx
 ON public.ledger_entries(correction_of) WHERE correction_of IS NOT NULL;

ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ledger_entries FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,DELETE ON public.ledger_entries TO authenticated;
GRANT UPDATE(description,amount,currency,category,entry_type,entry_date,receipt_path,reference,correction_of,correction_type,correction_reason)
 ON public.ledger_entries TO authenticated;

CREATE POLICY ledger_entries_select_members ON public.ledger_entries
 FOR SELECT TO authenticated USING (public.bizos_is_company_member(company_id) OR public.bizos_is_platform_admin());
CREATE POLICY ledger_entries_insert_owner ON public.ledger_entries
 FOR INSERT TO authenticated WITH CHECK (public.bizos_is_company_owner(company_id) AND created_by=(SELECT auth.uid()));
CREATE POLICY ledger_entries_update_owner_recent ON public.ledger_entries
 FOR UPDATE TO authenticated
 USING (public.bizos_is_company_owner(company_id) AND NOT locked AND created_at >= now()-interval '30 minutes')
 WITH CHECK (public.bizos_is_company_owner(company_id) AND NOT locked);
CREATE POLICY ledger_entries_delete_owner_recent ON public.ledger_entries
 FOR DELETE TO authenticated
 USING (public.bizos_is_company_owner(company_id) AND NOT locked AND created_at >= now()-interval '30 minutes');

CREATE OR REPLACE FUNCTION public.lock_ledger_entry(p_entry_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
DECLARE v_company_id uuid;
BEGIN
 SELECT company_id INTO v_company_id FROM public.ledger_entries WHERE id=p_entry_id;
 IF NOT FOUND OR NOT public.bizos_is_company_owner(v_company_id) THEN RETURN false; END IF;
 UPDATE public.ledger_entries SET locked=true,updated_at=now() WHERE id=p_entry_id AND locked=false;
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.lock_ledger_entry(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.lock_ledger_entry(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.ledger_entry_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
DECLARE v_row public.ledger_entries%ROWTYPE;
BEGIN
 IF TG_OP='DELETE' THEN v_row := OLD; ELSE v_row := NEW; END IF;
 INSERT INTO public.audit_logs(company_id,action,actor,actor_id,details,metadata)
 VALUES (v_row.company_id,
   CASE WHEN TG_OP='INSERT' THEN 'ledger.entry_created'
        WHEN TG_OP='DELETE' THEN 'ledger.entry_deleted'
        WHEN NEW.locked IS DISTINCT FROM OLD.locked AND NEW.locked THEN 'ledger.entry_locked'
        ELSE 'ledger.entry_updated' END,
   'company_user',coalesce(auth.uid(),v_row.created_by),
   format('Ledger entry %s',v_row.id),
   jsonb_build_object('entry_id',v_row.id,'entry_date',v_row.entry_date,'entry_type',v_row.entry_type,'amount',v_row.amount,'currency',v_row.currency));
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS ledger_entries_audit ON public.ledger_entries;
CREATE TRIGGER ledger_entries_audit AFTER INSERT OR UPDATE OR DELETE ON public.ledger_entries
 FOR EACH ROW EXECUTE FUNCTION public.ledger_entry_audit();
REVOKE ALL ON FUNCTION public.ledger_entry_audit() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.post_ledger_correction(
 p_original_id uuid,p_amount numeric,p_description text,p_correction_type text,
 p_correction_reason text,p_entry_date date DEFAULT CURRENT_DATE,p_receipt_path text DEFAULT NULL
) RETURNS public.ledger_entries
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
DECLARE v_original public.ledger_entries%ROWTYPE; v_created public.ledger_entries%ROWTYPE;
BEGIN
 SELECT * INTO v_original FROM public.ledger_entries WHERE id=p_original_id FOR UPDATE;
 IF NOT FOUND OR NOT public.bizos_is_company_owner(v_original.company_id) THEN
  RAISE EXCEPTION 'Ledger entry not found or access denied';
 END IF;
 IF v_original.locked THEN RAISE EXCEPTION 'Ledger entry is already locked'; END IF;
 IF p_correction_type IS NULL OR p_correction_type NOT IN ('Full Reversal','Partial Adjustment') OR
    nullif(btrim(p_correction_reason),'') IS NULL OR p_amount=0 THEN
  RAISE EXCEPTION 'Invalid correction details';
 END IF;
 IF p_correction_type='Full Reversal' AND p_amount <> -v_original.amount THEN
  RAISE EXCEPTION 'Full reversal must exactly offset the original amount';
 END IF;
 IF p_correction_type='Partial Adjustment' AND
    (sign(p_amount)=sign(v_original.amount) OR abs(p_amount)>abs(v_original.amount)) THEN
  RAISE EXCEPTION 'Partial adjustment must offset no more than the original amount';
 END IF;
 INSERT INTO public.ledger_entries(
  company_id,created_by,description,amount,currency,category,entry_type,entry_date,
  receipt_path,reference,correction_of,correction_type,correction_reason
 ) VALUES (
  v_original.company_id,auth.uid(),left(btrim(p_description),500),p_amount,
  v_original.currency,'Other',CASE WHEN p_amount>0 THEN 'Income' ELSE 'Expense' END,
  coalesce(p_entry_date,CURRENT_DATE),p_receipt_path,v_original.id::text,
  v_original.id,p_correction_type,left(btrim(p_correction_reason),2000)
 ) RETURNING * INTO v_created;
 UPDATE public.ledger_entries SET locked=true,updated_at=now() WHERE id=v_original.id;
 RETURN v_created;
END;
$$;
REVOKE ALL ON FUNCTION public.post_ledger_correction(uuid,numeric,text,text,text,date,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.post_ledger_correction(uuid,numeric,text,text,text,date,text) TO authenticated;
