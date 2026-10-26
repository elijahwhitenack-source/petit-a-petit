import { useState } from 'react';
import type { Grade, SrsCard } from '../db/types';
import { recordReview } from '../srs/cards';
import { Again } from '../srs/fsrs';
import { ReviewCard } from './ReviewCard';
import styles from './Steps.module.css';

/**
 * Runs a list of cards in order. Each rating is saved immediately; a card rated Again comes
 * back once more at the end of the run.
 */
export function ReviewRun({ cards, onDone }: { cards: SrsCard[]; onDone: (reviewed: number) => void }) {
  const [queue, setQueue] = useState(cards);
  const [pos, setPos] = useState(0);
  const [requeued, setRequeued] = useState<Set<string>>(new Set());
  const [reviewed, setReviewed] = useState(0);
  const card = queue[pos];

  const grade = async (rating: Grade, elapsedMs: number) => {
    const fresh = await recordReview(card, rating, elapsedMs);
    const count = reviewed + 1;
    setReviewed(count);
    let nextQueue = queue;
    if (rating === Again && !requeued.has(card.id)) {
      nextQueue = [...queue, fresh];
      setQueue(nextQueue);
      setRequeued(new Set(requeued).add(card.id));
    }
    if (pos + 1 >= nextQueue.length) onDone(count);
    else setPos(pos + 1);
  };

  if (!card) return null;
  return (
    <div>
      <p className={styles.counter}>
        {Math.min(pos + 1, queue.length)} of {queue.length}
      </p>
      <ReviewCard key={`${card.id}#${pos}`} card={card} onDone={(r, ms) => void grade(r, ms)} />
    </div>
  );
}
