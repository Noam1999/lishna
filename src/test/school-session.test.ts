import { beforeEach, describe, expect, it, vi } from 'vitest';
import { joinSchoolSpace, loadSchoolSession, getSchoolSession, setSchoolSession } from '@/lib/schoolSession';

const api = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: api }));
const schools = [
  { id: 'ram', name: 'בית ספר רמב"ם', code: '5060' },
  { id: 'wolf', name: 'בית ספר וולפסון', code: '8585' },
  { id: 'lishna', name: 'בית אוהל שלמה', code: '8080' },
];

beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); });

describe('school space entry', () => {
  it.each(schools)('retains $code with multiple school memberships', async (school) => {
    setSchoolSession('user', school);
    const lookup = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: schools.map((s) => ({ school_id: s.id })), error: null }),
      maybeSingle: vi.fn().mockResolvedValue({ data: { id: school.id, name: school.name, school_code: school.code }, error: null }) };
    api.from.mockReturnValue(lookup);
    expect(await loadSchoolSession('user')).toEqual(school);
    expect(lookup.eq).toHaveBeenCalledWith('id', school.id);
  });

  it('joins using the code only, without a teacher name', async () => {
    const school = schools[0];
    api.rpc.mockResolvedValue({ data: school, error: null });
    expect(await joinSchoolSpace('user', '50 60')).toEqual(school);
    expect(api.rpc).toHaveBeenCalledWith('join_school_by_code', { _code: '5060' });
    expect(getSchoolSession('user')).toEqual(school);
    expect(api.from).not.toHaveBeenCalled();
  });

  it('does not clear the selected school on a failed membership request', async () => {
    setSchoolSession('user', schools[0]);
    api.from.mockReturnValue({ select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: null, error: new Error('offline') }) });
    await expect(loadSchoolSession('user')).rejects.toThrow('offline');
    expect(getSchoolSession('user')).toEqual(schools[0]);
  });

  it('does not use cached membership after membership was removed', async () => {
    setSchoolSession('user', schools[0]);
    api.from.mockReturnValue({ select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [], error: null }) });
    expect(await loadSchoolSession('user')).toBeNull();
    expect(getSchoolSession('user')).toBeNull();
  });
});