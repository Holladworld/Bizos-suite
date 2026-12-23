CREATE UNIQUE INDEX IF NOT EXISTS payments_one_pending_per_company_uidx
 ON public.payments(company_id) WHERE status='pending';

CREATE OR REPLACE FUNCTION public.reserve_paystack_checkout(
 p_company_id uuid,p_user_id uuid,p_plan text,p_amount numeric,p_reference text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
DECLARE
 v_owner uuid;
 v_currency text;
 v_pending public.payments%ROWTYPE;
 v_expected numeric;
BEGIN
 v_expected := CASE p_plan WHEN 'seed' THEN 15000 WHEN 'growth' THEN 45000 WHEN 'enterprise' THEN 150000 ELSE NULL END;
 IF p_company_id IS NULL OR p_user_id IS NULL OR p_reference IS NULL OR
    length(p_reference) > 200 OR p_plan IS NULL OR p_plan NOT IN ('seed','growth','enterprise') OR
    p_amount IS NULL OR p_amount IS DISTINCT FROM v_expected THEN
  RETURN jsonb_build_object('status','invalid_payload');
 END IF;

 -- Keep lock ordering consistent with payment processing: company, then payment.
 SELECT founder_id,currency INTO v_owner,v_currency
  FROM public.companies WHERE id=p_company_id FOR UPDATE;
 IF NOT FOUND OR v_owner<>p_user_id THEN
  RETURN jsonb_build_object('status','company_access_denied');
 END IF;
 IF v_currency IS DISTINCT FROM 'NGN' THEN
  RETURN jsonb_build_object('status','unsupported_currency');
 END IF;

 -- The companies.subscription_tier default is not proof of a paid subscription.
 IF EXISTS (
   SELECT 1 FROM public.subscriptions
    WHERE company_id=p_company_id AND plan=p_plan
      AND status='active' AND renewal_date >= CURRENT_DATE
 ) THEN
  RETURN jsonb_build_object('status','already_subscribed');
 END IF;

 SELECT * INTO v_pending FROM public.payments
  WHERE company_id=p_company_id AND status='pending' FOR UPDATE;
 IF FOUND THEN
  RETURN jsonb_build_object('status','pending_exists','reference',v_pending.reference);
 END IF;

 INSERT INTO public.payments(company_id,user_id,reference,amount,currency,plan,status)
 VALUES(p_company_id,p_user_id,p_reference,p_amount,'NGN',p_plan,'pending');
 RETURN jsonb_build_object('status','reserved','reference',p_reference);
END;
$$;

CREATE OR REPLACE FUNCTION public.release_paystack_checkout(p_reference text,p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
BEGIN
 UPDATE public.payments SET status='failed',updated_at=now()
  WHERE reference=p_reference AND user_id=p_user_id AND status='pending';
 RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_paystack_checkout(uuid,uuid,text,numeric,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.release_paystack_checkout(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_paystack_checkout(uuid,uuid,text,numeric,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_paystack_checkout(text,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.process_paystack_payment(
 p_reference text,p_company_id uuid,p_user_id uuid,p_plan text,p_amount numeric,p_currency text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
DECLARE
 v_payment public.payments%ROWTYPE;
 v_owner uuid;
 v_company_currency text;
 v_subscription_id uuid;
 v_renewal_date date := (CURRENT_DATE + interval '1 month')::date;
BEGIN
 IF p_reference IS NULL OR p_company_id IS NULL OR p_user_id IS NULL OR
    p_plan IS NULL OR p_plan NOT IN ('seed','growth','enterprise') OR
    p_amount IS NULL OR p_amount<=0 OR p_currency IS DISTINCT FROM 'NGN' THEN
  RETURN jsonb_build_object('status','invalid_payload');
 END IF;

 -- Same lock order as reservation avoids company/payment deadlocks.
 SELECT founder_id,currency INTO v_owner,v_company_currency
  FROM public.companies WHERE id=p_company_id FOR UPDATE;
 IF NOT FOUND OR v_owner<>p_user_id OR v_company_currency IS DISTINCT FROM 'NGN' THEN
  RETURN jsonb_build_object('status','payment_mismatch');
 END IF;

 SELECT * INTO v_payment FROM public.payments WHERE reference=p_reference FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('status','payment_not_found'); END IF;
 IF v_payment.company_id<>p_company_id OR v_payment.user_id<>p_user_id OR
    v_payment.plan<>p_plan OR v_payment.amount<>p_amount OR v_payment.currency<>p_currency THEN
  RETURN jsonb_build_object('status','payment_mismatch');
 END IF;
 IF v_payment.status='success' THEN RETURN jsonb_build_object('status','already_processed'); END IF;
 -- A verified provider success may recover a reservation marked failed after a timeout.
 IF v_payment.status NOT IN ('pending','failed') THEN
  RETURN jsonb_build_object('status','invalid_payment_state');
 END IF;

 UPDATE public.payments SET status='success',updated_at=now() WHERE id=v_payment.id;
 UPDATE public.companies SET subscription_tier=p_plan WHERE id=p_company_id;

 SELECT id INTO v_subscription_id FROM public.subscriptions
  WHERE company_id=p_company_id ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
 IF v_subscription_id IS NULL THEN
  INSERT INTO public.subscriptions(company_id,plan,status,renewal_date)
   VALUES(p_company_id,p_plan,'active',v_renewal_date);
 ELSE
  UPDATE public.subscriptions SET plan=p_plan,status='active',renewal_date=v_renewal_date WHERE id=v_subscription_id;
 END IF;

 INSERT INTO public.audit_logs(company_id,action,actor,actor_id,details)
  VALUES(p_company_id,'payment.success','system',NULL,
   format('Plan: %s, Reference: %s, Amount: %s %s',p_plan,p_reference,p_amount,p_currency));
 RETURN jsonb_build_object('status','success');
END;
$$;
REVOKE ALL ON FUNCTION public.process_paystack_payment(text,uuid,uuid,text,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.process_paystack_payment(text,uuid,uuid,text,numeric,text) TO service_role;
