import { describe, it, expect } from 'vitest';
import { SHAS, amudimOf, amudimAt, dapimOf } from '@/data/shas';
import { YERUSHALMI } from '@/data/yerushalmi';

const bavli = (id: string) => SHAS.flatMap((s) => s.masechtot).find((m) => m.id === id)!;
describe('actual tractate pages', () => {
  it('starts Tamid at 25b and includes only its 17 real amudim', () => {
    const m = bavli('tamid');
    expect(amudimOf(m)).toHaveLength(17);
    expect(amudimOf(m)[0]).toBe('25b');
    expect(amudimOf(m).at(-1)).toBe('33b');
    expect(dapimOf(m)[0].id).toBe('25');
    expect(amudimAt(m, '25')).toEqual(['b']);
  });
  it('excludes nonexistent final b sides', () => {
    expect(amudimOf(bavli('berakhot')).at(-1)).toBe('64a');
    expect(amudimAt(bavli('berakhot'), '64')).toEqual(['a']);
    expect(amudimOf(bavli('shabbat')).at(-1)).toBe('157b');
  });
  it('uses separate verified Shekalim pagination for Bavli and Yerushalmi', () => {
    const b = bavli('shekalim');
    const y = YERUSHALMI.flatMap((s) => s.masechtot).find((m) => m.id === 'shekalim')!;
    expect(amudimOf(b)).toHaveLength(42);
    expect(amudimOf(b)[0]).toBe('2a');
    expect(amudimOf(b).at(-1)).toBe('22b');
    expect(amudimOf(y)[0]).toBe('1a');
    expect(amudimOf(y).at(-1)).toBe('33b');
    expect(b.pageRefs!['2a']).not.toEqual(y.pageRefs!['2a']);
  });
  it('uses explicit nonempty references for all available Yerushalmi pages', () => {
    for (const m of YERUSHALMI.flatMap((s) => s.masechtot)) {
      expect(amudimOf(m)[0]).toBe('1a');
      for (const p of amudimOf(m)) expect(m.pageRefs![p].length).toBeGreaterThan(0);
    }
  });
  it('offers no pages for unavailable tractates', () => {
    expect(amudimOf(bavli('middot'))).toEqual([]);
    expect(dapimOf(bavli('middot'))).toEqual([]);
  });
});