CREATE TABLE public.course_lesson_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  best_score integer NOT NULL DEFAULT 0 CHECK (best_score >= 0 AND best_score <= 100),
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX course_lesson_progress_user_id_idx ON public.course_lesson_progress (user_id);

GRANT SELECT, INSERT, UPDATE ON public.course_lesson_progress TO authenticated;
GRANT ALL ON public.course_lesson_progress TO service_role;

ALTER TABLE public.course_lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Learners can read their own course progress"
ON public.course_lesson_progress FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Learners can create their own course progress"
ON public.course_lesson_progress FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Learners can update their own course progress"
ON public.course_lesson_progress FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);