import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { filled, personal } from '../config/personal';
import { DEFAULT_SESSION_MINUTES, EVENING_HOUR, SESSION_BUDGETS, type SessionMinutes } from '../config/app';
import { Divider } from '../components/Divider';
import { Card } from '../components/Card';
import shared from './Screen.module.css';
import styles from './Today.module.css';

export function greetingFor(date: Date): { fr: string; en: string } {
  return date.getHours() < EVENING_HOUR
    ? { fr: 'Bonjour', en: 'Hello' }
    : { fr: 'Bonsoir', en: 'Good evening' };
}

export function Today() {
  const [minutes, setMinutes] = useState<SessionMinutes>(DEFAULT_SESSION_MINUTES);
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const now = new Date();
  const greeting = greetingFor(now);
  const name = settings?.name || filled(personal.recipientName);
  const dateLine = now
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    .toUpperCase();

  return (
    <main className={shared.page}>
      <header className={shared.header}>
        <p className={styles.date}>{dateLine}</p>
        <h1 lang="fr">
          {greeting.fr}
          {name && `, ${name}`}
        </h1>
        <p className={shared.subtitle}>{greeting.en}</p>
      </header>

      <Divider />

      <section aria-labelledby="time-q">
        <p id="time-q" className={styles.question}>
          How much time do you have?
        </p>
        <div className={styles.pills} role="group" aria-labelledby="time-q">
          {SESSION_BUDGETS.map((m) => (
            <button
              key={m}
              className={`${styles.pill} ${m === minutes ? styles.selected : ''}`}
              aria-pressed={m === minutes}
              onClick={() => setMinutes(m)}
            >
              {m} min
            </button>
          ))}
        </div>
      </section>

      <hr className={styles.rule} />

      <Card className={shared.soon}>
        <h2>Your session</h2>
        <p>
          The first lessons arrive in the next update. Your {minutes}-minute sessions will mix
          reviews, new sounds, listening, and speaking.
        </p>
      </Card>
    </main>
  );
}
