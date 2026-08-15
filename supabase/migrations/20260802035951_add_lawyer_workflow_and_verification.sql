/*
# Add Lawyer Workflow and Company Verification

1. New Tables
- `lawyers` — lawyers invited by platform admin to handle document requests from founders
2. Modified Tables
- `companies` — add `verification_status` column (text, default 'unverified')
- `agent_requests` — add `lawyer_id` column (uuid, nullable, FK to lawyers)
3. Security
- Enable RLS on `lawyers` with CRUD policies for authenticated users
*/

-- Add verification_status to companies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'verification_status'
  ) THEN
    ALTER TABLE companies ADD COLUMN verification_status text DEFAULT 'unverified';
  END IF;
END $$;

-- Create lawyers table first (needed for FK)
CREATE TABLE IF NOT EXISTS lawyers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text,
  firm text,
  country text,
  status text DEFAULT 'invited',
  invited_by uuid,
  created_at timestamptz DEFAULT now()
);

-- Add lawyer_id to agent_requests
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agent_requests' AND column_name = 'lawyer_id'
  ) THEN
    ALTER TABLE agent_requests ADD COLUMN lawyer_id uuid REFERENCES lawyers(id) ON DELETE SET NULL;
  END IF;
END $$;

ALTER TABLE lawyers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_lawyers" ON lawyers;
CREATE POLICY "select_lawyers" ON lawyers FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_lawyers" ON lawyers;
CREATE POLICY "insert_lawyers" ON lawyers FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_lawyers" ON lawyers;
CREATE POLICY "update_lawyers" ON lawyers FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_lawyers" ON lawyers;
CREATE POLICY "delete_lawyers" ON lawyers FOR DELETE
  TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_companies_verification_status ON companies(verification_status);
CREATE INDEX IF NOT EXISTS idx_agent_requests_lawyer_id ON agent_requests(lawyer_id);
