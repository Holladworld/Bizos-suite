/*
# Add Payments Table for Paystack Integration

## Overview
Creates a payments table to track Paystack transactions for subscription upgrades.
This separates payment records from subscriptions and provides an audit trail.

## New Tables
- payments: Records each Paystack payment transaction
  - id (uuid, primary key)
  - company_id (uuid, references companies)
  - user_id (uuid, references auth.users)
  - reference (text, unique — Paystack transaction reference)
  - amount (numeric, in kobo)
  - currency (text, default NGN)
  - plan (text — which subscription tier this payment is for)
  - status (text — pending, success, failed)
  - paystack_access_code (text, nullable)
  - created_at (timestamptz)
  - updated_at (timestamptz)

## Security
- RLS enabled
- Users can only see their own company's payments
- INSERT restricted to authenticated owners
- UPDATE restricted to authenticated owners (for status updates after webhook)
*/

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  reference text UNIQUE NOT NULL,
  amount numeric NOT NULL,
  currency text DEFAULT 'NGN',
  plan text NOT NULL CHECK (plan IN ('seed', 'growth', 'enterprise')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  paystack_access_code text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_payments" ON payments;
CREATE POLICY "select_own_payments" ON payments FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_payments" ON payments;
CREATE POLICY "insert_own_payments" ON payments FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_payments" ON payments;
CREATE POLICY "update_own_payments" ON payments FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.owner_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_payments_company ON payments(company_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference);

-- Add updated_at trigger
DROP TRIGGER IF EXISTS payments_updated_at ON payments;
CREATE TRIGGER payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
