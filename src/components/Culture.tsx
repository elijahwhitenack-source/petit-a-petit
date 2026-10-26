import { useState } from 'react';
import type { CultureCard, Painting } from '../content/types';
import { Eyebrow, NavyCard } from './Card';
import styles from './Culture.module.css';

/** A cultural-twin or salon card: navy, serif title, text. Source shown when there is one. */
export function CultureCardView({ card, eyebrow }: { card: CultureCard; eyebrow?: string }) {
  return (
    <NavyCard>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {card.title && <h3 className={styles.title}>{card.title}</h3>}
      {card.fr && (
        <p className={styles.quote} lang="fr">
          {card.fr}
        </p>
      )}
      <p className={styles.body}>{card.en}</p>
      {card.source && <p className={styles.source}>Source: {card.source}</p>}
    </NavyCard>
  );
}

/** Myth or true? — quote, translation, two buttons, then the explanation (spec §10.3). */
export function MythCard({ card, onAnswered }: { card: CultureCard; onAnswered?: () => void }) {
  const [guess, setGuess] = useState<'true' | 'myth' | null>(null);
  const pick = (g: 'true' | 'myth') => {
    setGuess(g);
    onAnswered?.();
  };
  return (
    <NavyCard>
      <Eyebrow>Myth or true?</Eyebrow>
      <p className={styles.quoteBig} lang="fr">
        {card.fr}
      </p>
      <p className={styles.body}>{card.en}</p>
      {guess === null ? (
        <div className={styles.buttons}>
          <button type="button" className={styles.choice} onClick={() => pick('true')}>
            True
          </button>
          <button type="button" className={styles.choice} onClick={() => pick('myth')}>
            Myth
          </button>
        </div>
      ) : (
        <div className={styles.reveal} role="status">
          <p className={styles.verdict}>
            {card.answer === 'myth' ? 'It’s a myth.' : 'It’s true.'}{' '}
            <span className={styles.youSaid}>
              {guess === card.answer ? 'You got it.' : 'Most people think the same.'}
            </span>
          </p>
          <p className={styles.body}>{card.explanation}</p>
          {card.source && <p className={styles.source}>Source: {card.source}</p>}
        </div>
      )}
    </NavyCard>
  );
}

/** Painting with an elegant placeholder until the image is downloaded (spec §14.9). */
export function PaintingFigure({ painting }: { painting: Painting }) {
  return (
    <figure className={styles.figure}>
      {painting.image ? (
        <img
          className={styles.image}
          src={`${import.meta.env.BASE_URL}${painting.image}`}
          alt={`${painting.title}, by ${painting.artist}`}
        />
      ) : (
        <div className={styles.placeholder} role="img" aria-label={`${painting.title} (image coming soon)`}>
          <span>
            {painting.artist}
            <br />
            <i>{painting.title}</i>
          </span>
        </div>
      )}
      <figcaption>
        <h3 className={styles.paintTitle}>{painting.title}</h3>
        <p className={styles.meta}>
          {painting.artist}, {painting.year} · {painting.museum}
        </p>
      </figcaption>
    </figure>
  );
}

export function PaintingOfTheWeek({ painting }: { painting: Painting }) {
  return (
    <NavyCard>
      <Eyebrow>L’Atelier · Painting of the week</Eyebrow>
      <PaintingFigure painting={painting} />
      <p className={styles.prompt}>
        {painting.promptEn} Try: <span lang="fr">«&nbsp;{painting.starterFr}&nbsp;»</span>
      </p>
    </NavyCard>
  );
}
