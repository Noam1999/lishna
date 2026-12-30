DROP POLICY "Learners can read their own course progress" ON public.course_lesson_progress;
CREATE POLICY "Learners can read their own course progress"
ON public.course_lesson_progress FOR SELECT TO authenticated
USING (user_id = (select auth.uid()));

DROP POLICY "Learners can create their own course progress" ON public.course_lesson_progress;
CREATE POLICY "Learners can create their own course progress"
ON public.course_lesson_progress FOR INSERT TO authenticated
WITH CHECK (user_id = (select auth.uid()));

DROP POLICY "Learners can update their own course progress" ON public.course_lesson_progress;
CREATE POLICY "Learners can update their own course progress"
ON public.course_lesson_progress FOR UPDATE TO authenticated
USING (user_id = (select auth.uid()))
WITH CHECK (user_id = (select auth.uid()));