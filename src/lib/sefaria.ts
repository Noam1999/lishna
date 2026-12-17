// Sefaria API loader for the "לימוד חווייתי" feature.
// Text is always rendered natively inside the app — no external redirects.
// Supports both Talmud Bavli ("Berakhot") and Yerushalmi ("Jerusalem Talmud Berakhot").
import { SHAS } from '@/data/shas';
import { YERUSHALMI } from '@/data/yerushalmi';

const stripHtml = (s: string) =>
  s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&thinsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const flatten = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(flatten);
  return [];
};

export interface SefariaText {
  ref: string;
  lines: string[];
}

const cache = new Map<string, SefariaText>();

const fetchRef = async (ref: string): Promise<string[]> => {
  const res = await fetch(
    `https://www.sefaria.org/api/texts/${encodeURIComponent(ref)}?context=0&commentary=0`
  );
  if (!res.ok) throw new Error(`Sefaria ${res.status}`);
  const json = await res.json();
  if (json?.error) throw new Error('Invalid Sefaria reference');
  return flatten(json?.he).map(stripHtml).filter(Boolean);
};

export const fetchSefariaAmud = async (
  sefariaName: string,
  daf: string,
  amud: 'a' | 'b',
  pageRefs?: Record<string, string[]>
): Promise<SefariaText> => {
  pageRefs ??= [...SHAS, ...YERUSHALMI].flatMap((s) => s.masechtot).find((m) => m.sefaria === sefariaName)?.pageRefs;
  const mapped = pageRefs?.[`${daf}${amud}`];
  if (pageRefs && !mapped?.length) throw new Error('Unavailable page');
  const ref = mapped?.join('|') ?? `${sefariaName}.${daf}${amud}`;
  const cached = cache.get(ref);
  if (cached) return cached;

  const lines = (await Promise.all((mapped ?? [ref]).map(fetchRef))).flat();
  if (!lines.length) throw new Error('empty');
  const result = { ref, lines };
  cache.set(ref, result);
  return result;
};
