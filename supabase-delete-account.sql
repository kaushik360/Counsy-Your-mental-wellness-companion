-- Counsy: let users delete their own account (run once in the Supabase SQL Editor).
-- Already included at the end of supabase-setup.sql for new projects; run this file
-- on a project that was set up before it was added.
--
-- Deleting the auth.users row removes the user's profile, moods, journal entries,
-- chat messages and streaks too, because every table uses ON DELETE CASCADE.

CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
