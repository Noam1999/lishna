CREATE TABLE public.study_goals (
  user_id uuid PRIMARY KEY,
  corpus text NOT NULL DEFAULT 'bavli',
  seder_id text NOT NULL,
  masechet_id text NOT NULL,
  pace text NOT NULL DEFAULT 'daf_week',
  completed jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_goals TO authenticated;
GRANT ALL ON public.study_goals TO service_role;
ALTER TABLE public.study_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own select" ON public.study_goals FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own insert" ON public.study_goals FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own update" ON public.study_goals FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own delete" ON public.study_goals FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);