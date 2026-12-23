-- Persist Paystack checkout attempts and subscriptions in the existing BizOS project.
-- These records are server-managed; browser clients receive no direct table access.

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  reference text NOT NULL UNIQUE,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  plan text NOT NULL CHECK (plan IN ('seed','growth','enterprise')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed','cancelled')),
  paystack_access_code text,
  authorization_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_company_status_created_idx
  ON public.payments(company_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  plan text NOT NULL CHECK (plan IN ('seed','growth','enterprise')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','past_due','cancelled','expired')),
  renewal_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subscriptions_company_created_idx
  ON public.subscriptions(company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid,
  action text NOT NULL,
  actor text NOT NULL,
  actor_id uuid,
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_company_created_idx
  ON public.audit_logs(company_id, created_at DESC);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payments, public.subscriptions, public.audit_logs FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.payments, public.subscriptions, public.audit_logs TO service_role;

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
  v_owner uuid;
  v_company_currency text;
  v_renewal_date date := (CURRENT_DATE + interval '1 month')::date;
BEGIN
  IF p_reference IS NULL OR p_company_id IS NULL OR p_user_id IS NULL
     OR p_plan IS NULL OR p_plan NOT IN ('seed', 'growth', 'enterprise')
     OR p_amount IS NULL OR p_amount <= 0
     OR p_currency IS NULL OR p_currency <> 'NGN' THEN
    RETURN jsonb_build_object('status', 'invalid_payload');
  END IF;

  -- Lock the company before the payment row; checkout reservation uses the same order.
  SELECT founder_id, currency INTO v_owner, v_company_currency
    FROM public.companies
   WHERE id = p_company_id
   FOR UPDATE;
  IF NOT FOUND OR v_owner <> p_user_id OR v_company_currency <> 'NGN' THEN
    RETURN jsonb_build_object('status', 'payment_mismatch');
  END IF;

  SELECT * INTO v_payment
    FROM public.payments
   WHERE reference = p_reference
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'payment_not_found');
  END IF;
  IF v_payment.company_id <> p_company_id OR v_payment.user_id <> p_user_id
     OR v_payment.plan <> p_plan OR v_payment.amount <> p_amount
     OR v_payment.currency <> p_currency THEN
    RETURN jsonb_build_object('status', 'payment_mismatch');
  END IF;
  IF v_payment.status = 'success' THEN
    RETURN jsonb_build_object('status', 'already_processed');
  END IF;
  -- A verified Paystack success may recover a checkout marked failed after a timeout.
  IF v_payment.status NOT IN ('pending', 'failed') THEN
    RETURN jsonb_build_object('status', 'invalid_payment_state');
  END IF;

  UPDATE public.payments SET status = 'success', updated_at = now()
   WHERE id = v_payment.id;

  UPDATE public.companies SET subscription_tier = p_plan
   WHERE id = p_company_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment company does not exist';
  END IF;

  SELECT id INTO v_subscription_id
    FROM public.subscriptions
   WHERE company_id = p_company_id
   ORDER BY created_at DESC
   LIMIT 1
   FOR UPDATE;

  IF v_subscription_id IS NULL THEN
    INSERT INTO public.subscriptions(company_id, plan, status, renewal_date)
    VALUES (p_company_id, p_plan, 'active', v_renewal_date);
  ELSE
    UPDATE public.subscriptions
       SET plan = p_plan, status = 'active', renewal_date = v_renewal_date
     WHERE id = v_subscription_id;
  END IF;

  INSERT INTO public.audit_logs(company_id, action, actor, actor_id, details)
  VALUES (
    p_company_id, 'payment.success', 'system', NULL,
    format('Plan: %s, Reference: %s, Amount: %s %s', p_plan, p_reference, p_amount, p_currency)
  );
  RETURN jsonb_build_object('status', 'success');
END;
$$;

REVOKE ALL ON FUNCTION public.process_paystack_payment(text, uuid, uuid, text, numeric, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_paystack_payment(text, uuid, uuid, text, numeric, text)
  TO service_role;
