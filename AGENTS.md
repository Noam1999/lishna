- Study track (Experiential "המסלול שלי"): one row per user in study_goals, completed = {amudKey: isoTime}; mode lives in ?mode=track. Why: weekly progress and push reminders read completion times.
- AI page comprehension quiz reuses gemara-chavruta with mode "quiz" (same AI quota). Why: one quota path, less code.
- Teacher AI lives in teacher-ai and uses database RPCs for staff checks, class aggregates and its separate daily/weekly quotas. Why: student data and usage limits must be enforced server-side.

- Aramaic course uses static unit/lesson definitions in src/data/aramaicCourse.ts and account-owned course_lesson_progress through useCourseProgress; lesson completion reuses existing quiz reward/streak APIs and StreakCelebration. Why: keep the course independent of learned dictionary words while sharing progression and feedback.
