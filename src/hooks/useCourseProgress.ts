import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface CourseProgressEntry {
  bestScore: number;
  completedAt: string;
}

export type CourseProgress = Record<string, CourseProgressEntry>;
const STORAGE_KEY = 'lishna:course-progress:v1';

const readGuestProgress = (): CourseProgress => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as CourseProgress;
  } catch {
    return {};
  }
};

export const useCourseProgress = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['course-progress', user?.id ?? 'guest'];

  const query = useQuery({
    queryKey,
    queryFn: async (): Promise<CourseProgress> => {
      if (!user) return readGuestProgress();
      const { data, error } = await supabase
        .from('course_lesson_progress')
        .select('lesson_id, best_score, completed_at')
        .eq('user_id', user.id);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((row) => [row.lesson_id, {
        bestScore: row.best_score,
        completedAt: row.completed_at,
      }]));
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ lessonId, score }: { lessonId: string; score: number }) => {
      const previous = query.data?.[lessonId];
      const entry = {
        bestScore: Math.max(score, previous?.bestScore ?? 0),
        completedAt: previous?.completedAt ?? new Date().toISOString(),
      };
      if (!user) {
        const next = { ...readGuestProgress(), [lessonId]: entry };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return entry;
      }
      const { error } = await supabase.from('course_lesson_progress').upsert({
        user_id: user.id,
        lesson_id: lessonId,
        best_score: entry.bestScore,
        completed_at: entry.completedAt,
      }, { onConflict: 'user_id,lesson_id' });
      if (error) throw error;
      return entry;
    },
    onSuccess: (entry, { lessonId }) => {
      queryClient.setQueryData<CourseProgress>(queryKey, (old) => ({ ...(old ?? {}), [lessonId]: entry }));
    },
  });

  return {
    progress: query.data ?? {},
    loading: query.isLoading,
    saving: mutation.isPending,
    completeLesson: mutation.mutateAsync,
    error: query.error,
  };
};
