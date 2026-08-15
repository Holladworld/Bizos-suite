/*
# Add cross-user notification function and email trigger

## Purpose
The `notifications` table has RLS policies that only allow users to insert
notifications for themselves (`auth.uid() = user_id`). However, the chat and
agent inquiry workflows require one user (e.g. a founder) to generate a
notification for another user (e.g. a platform admin or assigned agent).
This migration adds:

1. A SECURITY DEFINER function `create_notification` that allows any
   authenticated user to insert a notification row for ANY recipient.
2. A SECURITY DEFINER function `create_notification_with_email` that does
   the same AND fires an HTTP request to the `send-notification-email`
   edge function to dispatch an email.
3. Grants EXECUTE on both functions to the `authenticated` role.

## Security
- Both functions are SECURITY DEFINER so they bypass RLS on the
  notifications table. They validate that the caller is authenticated
  via `auth.uid() IS NOT NULL`.
- The email-sending function reads the recipient's email from `profiles`
  and `auth.users` internally — it does not expose those addresses to
  the caller.
- Functions have a fixed `search_path` to prevent injection.

## New functions
- `create_notification(p_user_id, p_type, p_title, p_message, p_data)`
  → inserts a notification row, returns the row id
- `create_notification_with_email(p_user_id, p_type, p_title, p_message, p_data)`
  → same as above, plus fires-and-forgets an HTTP POST to the
    `send-notification-email` edge function with the notification payload
*/

-- 1. create_notification (no email)
CREATE OR REPLACE FUNCTION public.create_notification(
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

-- 2. create_notification_with_email (inserts + triggers email edge function)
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
  recipient_email text;
  v_url text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (p_user_id, p_type, p_title, p_message, p_data)
  RETURNING id INTO new_id;

  -- Look up recipient email
  SELECT email INTO recipient_email FROM public.profiles WHERE id = p_user_id;
  IF recipient_email IS NULL THEN
    SELECT email INTO recipient_email FROM auth.users WHERE id = p_user_id;
  END IF;

  -- Fire-and-forget HTTP request to the email edge function
  IF recipient_email IS NOT NULL THEN
    v_url := current_setting('app.supabase_url', true);
    IF v_url = '' OR v_url IS NULL THEN
      v_url := '';
    END IF;
    IF v_url != '' THEN
      BEGIN
        PERFORM net.http_post(
          url := v_url || '/functions/v1/send-notification-email',
          headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.service_role_key', true) || '"}'::jsonb,
          body := jsonb_build_object(
            'to', recipient_email,
            'type', p_type,
            'title', p_title,
            'message', p_message,
            'data', p_data,
            'notification_id', new_id::text
          )
        );
      EXCEPTION WHEN OTHERS THEN
        -- Network errors should not prevent notification creation
        NULL;
      END;
    END IF;
  END IF;

  -- Mark as emailed attempt
  UPDATE public.notifications SET emailed = true WHERE id = new_id;

  RETURN new_id;
END;
$$;

-- 3. Grant execute to authenticated role
GRANT EXECUTE ON FUNCTION public.create_notification(uuid, text, text, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_notification_with_email(uuid, text, text, text, jsonb) TO authenticated;

-- 4. Also allow admins to see ALL notifications (platform admin dashboard)
DROP POLICY IF EXISTS "admin_select_all_notifications" ON public.notifications;
CREATE POLICY "admin_select_all_notifications"
ON public.notifications FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  )
);
