import { describe, expect, it } from 'vitest';
import { buildExperientialQuiz } from '@/lib/experientialQuiz';
import type { DictionaryWord } from '@/contexts/DictionaryContext';

const word = (id: number, aramaic: string): DictionaryWord => ({
  id, aramaic, hebrew: `תרגום ${aramaic}`, type: 'פועל', culturalContext: '', learned: false,
});
const words = ['אמר', 'אזל', 'אתי', 'בעי', 'חזי', 'יתיב', 'נפיק', 'עביד', 'תנא', 'קאי', 'מאי', 'היכא'].map((w, i) => word(i, w));

describe('Experiential word quiz', () => {
  it('asks ten questions when more than ten page words are available', () => {
    const quiz = buildExperientialQuiz(words, words);
    expect(quiz).toHaveLength(10);
    expect(quiz.map((q) => q.question)).toEqual(words.slice(0, 10).map((w) => `מה פירוש המילה "${w.aramaic}"?`));
  });
  it('uses only available page words when fewer than ten exist', () => {
    expect(buildExperientialQuiz(words.slice(0, 3), words)).toHaveLength(3);
    expect(buildExperientialQuiz([], words)).toEqual([]);
  });
  it('does not repeat words even with different IDs, vowels or punctuation', () => {
    const quiz = buildExperientialQuiz([word(20, 'אָמַר'), word(21, 'אמר!'), ...words], words);
    expect(quiz).toHaveLength(10);
    expect(quiz.filter((q) => /אמר|אָמַר/.test(q.question))).toHaveLength(1);
    for (const q of quiz) {
      expect(q.correct).toBeGreaterThanOrEqual(0);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });
});