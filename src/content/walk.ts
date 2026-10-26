import type {
  CafeScript,
  ContentBundle,
  ContentItem,
  CultureCard,
  DialogueLine,
  Lesson,
  LessonFile,
} from './types.ts';

/** Every lesson-bearing file in path order: Phase 0, Phase 1, then units. */
export function lessonFiles(c: ContentBundle): LessonFile[] {
  return [c.phase0, c.phase1, ...c.units];
}

export function allItems(c: ContentBundle): ContentItem[] {
  return [...lessonFiles(c).flatMap((f) => f.items), ...c.salons.flatMap((s) => s.items)];
}

export function allLessons(c: ContentBundle): Lesson[] {
  return lessonFiles(c).flatMap((f) => f.lessons);
}

export function allCards(c: ContentBundle): CultureCard[] {
  return [...c.units.map((u) => u.twin), ...c.salons.flatMap((s) => s.cards), ...c.myths];
}

export function allScripts(c: ContentBundle): CafeScript[] {
  return [...c.cafe, c.onboarding.roleplay];
}

export function lessonLines(lesson: Lesson): DialogueLine[] {
  return lesson.steps.flatMap((s) => (s.type === 'listen' ? s.lines : []));
}
