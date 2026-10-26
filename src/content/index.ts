import { CONTENT } from './bundle';
import type { CafeScript, ContentItem, CultureCard, ItineraryStop, Lesson, UnitFile } from './types';
import { allCards, allItems, allLessons } from './walk';

// Runtime lookups over the (build-validated) content.

export { CONTENT };

export const ITEMS: readonly ContentItem[] = allItems(CONTENT);
const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

/** Lessons in the recommended path: Phase 0 → Phase 1 → available units in order. */
export const PATH: readonly Lesson[] = allLessons(CONTENT);
const LESSON_BY_ID = new Map(PATH.map((l) => [l.id, l]));

const CARD_BY_ID = new Map(allCards(CONTENT).map((c) => [c.id, c]));
const SCRIPT_BY_ID = new Map(CONTENT.cafe.map((s) => [s.id, s]));
const UNIT_BY_ID = new Map(CONTENT.units.map((u) => [u.id, u]));

export function getItem(id: string): ContentItem {
  const item = ITEM_BY_ID.get(id);
  if (!item) throw new Error(`Unknown item: ${id}`);
  return item;
}

export function getLesson(id: string): Lesson | undefined {
  return LESSON_BY_ID.get(id);
}

export function getCard(id: string): CultureCard | undefined {
  return CARD_BY_ID.get(id);
}

export function getScript(id: string): CafeScript | undefined {
  return SCRIPT_BY_ID.get(id);
}

export function getUnit(id: string): UnitFile | undefined {
  return UNIT_BY_ID.get(id);
}

export const ITINERARY: readonly ItineraryStop[] = CONTENT.itinerary;

/** Lesson ids that make up a lesson or a whole unit (for can-do links). */
export function lessonIdsFor(lessonOrUnitId: string): string[] {
  const unit = UNIT_BY_ID.get(lessonOrUnitId);
  if (unit) return unit.lessons.map((l) => l.id);
  return LESSON_BY_ID.has(lessonOrUnitId) ? [lessonOrUnitId] : [];
}

/** Audio file id for an item: explicit audioId, else the item id. */
export function audioIdFor(item: ContentItem): string {
  return item.audioId ?? item.id;
}
