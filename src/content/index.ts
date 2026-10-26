import { CONTENT as RAW } from './bundle';
import { typeset } from './typography';
import type { CafeScript, ContentItem, CultureCard, ItineraryStop, Lesson, UnitFile } from './types';
import { allCards, allItems, allLessons, lessonFiles } from './walk';

// Runtime lookups over the (build-validated) content.

/** Content as displayed: French spacing made unbreakable, so « ? » never wraps alone. */
export const CONTENT = typeset(RAW);

export const ITEMS: readonly ContentItem[] = allItems(CONTENT);
const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

/** Which content file (phase, unit or salon id) each item comes from. */
export const ITEM_SOURCE = new Map<string, string>([
  ...lessonFiles(CONTENT).flatMap((f) => f.items.map((i) => [i.id, f.id] as [string, string])),
  ...CONTENT.salons.flatMap((s) => s.items.map((i) => [i.id, s.id] as [string, string])),
]);

/** Lessons in the recommended path: Phase 0 → Phase 1 → available units in order. */
export const PATH: readonly Lesson[] = allLessons(CONTENT);
const LESSON_BY_ID = new Map(PATH.map((l) => [l.id, l]));

const LESSON_FILE = new Map(lessonFiles(CONTENT).flatMap((f) => f.lessons.map((l) => [l.id, f] as const)));

/** Display title for a lesson: unit steps get their city ("Paris · Hear it"). */
export function lessonTitle(id: string): string {
  const lesson = LESSON_BY_ID.get(id);
  const file = LESSON_FILE.get(id);
  if (!lesson) return id;
  return UNIT_BY_ID.has(file?.id ?? '') ? `${(file as UnitFile).city} · ${lesson.title}` : lesson.title;
}

/** Rough minutes for a lesson: half a minute per new item, a minute or two per activity. */
export function lessonMinutes(id: string): number {
  const lesson = LESSON_BY_ID.get(id);
  if (!lesson) return 5;
  let m = 0;
  for (const s of lesson.steps) {
    if (s.type === 'item') m += 0.5;
    else if (s.type === 'items') m += 0.5 * s.itemIds.length;
    else if (s.type === 'practice') m += Math.min(3, 0.3 * s.itemIds.length);
    else if (s.type === 'cafe') m += 4;
    else if (s.type === 'listen') m += 1.5;
    else m += 0.75;
  }
  return Math.max(3, Math.min(10, Math.round(m)));
}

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
