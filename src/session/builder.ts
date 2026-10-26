import { SECONDS_PER_REVIEW, type SessionMinutes } from '../config/app';
import type { NewItemsStatus } from '../srs/queue';

// The session builder (spec §8.1): a pure function from "what's due / what's next" to an
// ordered list of steps that fits the chosen time.

export type SpeakMoment =
  | { mode: 'repeat'; itemId: string }
  | { mode: 'painting'; paintingId: string }
  | { mode: 'about'; topic: string };

export type SessionStep =
  | { kind: 'review'; label: string; title: string; minutes: number; cardIds: string[] }
  | { kind: 'lesson'; label: string; title: string; minutes: number; lessonId: string }
  | { kind: 'listen'; label: string; title: string; minutes: number; lessonId: string; stepIndex: number }
  | ({ kind: 'speak'; label: string; title: string; minutes: number } & SpeakMoment)
  | { kind: 'cafe'; label: string; title: string; minutes: number; scriptId: string }
  | { kind: 'read'; label: string; title: string; minutes: number; mode: 'myth' | 'salon'; id: string };

export interface BuilderInput {
  minutes: SessionMinutes;
  /** Due cards, already ordered and interleaved. */
  dueCardIds: string[];
  nextLesson: { id: string; title: string; phase: number; minutes: number } | null;
  newItems: NewItemsStatus;
  listen: { lessonId: string; stepIndex: number; title: string } | null;
  speak: SpeakMoment & { title: string };
  phraseItemId: string;
  phraseTitle: string;
  cafe: { scriptId: string; title: string } | null;
  read: { mode: 'myth' | 'salon'; id: string; title: string } | null;
}

export interface SessionPlan {
  steps: SessionStep[];
  /** One friendly line when new material is held back (spec §7.5). */
  note?: string;
  totalMinutes: number;
}

/** Review block limits: ~3 min in a 5-minute session, ~5 min otherwise. */
export const REVIEW_MINUTES: Record<SessionMinutes, number> = { 5: 3, 15: 5, 30: 5 };

export function reviewCap(minutes: SessionMinutes): number {
  return Math.floor((REVIEW_MINUTES[minutes] * 60) / SECONDS_PER_REVIEW);
}

export function lessonLabel(phase: number): string {
  return phase === 0 ? 'New sound' : phase === 1 ? 'New phrases' : 'New lesson';
}

export function buildSession(input: BuilderInput): SessionPlan {
  const steps: SessionStep[] = [];
  const reviewIds = input.dueCardIds.slice(0, reviewCap(input.minutes));
  const hasReviews = reviewIds.length > 0;

  if (hasReviews) {
    steps.push({
      kind: 'review',
      label: 'Review',
      title: `${reviewIds.length} ${reviewIds.length === 1 ? 'card' : 'cards'} to refresh`,
      minutes: Math.max(1, Math.round((reviewIds.length * SECONDS_PER_REVIEW) / 60)),
      cardIds: reviewIds,
    });
  }

  const canLearn = input.newItems.allowed && !!input.nextLesson;
  // A 5-minute session only gets a lesson when there's nothing to review ("give the time to the
  // new lesson step").
  const wantsLesson = input.minutes !== 5 || !hasReviews;
  if (canLearn && wantsLesson) {
    const l = input.nextLesson!;
    steps.push({ kind: 'lesson', label: lessonLabel(l.phase), title: l.title, minutes: l.minutes, lessonId: l.id });
  }

  if (input.minutes === 5) {
    steps.push({
      kind: 'speak',
      label: 'Speak',
      title: `Phrase of the day: ${input.phraseTitle}`,
      minutes: 1,
      mode: 'repeat',
      itemId: input.phraseItemId,
    });
  } else {
    if (input.listen) {
      const { lessonId, stepIndex, title } = input.listen;
      steps.push({ kind: 'listen', label: 'Listen', title, minutes: 2, lessonId, stepIndex });
    }
    const { title, ...moment } = input.speak;
    steps.push({ kind: 'speak', label: 'Speak', title, minutes: 2, ...moment });
    if (input.minutes === 30) {
      if (input.cafe) steps.push({ kind: 'cafe', label: 'Café', title: input.cafe.title, minutes: 5, scriptId: input.cafe.scriptId });
      if (input.read) steps.push({ kind: 'read', label: 'Read', title: input.read.title, minutes: 2, mode: input.read.mode, id: input.read.id });
    }
  }

  return { steps, note: noteFor(input, wantsLesson), totalMinutes: steps.reduce((n, s) => n + s.minutes, 0) };
}

function noteFor(input: BuilderInput, wantsLesson: boolean): string | undefined {
  if (!wantsLesson) return undefined;
  if (!input.newItems.allowed && input.newItems.reason === 'backlog') {
    return 'Lots of reviews are waiting, so no new words today — catching up is the fastest way forward.';
  }
  if (!input.newItems.allowed && input.newItems.reason === 'limit') {
    return 'You’ve met plenty of new words today. More tomorrow, petit à petit.';
  }
  if (!input.nextLesson) return 'You’ve finished every lesson for now. Reviews keep it all fresh.';
  return undefined;
}
