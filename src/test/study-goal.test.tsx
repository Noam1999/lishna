import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useStudyGoal } from '@/components/StudyTrack';

const api = vi.hoisted(() => ({ from: vi.fn(), del: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: api.from } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'learner-id' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const goal = { corpus: 'bavli', seder_id: 'kodashim', masechet_id: 'tamid', pace: 'daf_week', completed: {} };
const setup = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(['study-goal', 'learner-id'], goal);
  api.from.mockReturnValue({ delete: api.del, select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: goal, error: null }) }) }) });
  api.del.mockReturnValue({ eq: api.eq }); api.eq.mockReturnValue({ select: api.select });
  const hook = renderHook(() => useStudyGoal(), { wrapper: ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
  return { ...hook, qc };
};
beforeEach(() => vi.clearAllMocks());
describe('delete personal study goal', () => {
  it('deletes only the signed-in user goal and clears its shared cache after success', async () => {
    api.select.mockResolvedValue({ data: [{ user_id: 'learner-id' }], error: null });
    const { result, qc } = setup();
    await act(async () => { await result.current.deleteGoal.mutateAsync(); });
    expect(api.eq).toHaveBeenCalledWith('user_id', 'learner-id');
    expect(qc.getQueryData(['study-goal', 'learner-id'])).toBeNull();
  });
  it('keeps the goal when deletion fails', async () => {
    api.select.mockResolvedValue({ data: null, error: new Error('denied') });
    const { result, qc } = setup();
    await act(async () => { await expect(result.current.deleteGoal.mutateAsync()).rejects.toThrow('denied'); });
    await waitFor(() => expect(result.current.deleteGoal.isError).toBe(true));
    expect(qc.getQueryData(['study-goal', 'learner-id'])).toEqual(goal);
  });
});