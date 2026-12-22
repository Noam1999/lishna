CREATE OR REPLACE FUNCTION public.join_school_by_code(_code text, _name text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.schools;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO s FROM public.schools WHERE school_code = regexp_replace(coalesce(_code,''), '\s', '', 'g');
  IF NOT FOUND THEN RETURN jsonb_build_object('error','not_found'); END IF;
  INSERT INTO public.school_members (school_id, user_id) VALUES (s.id, auth.uid()) ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), 'teacher') ON CONFLICT (user_id, role) DO NOTHING;
  RETURN jsonb_build_object('ok', true, 'id', s.id, 'name', s.name, 'code', s.school_code);
END; $$;
REVOKE ALL ON FUNCTION public.join_school_by_code(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_school_by_code(text, text) TO authenticated;
COMMENT ON FUNCTION public.join_school_by_code(text, text) IS 'Joins a school without changing the profile name. _name is deprecated and ignored for older clients.';