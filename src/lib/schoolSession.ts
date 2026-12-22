import { supabase } from '@/integrations/supabase/client';

export interface SchoolInfo {
  id: string;
  name: string;
  code: string;
}

/** Pre-configured school spaces (validated again server-side by join_school_by_code) */
export const SCHOOL_CODES: Record<string, string> = {
  '5060': 'בית ספר רמב"ם',
  '8585': 'בית ספר וולפסון',
  '8080': 'בית ספר לישנא',
  '7090': 'תלמוד תורה ברקאי',
};

export const MAX_CLASSES_PER_SCHOOL = 4;
export const MAX_STUDENTS_PER_CLASS = 30;

export const normalizeSchoolCode = (code: string) => code.replace(/\s/g, '');

export const loadSchoolSession = async (uid: string): Promise<SchoolInfo | null> => {
  const { data: memberships, error } = await supabase.from('school_members')
    .select('school_id').eq('user_id', uid).order('joined_at', { ascending: false });
  if (error) throw error;
  const cached = getSchoolSession(uid);
  const membership = memberships?.find((m) => m.school_id === cached?.id) ?? memberships?.[0];
  if (!membership) { clearSchoolSession(uid); return null; }
  const { data: school, error: schoolError } = await supabase.from('schools')
    .select('id, name, school_code').eq('id', membership.school_id).maybeSingle();
  if (schoolError) throw schoolError;
  if (!school) { clearSchoolSession(uid); return null; }
  const info = { id: school.id, name: school.name, code: school.school_code };
  setSchoolSession(uid, info);
  return info;
};

export const joinSchoolSpace = async (uid: string, code: string): Promise<SchoolInfo> => {
  const { data, error } = await supabase.rpc('join_school_by_code', { _code: normalizeSchoolCode(code) });
  const result = data as { error?: string; id?: string; name?: string; code?: string } | null;
  if (error) throw error;
  if (!result?.id || !result.name || !result.code || result.error) throw new Error('school_not_found');
  const info = { id: result.id, name: result.name, code: result.code };
  setSchoolSession(uid, info);
  return info;
};

const key = (uid: string) => `lishna:school:${uid}`;

export const getSchoolSession = (uid?: string | null): SchoolInfo | null => {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(key(uid));
    return raw ? (JSON.parse(raw) as SchoolInfo) : null;
  } catch {
    return null;
  }
};

export const setSchoolSession = (uid: string, info: SchoolInfo) => {
  try {
    localStorage.setItem(key(uid), JSON.stringify(info));
  } catch {
    /* ignore */
  }
};

export const clearSchoolSession = (uid: string) => {
  try {
    localStorage.removeItem(key(uid));
  } catch {
    /* ignore */
  }
};
