-- Allow signed-in users to read their own staff invitation row by email.
-- This enables first-time invited staff to self-link profile data after magic-link sign-in.

DROP POLICY IF EXISTS "select_staff_invite_by_email" ON staff;
CREATE POLICY "select_staff_invite_by_email"
ON staff
FOR SELECT
TO authenticated
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);
