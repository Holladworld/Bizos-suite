-- Process a verified Paystack payment and activate its subscription atomically.
CREATE OR REPLACE FUNCTION public.process_paystack_payment(
  p_reference text,
  p_company_id uuid,
  p_user_id uuid,
  p_plan text,
  p_amount numeric,
  p_currency text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_subscription_id uuid;
  v_renewal_date date := (CURRENT_DATE + interval '1 year')::date;
BEGIN
  IF p_reference IS NULL OR p_company_id IS NULL OR p_user_id IS NULL
     OR p_plan IS NULL OR p_plan NOT IN ('seed', 'growth', 'enterprise')
     OR p_amount IS NULL OR p_amount <= 0
     OR p_currency IS NULL OR p_currency <> 'NGN' THEN
    RETURN jsonb_build_object('status', 'invalid_payload');
  END IF;

  SELECT *
    INTO v_payment
    FROM public.payments
   WHERE reference = p_reference
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'payment_not_found');
  END IF;

  IF v_payment.company_id <> p_company_id
     OR v_payment.user_id <> p_user_id
     OR v_payment.plan <> p_plan
     OR v_payment.amount <> p_amount
     OR COALESCE(v_payment.currency, 'NGN') <> p_currency THEN
    RETURN jsonb_build_object('status', 'payment_mismatch');
  END IF;

  IF v_payment.status = 'success' THEN
    RETURN jsonb_build_object('status', 'already_processed');
  END IF;

  IF v_payment.status <> 'pending' THEN
    RETURN jsonb_build_object('status', 'invalid_payment_state');
  END IF;

  UPDATE public.payments
     SET status = 'success',
         updated_at = now()
   WHERE id = v_payment.id;

  UPDATE public.companies
     SET subscription_tier = p_plan,
         updated_at = now()
   WHERE id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment company does not exist';
  END IF;

  SELECT id
    INTO v_subscription_id
    FROM public.subscriptions
   WHERE company_id = p_company_id
   ORDER BY created_at DESC
   LIMIT 1
   FOR UPDATE;

  IF v_subscription_id IS NULL THEN
    INSERT INTO public.subscriptions (company_id, plan, status, renewal_date)
    VALUES (p_company_id, p_plan, 'active', v_renewal_date);
  ELSE
    UPDATE public.subscriptions
       SET plan = p_plan,
           status = 'active',
           renewal_date = v_renewal_date
     WHERE id = v_subscription_id;
  END IF;

  INSERT INTO public.audit_logs (company_id, action, actor, details)
  VALUES (
    p_company_id,
    'payment.success',
    'system',
    format('Plan: %s, Reference: %s, Amount: %s %s', p_plan, p_reference, p_amount, p_currency)
  );

  RETURN jsonb_build_object('status', 'success');
END;
$$;

REVOKE ALL ON FUNCTION public.process_paystack_payment(text, uuid, uuid, text, numeric, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_paystack_payment(text, uuid, uuid, text, numeric, text)
  TO service_role;
