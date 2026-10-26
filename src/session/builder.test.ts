import { describe, expect, it } from 'vitest';
import { buildSession, reviewCap, type BuilderInput } from './builder';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `item${i}::recognition`);

function input(over: Partial<BuilderInput> = {}): BuilderInput {
  return {
    minutes: 15,
    dueCardIds: ids(12),
    nextLesson: { id: 'phase0.lesson3', title: 'The French « r »', phase: 0, minutes: 5 },
    newItems: { allowed: true, remaining: 10 },
    listen: { lessonId: 'phase1.lesson1', stepIndex: 4, title: 'At the bakery' },
    speak: { mode: 'painting', paintingId: 'paint.courbet-demoiselles', title: 'Describe the painting' },
    phraseItemId: 'chunk.bonjour',
    phraseTitle: 'Bonjour !',
    cafe: { scriptId: 'cafe.paris-cafe', title: 'Antoine at the café' },
    read: { mode: 'myth', id: 'myth.brioche', title: 'Myth or true?' },
    ...over,
  };
}

const kinds = (i: BuilderInput) => buildSession(i).steps.map((s) => s.kind);

describe('buildSession', () => {
  it('5 min: reviews, then phrase of the day', () => {
    expect(kinds(input({ minutes: 5 }))).toEqual(['review', 'speak']);
    const plan = buildSession(input({ minutes: 5 }));
    expect(plan.steps[1]).toMatchObject({ mode: 'repeat', itemId: 'chunk.bonjour' });
  });

  it('15 min: reviews, new lesson, listening, speaking', () => {
    expect(kinds(input())).toEqual(['review', 'lesson', 'listen', 'speak']);
  });

  it('30 min: everything in 15, plus café and reading', () => {
    expect(kinds(input({ minutes: 30 }))).toEqual(['review', 'lesson', 'listen', 'speak', 'cafe', 'read']);
  });

  it('caps the review block so it fits its time (8 s per card)', () => {
    expect(reviewCap(5)).toBe(22);
    expect(reviewCap(15)).toBe(37);
    const plan = buildSession(input({ dueCardIds: ids(100) }));
    const review = plan.steps[0];
    expect(review.kind === 'review' && review.cardIds).toHaveLength(37);
    expect(review.minutes).toBe(5);
  });

  it('no reviews due: the lesson gets the time, even in 5 minutes', () => {
    expect(kinds(input({ dueCardIds: [] }))).toEqual(['lesson', 'listen', 'speak']);
    expect(kinds(input({ minutes: 5, dueCardIds: [] }))).toEqual(['lesson', 'speak']);
  });

  it('review backlog over 60: no new lesson, and says why in one friendly line', () => {
    const plan = buildSession(input({ dueCardIds: ids(80), newItems: { allowed: false, reason: 'backlog' } }));
    expect(plan.steps.map((s) => s.kind)).toEqual(['review', 'listen', 'speak']);
    expect(plan.note).toMatch(/reviews are waiting/);
  });

  it('daily new-item limit reached: no lesson, gentle note', () => {
    const plan = buildSession(input({ newItems: { allowed: false, reason: 'limit' } }));
    expect(plan.steps.some((s) => s.kind === 'lesson')).toBe(false);
    expect(plan.note).toMatch(/More tomorrow/);
  });

  it('first ever session (nothing due, first lesson next) still has a full plan', () => {
    const plan = buildSession(input({ dueCardIds: [], minutes: 30 }));
    expect(plan.steps.map((s) => s.kind)).toEqual(['lesson', 'listen', 'speak', 'cafe', 'read']);
    expect(plan.note).toBeUndefined();
  });

  it('labels lessons by phase', () => {
    const lesson = (phase: number) =>
      buildSession(input({ nextLesson: { id: 'x', title: 'x', phase, minutes: 5 } })).steps.find((s) => s.kind === 'lesson')!.label;
    expect(lesson(0)).toBe('New sound');
    expect(lesson(1)).toBe('New phrases');
    expect(lesson(3)).toBe('New lesson');
  });

  it('totals the estimated minutes', () => {
    const plan = buildSession(input());
    expect(plan.totalMinutes).toBe(plan.steps.reduce((n, s) => n + s.minutes, 0));
  });
});
