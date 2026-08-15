/*
# Create contact_messages table

1. New Tables
- `contact_messages`
  - `id` (uuid, primary key)
  - `name` (text, not null) — sender's full name
  - `email` (text, not null) — sender's email address
  - `subject` (text) — optional subject line
  - `message` (text, not null) — the message body
  - `company_id` (uuid, nullable) — references companies table if sender is logged in
  - `status` (text, default 'new') — tracking status: new, read, responded
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `contact_messages`.
- Allow anyone (anon + authenticated) to INSERT — the contact form is public.
- Only authenticated users can SELECT their own company's messages.
- Only authenticated users can UPDATE status on their own company's messages.
- No DELETE policy — messages should not be deleted via the anon key.
*/

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text,
  message text NOT NULL,
  company_id uuid REFERENCES companies(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_insert_contact_messages" ON contact_messages;
CREATE POLICY "anon_insert_contact_messages"
ON contact_messages FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "select_own_contact_messages" ON contact_messages;
CREATE POLICY "select_own_contact_messages"
ON contact_messages FOR SELECT
TO authenticated USING (auth.uid() = (
  SELECT owner_id FROM companies WHERE companies.id = contact_messages.company_id
));

DROP POLICY IF EXISTS "update_own_contact_messages" ON contact_messages;
CREATE POLICY "update_own_contact_messages"
ON contact_messages FOR UPDATE
TO authenticated USING (auth.uid() = (
  SELECT owner_id FROM companies WHERE companies.id = contact_messages.company_id
)) WITH CHECK (auth.uid() = (
  SELECT owner_id FROM companies WHERE companies.id = contact_messages.company_id
));
