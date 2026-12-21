CREATE TABLE public.teacher_ai_usage (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jerusalem')::date),
  chat_count integer NOT NULL DEFAULT 0,
  generation_week date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jerusalem')::date - extract(dow FROM (now() AT TIME ZONE 'Asia/Jerusalem'))::integer),
  generated_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT teacher_ai_chat_count_bounds CHECK (chat_count BETWEEN 0 AND 3),
  CONSTRAINT teacher_ai_generated_count_bounds CHECK (generated_count BETWEEN 0 AND 3)
);

GRANT SELECT ON public.teacher_ai_usage TO authenticated;
GRANT ALL ON public.teacher_ai_usage TO service_role;
ALTER TABLE public.teacher_ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers view their own AI usage" ON public.teacher_ai_usage
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.teacher_ai_quota()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _today date := (now() AT TIME ZONE 'Asia/Jerusalem')::date;
  _week date := _today - extract(dow FROM _today)::integer;
  _chat_date date;
  _chat_count integer;
  _generation_week date;
  _generated_count integer;
BEGIN
  IF _uid IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'auth'); END IF;
  SELECT chat_date, chat_count, generation_week, generated_count
    INTO _chat_date, _chat_count, _generation_week, _generated_count
    FROM public.teacher_ai_usage WHERE user_id = _uid;
  RETURN jsonb_build_object(
    'ok', true,
    'chat_left', greatest(0, 3 - CASE WHEN _chat_date = _today THEN coalesce(_chat_count, 0) ELSE 0 END),
    'pages_left', greatest(0, 3 - CASE WHEN _generation_week = _week THEN coalesce(_generated_count, 0) ELSE 0 END)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_teacher_ai(_kind text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _today date := (now() AT TIME ZONE 'Asia/Jerusalem')::date;
  _week date := _today - extract(dow FROM _today)::integer;
  _chat_date date;
  _chat_count integer;
  _generation_week date;
  _generated_count integer;
BEGIN
  IF _uid IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'auth'); END IF;
  IF _kind NOT IN ('chat', 'generate') THEN RETURN jsonb_build_object('ok', false, 'reason', 'invalid'); END IF;

  INSERT INTO public.teacher_ai_usage (user_id, chat_date, generation_week)
  VALUES (_uid, _today, _week)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT chat_date, chat_count, generation_week, generated_count
    INTO _chat_date, _chat_count, _generation_week, _generated_count
    FROM public.teacher_ai_usage WHERE user_id = _uid FOR UPDATE;

  IF _kind = 'chat' THEN
    IF _chat_date <> _today THEN
      UPDATE public.teacher_ai_usage SET chat_date = _today, chat_count = 0 WHERE user_id = _uid;
      _chat_count := 0;
    END IF;
    IF _chat_count >= 3 THEN RETURN jsonb_build_object('ok', false, 'reason', 'chat_limit', 'chat_left', 0); END IF;
    UPDATE public.teacher_ai_usage SET chat_count = chat_count + 1, updated_at = now() WHERE user_id = _uid;
    RETURN jsonb_build_object('ok', true, 'chat_left', 2 - _chat_count);
  END IF;

  IF _generation_week <> _week THEN
    UPDATE public.teacher_ai_usage SET generation_week = _week, generated_count = 0 WHERE user_id = _uid;
    _generated_count := 0;
  END IF;
  IF _generated_count >= 3 THEN RETURN jsonb_build_object('ok', false, 'reason', 'generation_limit', 'pages_left', 0); END IF;
  UPDATE public.teacher_ai_usage SET generated_count = generated_count + 1, updated_at = now() WHERE user_id = _uid;
  RETURN jsonb_build_object('ok', true, 'pages_left', 2 - _generated_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.teacher_ai_class_context(_class_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_class_staff(_class_id, auth.uid()) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'staff');
  END IF;

  SELECT jsonb_build_object(
    'ok', true,
    'class', (SELECT jsonb_build_object('id', c.id, 'name', c.name) FROM public.classes c WHERE c.id = _class_id),
    'summary', (
      SELECT jsonb_build_object(
        'students', (SELECT count(*) FROM public.class_members cm WHERE cm.class_id = _class_id),
        'assignments', (SELECT count(*) FROM public.assignments a2 WHERE a2.class_id = _class_id),
        'submissions', count(s.id),
        'average', coalesce(round(avg(s.score * 100.0 / nullif(s.total, 0))), 0),
        'submission_rate', CASE
          WHEN (SELECT count(*) FROM public.class_members cm WHERE cm.class_id = _class_id) = 0
            OR (SELECT count(*) FROM public.assignments a2 WHERE a2.class_id = _class_id) = 0 THEN 0
          ELSE round(count(s.id) * 100.0 / (
            (SELECT count(*) FROM public.class_members cm WHERE cm.class_id = _class_id) *
            (SELECT count(*) FROM public.assignments a2 WHERE a2.class_id = _class_id)
          ))
        END
      )
      FROM public.assignments a
      LEFT JOIN public.assignment_submissions s ON s.assignment_id = a.id
      WHERE a.class_id = _class_id
    ),
    'students', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'name', x.name, 'average', x.average, 'submissions', x.submissions, 'missing', x.missing
      ) ORDER BY x.average DESC, x.name)
      FROM (
        SELECT coalesce(nullif(p.display_name, ''), 'תלמיד') AS name,
          coalesce(round(avg(s.score * 100.0 / nullif(s.total, 0))), 0) AS average,
          count(s.id) AS submissions,
          greatest((SELECT count(*) FROM public.assignments a2 WHERE a2.class_id = _class_id) - count(s.id), 0) AS missing
        FROM public.class_members cm
        LEFT JOIN public.profiles p ON p.user_id = cm.student_id
        LEFT JOIN public.assignment_submissions s ON s.student_id = cm.student_id
          AND EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = s.assignment_id AND a.class_id = _class_id)
        WHERE cm.class_id = _class_id
        GROUP BY cm.student_id, p.display_name
      ) x
    ), '[]'::jsonb),
    'assignments', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'title', x.title, 'average', x.average, 'submissions', x.submissions
      ) ORDER BY x.created_at DESC)
      FROM (
        SELECT a.title, a.created_at, count(s.id) AS submissions,
          coalesce(round(avg(s.score * 100.0 / nullif(s.total, 0))), 0) AS average
        FROM public.assignments a
        LEFT JOIN public.assignment_submissions s ON s.assignment_id = a.id
        WHERE a.class_id = _class_id
        GROUP BY a.id, a.title, a.created_at
        ORDER BY a.created_at DESC
        LIMIT 30
      ) x
    ), '[]'::jsonb)
  ) INTO _result;

  RETURN coalesce(_result, jsonb_build_object('ok', false, 'reason', 'not_found'));
END;
$$;

REVOKE ALL ON FUNCTION public.teacher_ai_quota() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consume_teacher_ai(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.teacher_ai_class_context(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.teacher_ai_quota() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consume_teacher_ai(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.teacher_ai_class_context(uuid) TO authenticated, service_role;