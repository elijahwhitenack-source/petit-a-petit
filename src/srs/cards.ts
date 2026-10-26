import { PRODUCTION_UNLOCK_STABILITY_DAYS } from '../config/app';
import { getItem, ITEM_SOURCE } from '../content';
import type { ContentItem } from '../content/types';
import { db } from '../db/db';
import type { CardType, Grade, Item, SrsCard } from '../db/types';
import { newFsrsCard, schedule } from './fsrs';

// Card generation (spec §7.2) and recording reviews.

export const cardId = (itemId: string, type: CardType) => `${itemId}::${type}`;

/** Card types created when an item is introduced. Production comes later (see below). */
export function initialCardTypes(item: ContentItem): CardType[] {
  if (item.kind === 'sound') return item.pairs?.length ? ['minimal-pair'] : [];
  const types: CardType[] = ['recognition', 'listening'];
  if (item.cloze) types.push('cloze');
  return types;
}

/** Local midnight after `now`: a newly met item is first reviewed tomorrow, not minutes later. */
export function firstReviewDue(now: Date): Date {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d;
}

function makeCard(itemId: string, type: CardType, now: Date): SrsCard {
  return {
    id: cardId(itemId, type),
    itemId,
    type,
    fsrs: { ...newFsrsCard(now), due: firstReviewDue(now) },
    suspended: false,
    createdAt: now.getTime(),
  };
}

/**
 * Marks items as introduced and creates their cards. Re-introducing an item is a no-op, so
 * replaying a lesson never resets progress. Returns how many items were new.
 */
export async function introduceItems(itemIds: string[], now = new Date()): Promise<number> {
  return db.transaction('rw', db.items, db.cards, async () => {
    let added = 0;
    for (const id of itemIds) {
      if (await db.items.get(id)) continue;
      const item = getItem(id);
      const row: Item = {
        id,
        kind: item.kind,
        fr: item.fr,
        en: item.en,
        sourceId: ITEM_SOURCE.get(id) ?? '',
        unlockedAt: now.getTime(),
        ...(item.audioId ? { audioId: item.audioId } : {}),
      };
      await db.items.add(row);
      const cards = initialCardTypes(item).map((t) => makeCard(id, t, now));
      if (cards.length) await db.cards.bulkPut(cards);
      added++;
    }
    return added;
  });
}

/** Records one rating: updates the card, logs it, and unlocks production when it's earned. */
export async function recordReview(
  card: SrsCard,
  rating: Grade,
  elapsedMs: number,
  now = new Date(),
): Promise<SrsCard> {
  const { card: next, log } = schedule(card, rating, now);
  await db.transaction('rw', db.cards, db.reviewLogs, async () => {
    await db.cards.put(next);
    await db.reviewLogs.add({ cardId: card.id, rating, reviewedAt: now.getTime(), elapsedMs, log });
    if (next.type === 'recognition') await maybeUnlockProduction(next, now);
  });
  return next;
}

/** Production card appears once recognition stability reaches the threshold (spec §7.2). */
export async function maybeUnlockProduction(recognition: SrsCard, now = new Date()): Promise<boolean> {
  if (recognition.fsrs.stability < PRODUCTION_UNLOCK_STABILITY_DAYS) return false;
  const id = cardId(recognition.itemId, 'production');
  if (await db.cards.get(id)) return false;
  await db.cards.put(makeCard(recognition.itemId, 'production', now));
  return true;
}
