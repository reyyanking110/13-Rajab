-- Admin allowlist management RPCs (admin-only; SECURITY DEFINER to read auth.users safely)
CREATE OR REPLACE FUNCTION public.irg_admin_list()
RETURNS TABLE(user_id uuid, email text, created_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF NOT public.irg_is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required to list administrators' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT u.id AS user_id, u.email::text AS email, u.created_at AS created_at
    FROM auth.users AS u
    INNER JOIN public.irg_admin_users AS au ON au.user_id = u.id
    ORDER BY u.created_at ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.irg_add_admin_by_email(p_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid;
BEGIN
  IF NOT public.irg_is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required to add administrators' USING ERRCODE = '42501';
  END IF;
  SELECT u.id INTO v_uid
  FROM auth.users AS u
  WHERE lower(u.email) = lower(btrim(COALESCE(p_email, '')))
  LIMIT 1;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No auth account found for that email. Ask the person to sign in once or create their account first.' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.irg_admin_users (user_id)
  VALUES (v_uid)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.irg_admin_list() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.irg_add_admin_by_email(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.irg_admin_list() TO authenticated;
GRANT EXECUTE ON FUNCTION public.irg_add_admin_by_email(text) TO authenticated;
