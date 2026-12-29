/*
# Auto-create a profile for every new user

1. What this does
- Adds a database trigger on the auth user table: whenever a new account is
  created (by any client, in any flow), a matching row is inserted into
  `public.profiles` automatically.
- The trigger function is SECURITY DEFINER so it can write into `public.profiles`
  during sign-up, before the user's session exists. Its search_path is pinned
  for safety.

2. Tables modified
- `public.profiles` — gains rows automatically; no schema change.

3. Security
- The function only INSERTs one profile row keyed to the new user's id.
- Existing RLS policies on profiles are unchanged; users still can only
  read/update/delete their own profile.

4. Notes
- Safe to re-run (DROP TRIGGER IF EXISTS / CREATE OR REPLACE FUNCTION).
- The app's own profile insert on sign-up still works: it becomes a redundant
  no-conflict write, kept so the display name captured in the form is saved.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''), split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
