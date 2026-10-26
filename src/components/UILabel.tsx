import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { UiMode } from '../db/types';
import { resolveLabel, type UiLabelKey } from '../ladder/labels';

const EMPTY = new Set<string>();

/** Ladder state shared by every label: interface mode + which labels she has unlocked. */
export function useLadder(): { mode: UiMode; unlocked: ReadonlySet<string> } {
  const state = useLiveQuery(async () => {
    const [settings, labels] = await Promise.all([db.settings.get('main'), db.uiLabels.toArray()]);
    return {
      mode: settings?.uiMode ?? 'ladder',
      unlocked: new Set(labels.filter((l) => l.unlocked).map((l) => l.key)),
    };
  }, []);
  return state ?? { mode: 'ladder', unlocked: EMPTY };
}

/** A UI string from the language ladder (spec §9.3). French gets lang="fr" and its English as a title. */
export function UILabel({ k }: { k: UiLabelKey }) {
  const { mode, unlocked } = useLadder();
  const label = resolveLabel(k, mode, unlocked);
  if (label.lang === 'en') return <>{label.text}</>;
  return (
    <span lang="fr" title={label.en}>
      {label.text}
    </span>
  );
}
