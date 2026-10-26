import { createEmptyCard, fsrs, generatorParameters, type Card, type ReviewLog } from 'ts-fsrs';
import { ENABLE_FUZZ, MASTERED_STABILITY_DAYS, MAXIMUM_INTERVAL_DAYS, REQUEST_RETENTION } from '../config/app';
import type { Grade, SrsCard } from '../db/types';

// Thin wrapper around ts-fsrs with the spec's settings (§7.1), so the rest of the app
// never touches the library directly.

const scheduler = fsrs(
  generatorParameters({
    request_retention: REQUEST_RETENTION,
    maximum_interval: MAXIMUM_INTERVAL_DAYS,
    enable_fuzz: ENABLE_FUZZ,
  }),
);

export const Again: Grade = 1;
export const Hard: Grade = 2;
export const Good: Grade = 3;
export const Easy: Grade = 4;

export function newFsrsCard(now: Date): Card {
  return createEmptyCard(now);
}

/** Applies one rating. Returns the updated card (same id) and the library's review log. */
export function schedule(card: SrsCard, rating: Grade, now: Date): { card: SrsCard; log: ReviewLog } {
  const result = scheduler.next(card.fsrs, now, rating);
  return { card: { ...card, fsrs: result.card, lastRating: rating }, log: result.log };
}

export function isDue(card: SrsCard, now: Date): boolean {
  return !card.suspended && new Date(card.fsrs.due).getTime() <= now.getTime();
}

/** Spec §7.6: recognition card with stability ≥ 21 days whose last rating wasn't Again. */
export function isMastered(recognition: SrsCard | undefined): boolean {
  if (!recognition || recognition.type !== 'recognition') return false;
  return recognition.fsrs.stability >= MASTERED_STABILITY_DAYS && recognition.lastRating !== Again;
}
