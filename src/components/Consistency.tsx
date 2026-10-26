import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { lastDays } from '../lib/dates';
import styles from './Consistency.module.css';

/** Seven dots for the last seven days. Never a streak, never a reset (spec §8.3). */
export function useConsistency(now = new Date()): { days: { date: string; done: boolean }[]; count: number } {
  const keys = lastDays(7, now);
  const sessions = useLiveQuery(() => db.sessions.where('date').anyOf(keys).toArray(), [keys.join()], []);
  const done = new Set(sessions.map((s) => s.date));
  const days = keys.map((date) => ({ date, done: done.has(date) }));
  return { days, count: days.filter((d) => d.done).length };
}

export function Consistency({ tone = 'cream' }: { tone?: 'cream' | 'navy' }) {
  const { days, count } = useConsistency();
  return (
    <div className={`${styles.row} ${tone === 'navy' ? styles.navy : ''}`}>
      <ol className={styles.dots} aria-label={`${count} of the last 7 days`}>
        {days.map((d) => (
          <li key={d.date} className={`${styles.dot} ${d.done ? styles.filled : ''}`} aria-hidden="true" />
        ))}
      </ol>
      <div>
        <p className={styles.count}>{count} of the last 7 days</p>
        <p className={styles.sub}>No streaks, no pressure.</p>
      </div>
    </div>
  );
}
