import type { DictionaryWord } from '@/contexts/DictionaryContext';
import type { QuizQuestion } from '@/data/experiential';

const wordKey = (word: string) => word.normalize('NFD')
  .replace(/[\u0591-\u05C7]/g, '').replace(/[^\u05D0-\u05EA\s]/g, '').trim().replace(/\s+/g, ' ');

export const buildExperientialQuiz = (words: DictionaryWord[], dictionary: DictionaryWord[]): QuizQuestion[] => {
  const unique = new Map<string, DictionaryWord>();
  for (const word of words) {
    const key = wordKey(word.aramaic);
    if (key && !unique.has(key)) unique.set(key, word);
    if (unique.size === 10) break;
  }
  return [...unique.values()].map((word) => {
    const distractors = [...new Map(dictionary
      .filter((d) => wordKey(d.aramaic) !== wordKey(word.aramaic) && wordKey(d.hebrew) !== wordKey(word.hebrew))
      .map((d) => [wordKey(d.hebrew), d.hebrew])).values()]
      .sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [...distractors, word.hebrew].sort(() => Math.random() - 0.5);
    return {
      question: `מה פירוש המילה "${word.aramaic}"?`,
      options,
      correct: options.indexOf(word.hebrew),
      explanation: word.culturalContext,
    };
  });
};