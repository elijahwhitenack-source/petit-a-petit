import vocab from '../content/ui-vocabulary.json';
import type { UiMode } from '../db/types';

export interface UiLabelDef {
  key: string;
  en: string;
  fr: string;
  /** Vocabulary item whose mastery flips this label; null = already known (e.g. "Café"). */
  itemId: string | null;
  taughtIn: string;
}

export const UI_LABELS: readonly UiLabelDef[] = vocab;
const BY_KEY = new Map(UI_LABELS.map((l) => [l.key, l]));

export type UiLabelKey = (typeof vocab)[number]['key'];

export interface ResolvedLabel {
  text: string;
  lang: 'en' | 'fr';
  /** English meaning, offered as a tooltip when the label shows French. */
  en: string;
}

/**
 * Which language a UI label shows (spec §9.1). Ladder mode flips a label to French only when
 * its linked item is mastered — never by date or session count.
 */
export function resolveLabel(key: string, mode: UiMode, unlocked: ReadonlySet<string>): ResolvedLabel {
  const def = BY_KEY.get(key);
  if (!def) throw new Error(`Unknown UI label: ${key}`);
  const french =
    mode === 'french' || (mode === 'ladder' && (def.itemId === null || unlocked.has(key)));
  return french ? { text: def.fr, lang: 'fr', en: def.en } : { text: def.en, lang: 'en', en: def.en };
}
