/*
# Simplify notification functions — remove pg_net dependency

## Purpose
The previous migration used `net.http_post` which requires the `pg_net`
extension that is not installed. This migration replaces
`create_notification_with_email` with a simpler version that only inserts
the notification row (email sending is handled by the frontend calling
the `send-notification-email` edge function directly).

## Changes
- Replaces `create_notification_with_email` with a version that only
  inserts the notification row (no HTTP call)
- The frontend will call the edge function separately for email
*/

CREATE OR REPLACE FUNCTION public.create_notification_with_email(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_data jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (p_user_id, p_type, p_title, p_message, p_data)
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_notification_with_email(uuid, text, text, text, jsonb) TO authenticated;
