import { describe, expect, it } from 'vitest';
import { ALL_COURSE_LESSONS, COURSE_UNITS, CourseAnswer, getCourseLesson, getLessonMistakes, getNextLesson, isLessonUnlocked } from '@/data/aramaicCourse';

describe('Aramaic course rules', () => {
  it('teaches ten common words gradually in the first unit', () => {
    expect(COURSE_UNITS).toHaveLength(2);
    expect(COURSE_UNITS[0].words).toHaveLength(10);
    for (const lesson of COURSE_UNITS[0].lessons.slice(0, 5)) {
      expect(lesson.steps.filter((step) => step.type === 'learn')).toHaveLength(2);
    }
  });

  it('opens only the first lesson before any progress, independently of learned dictionary words', () => {
    expect(isLessonUnlocked('u1-l1', {})).toBe(true);
    expect(isLessonUnlocked('u1-l2', {})).toBe(false);
    expect(isLessonUnlocked('u2-l1', {})).toBe(false);
  });

  it('opens the next lesson after completion and keeps later lessons locked', () => {
    const completed = { 'u1-l1': { bestScore: 0 } };
    expect(isLessonUnlocked('u1-l2', completed)).toBe(true);
    expect(isLessonUnlocked('u1-l3', completed)).toBe(false);
    expect(getNextLesson('u1-challenge')?.id).toBe('u2-l1');
    expect(isLessonUnlocked('u2-l1', { 'u1-challenge': {} })).toBe(true);
  });

  it('has a unique correct option and an explanation for each choice', () => {
    for (const lesson of ALL_COURSE_LESSONS) {
      for (const step of lesson.steps) {
        if (step.type !== 'choice') continue;
        expect(new Set(step.options).size).toBe(step.options.length);
        expect(step.options.filter((option) => option === step.correctAnswer)).toHaveLength(1);
        expect(step.explanation.length).toBeGreaterThan(10);
      }
    }
  });

  it('keeps every mistake and its explanation for review', () => {
    const answer = (stepId: string, correct: boolean): CourseAnswer => ({ stepId, correct, prompt: 'מאי', selectedAnswer: correct ? 'מה' : 'מי', correctAnswer: 'מה', explanation: 'מאי פירושו מה, מאן פירושו מי.' });
    const answers = [answer('first', false), answer('second', true), answer('third', false)];
    expect(getLessonMistakes(answers)).toEqual([answers[0], answers[2]]);
  });

  it('rejects an unknown lesson and has no next lesson after the final challenge', () => {
    expect(getCourseLesson('missing')).toBeUndefined();
    expect(isLessonUnlocked('missing', {})).toBe(false);
    expect(getNextLesson('u2-challenge')).toBeUndefined();
  });
});
