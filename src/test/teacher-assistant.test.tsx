import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import TeacherAssistant from '@/components/TeacherAssistant';

const api = vi.hoisted(() => ({ rpc: vi.fn(), invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: api.rpc, functions: { invoke: api.invoke } },
}));
vi.mock('@/lib/haptics', () => ({ haptic: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
});

describe('teacher AI daily allowance', () => {
  it('blocks questions when the three daily messages are used', async () => {
    api.rpc.mockResolvedValue({ data: { ok: true, chat_left: 0, pages_left: 3 } });
    render(<TeacherAssistant classId="class-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'פתח את עוזר המורה' }));
    expect(await screen.findByText(/נותרו 0 שאלות היום/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('המכסה היומית נוצלה')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'שלח שאלה' })).toBeDisabled();
    expect(api.invoke).not.toHaveBeenCalled();
  });

  it('sends a class question and updates the remaining daily allowance', async () => {
    api.rpc.mockResolvedValue({ data: { ok: true, chat_left: 2, pages_left: 3 } });
    api.invoke.mockResolvedValue({ data: { result: 'הממוצע הוא 82.', usage: { chat_left: 1 } }, error: null });
    render(<TeacherAssistant classId="class-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'פתח את עוזר המורה' }));
    const question = await screen.findByRole('button', { name: 'מה הממוצע ואחוז ההגשה בכיתה?' });
    await waitFor(() => expect(question).toBeEnabled());
    fireEvent.click(question);
    await screen.findByText('הממוצע הוא 82.');
    expect(api.invoke).toHaveBeenCalledWith('teacher-ai', expect.objectContaining({
      body: expect.objectContaining({ mode: 'chat', classId: 'class-1' }),
    }));
    expect(screen.getByText(/נותרו 1 שאלות היום/)).toBeInTheDocument();
  });
});
