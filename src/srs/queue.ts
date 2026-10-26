import { REVIEW_BACKLOG_PAUSE_NEW } from '../config/app';
import type { Item, SrsCard } from '../db/types';
import { isDue } from './fsrs';
import { localDateKey } from '../lib/dates';

/**
 * Due cards ordered by due date, but interleaved so the same card type (or the same item)
 * doesn't come up twice in a row when there's an alternative (spec §7.5).
 */
export function dueQueue(cards: SrsCard[], now: Date): SrsCard[] {
  const due = cards
    .filter((c) => isDue(c, now))
    .sort((a, b) => new Date(a.fsrs.due).getTime() - new Date(b.fsrs.due).getTime());
  const out: SrsCard[] = [];
  const pool = [...due];
  while (pool.length) {
    const prev = out.at(-1);
    let i = prev ? pool.findIndex((c) => c.type !== prev.type && c.itemId !== prev.itemId) : 0;
    if (i < 0) i = pool.findIndex((c) => c.itemId !== prev!.itemId);
    if (i < 0) i = 0;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

export function itemsIntroducedOn(items: Item[], now: Date): number {
  const today = localDateKey(now);
  return items.filter((i) => i.unlockedAt && localDateKey(new Date(i.unlockedAt)) === today).length;
}

export type NewItemsStatus =
  | { allowed: true; remaining: number }
  | { allowed: false; reason: 'backlog' | 'limit' };

/**
 * Whether today's session may introduce new items (spec §7.5). A lesson that starts under the
 * limit may finish slightly over it, so lessons are never cut in half.
 */
export function newItemsStatus(dueCount: number, introducedToday: number, perDay: number): NewItemsStatus {
  if (dueCount > REVIEW_BACKLOG_PAUSE_NEW) return { allowed: false, reason: 'backlog' };
  if (introducedToday >= perDay) return { allowed: false, reason: 'limit' };
  return { allowed: true, remaining: perDay - introducedToday };
}
