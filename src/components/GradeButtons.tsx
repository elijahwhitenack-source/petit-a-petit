import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Grade } from '../db/types';
import styles from './GradeButtons.module.css';

const FOUR: { g: Grade; label: string }[] = [
  { g: 1, label: 'Again' },
  { g: 2, label: 'Hard' },
  { g: 3, label: 'Good' },
  { g: 4, label: 'Easy' },
];
const TWO = [FOUR[0], FOUR[2]];

/** Again / Good by default; Again / Hard / Good / Easy when Settings asks for four (spec §7.3). */
export function GradeButtons({ onGrade }: { onGrade: (g: Grade) => void }) {
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const buttons = settings && !settings.twoButtonGrading ? FOUR : TWO;
  return (
    <div className={styles.row} role="group" aria-label="How did it go?">
      {buttons.map((b) => (
        <button key={b.g} className={`${styles.grade} ${b.g === 1 ? styles.again : ''}`} onClick={() => onGrade(b.g)}>
          {b.label}
        </button>
      ))}
    </div>
  );
}
