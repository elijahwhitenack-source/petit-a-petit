import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { cardId, initialCardTypes, introduceItems, recordReview } from './cards';
import { Again, Good, isMastered, schedule } from './fsrs';
import { dueQueue, newItemsStatus } from './queue';
import { getItem } from '../content';
import type { SrsCard } from '../db/types';

const DAY = 86_400_000;

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('card generation', () => {
  it('words get recognition + listening, plus cloze when the item has one', () => {
    expect(initialCardTypes(getItem('word.tu'))).toEqual(['recognition', 'listening']);
    expect(initialCardTypes(getItem('chunk.je-voudrais-un-cafe'))).toEqual(['recognition', 'listening', 'cloze']);
  });

  it('sound items get only minimal-pair cards, and only with pairs', () => {
    expect(initialCardTypes(getItem('sound.u-vs-ou'))).toEqual(['minimal-pair']);
    expect(initialCardTypes(getItem('sound.r'))).toEqual([]);
  });

  it('introducing items creates item rows and cards once', async () => {
    const now = new Date('2026-11-02T10:00:00');
    expect(await introduceItems(['word.tu', 'chunk.bonjour'], now)).toBe(2);
    expect(await introduceItems(['word.tu'], now)).toBe(0);
    expect(await db.items.count()).toBe(2);
    expect((await db.cards.toArray()).map((c) => c.id).sort()).toEqual([
      'chunk.bonjour::cloze',
      'chunk.bonjour::listening',
      'chunk.bonjour::recognition',
      'word.tu::listening',
      'word.tu::recognition',
    ]);
    expect((await db.items.get('word.tu'))?.sourceId).toBe('phase0');
  });

  it('new cards are first due tomorrow (local midnight), not straight after the lesson', async () => {
    const now = new Date('2026-11-02T21:30:00');
    await introduceItems(['word.tu'], now);
    const card = (await db.cards.get(cardId('word.tu', 'recognition')))!;
    expect(new Date(card.fsrs.due)).toEqual(new Date('2026-11-03T00:00:00'));
    expect(dueQueue([card], now)).toEqual([]);
    expect(dueQueue([card], new Date('2026-11-03T08:00:00'))).toHaveLength(1);
  });
});

describe('FSRS wrapper', () => {
  async function recognitionCard(now: Date): Promise<SrsCard> {
    await introduceItems(['word.tu'], now);
    return (await db.cards.get(cardId('word.tu', 'recognition')))!;
  }

  it('grading moves the due date forward and logs the review', async () => {
    const now = new Date('2026-11-02T10:00:00');
    const card = await recognitionCard(now);
    const after = await recordReview(card, Good, 4000, now);
    expect(new Date(after.fsrs.due).getTime()).toBeGreaterThan(now.getTime());
    expect(after.fsrs.reps).toBe(1);
    expect(after.lastRating).toBe(Good);
    const logs = await db.reviewLogs.toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ cardId: card.id, rating: Good, elapsedMs: 4000 });
  });

  it('Again schedules sooner than Good', async () => {
    const now = new Date('2026-11-02T10:00:00');
    const card = await recognitionCard(now);
    const again = schedule(card, Again, now).card;
    const good = schedule(card, Good, now).card;
    expect(new Date(again.fsrs.due).getTime()).toBeLessThanOrEqual(new Date(good.fsrs.due).getTime());
  });

  it('production unlocks only once recognition stability reaches 3 days', async () => {
    let now = new Date('2026-11-02T10:00:00');
    let card = await recognitionCard(now);
    const production = () => db.cards.get(cardId('word.tu', 'production'));
    while (card.fsrs.stability < 3) {
      expect(await production()).toBeUndefined();
      now = new Date(Math.max(now.getTime() + DAY, new Date(card.fsrs.due).getTime()));
      card = await recordReview(card, Good, 3000, now);
    }
    expect(await production()).toMatchObject({ type: 'production', itemId: 'word.tu' });
  });

  it('mastered = stability ≥ 21 and the last rating was not Again', () => {
    const base = { id: 'x::recognition', itemId: 'x', type: 'recognition' as const, suspended: false, createdAt: 0 };
    const fsrs = { stability: 25 } as SrsCard['fsrs'];
    expect(isMastered({ ...base, fsrs, lastRating: Good })).toBe(true);
    expect(isMastered({ ...base, fsrs, lastRating: Again })).toBe(false);
    expect(isMastered({ ...base, fsrs: { stability: 10 } as SrsCard['fsrs'], lastRating: Good })).toBe(false);
  });
});

describe('queue', () => {
  const mk = (itemId: string, type: SrsCard['type'], dueMs: number): SrsCard => ({
    id: `${itemId}::${type}`,
    itemId,
    type,
    suspended: false,
    createdAt: 0,
    fsrs: { due: new Date(dueMs) } as SrsCard['fsrs'],
  });

  it('only includes due, unsuspended cards', () => {
    const now = new Date(10_000);
    const cards = [mk('a', 'recognition', 5_000), mk('b', 'recognition', 20_000), { ...mk('c', 'cloze', 1), suspended: true }];
    expect(dueQueue(cards, now).map((c) => c.itemId)).toEqual(['a']);
  });

  it('interleaves card types and items', () => {
    const now = new Date(100);
    const cards = [
      mk('a', 'listening', 1),
      mk('b', 'listening', 2),
      mk('c', 'listening', 3),
      mk('a', 'recognition', 4),
      mk('b', 'recognition', 5),
    ];
    const q = dueQueue(cards, now);
    for (let i = 1; i < q.length; i++) expect(q[i].itemId).not.toBe(q[i - 1].itemId);
    expect(q.map((c) => c.type)).toEqual(['listening', 'recognition', 'listening', 'recognition', 'listening']);
  });

  it('pauses new items above 60 due reviews, and at the daily limit', () => {
    expect(newItemsStatus(61, 0, 10)).toEqual({ allowed: false, reason: 'backlog' });
    expect(newItemsStatus(60, 0, 10)).toEqual({ allowed: true, remaining: 10 });
    expect(newItemsStatus(5, 10, 10)).toEqual({ allowed: false, reason: 'limit' });
  });
});
