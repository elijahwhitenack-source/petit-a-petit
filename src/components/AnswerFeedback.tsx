import { Icon } from './Icon';
import type { DiffPart, Verdict } from '../srs/answer';
import styles from './AnswerFeedback.module.css';

interface Props {
  verdict: Verdict;
  expected: string;
  diff?: DiffPart[];
  accentWords?: string[];
  /** Shown on wrong answers, once per card (spec §7.3). */
  onOverride?: () => void;
}

/** Right / wrong is always text + icon, never color alone (spec §7.4, §11.6). */
export function AnswerFeedback({ verdict, expected, diff, accentWords, onOverride }: Props) {
  if (verdict !== 'wrong') {
    return (
      <div className={`${styles.box} ${styles.right}`} role="status">
        <Icon name="check" />
        <div>
          <p className={styles.title}>Correct</p>
          {verdict === 'accent' && (
            <p className={styles.sub}>
              Watch the accent: <b lang="fr">{accentWords?.length ? accentWords.join(', ') : expected}</b>
            </p>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className={`${styles.box} ${styles.wrong}`} role="status">
      <Icon name="close" />
      <div>
        <p className={styles.title}>Not quite</p>
        <p className={styles.sub}>
          The answer: <b lang="fr">{expected}</b>
        </p>
        {diff && diff.some((d) => d.type !== 'same') && (
          <p className={styles.diff} lang="fr" aria-label="What was different">
            {diff.map((d, i) =>
              d.type === 'same' ? (
                <span key={i}>{d.text}</span>
              ) : d.type === 'missing' ? (
                <ins key={i} title="missing">
                  {d.text}
                </ins>
              ) : (
                <del key={i} title="extra">
                  {d.text}
                </del>
              ),
            )}
          </p>
        )}
        {onOverride && (
          <button type="button" className={styles.override} onClick={onOverride}>
            I was right
          </button>
        )}
      </div>
    </div>
  );
}
