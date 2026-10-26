import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { DEFAULT_SESSION_MINUTES, EVENING_HOUR, SESSION_BUDGETS, type SessionMinutes } from '../config/app';
import { usePersonal } from '../content/usePersonal';
import { loadPlanState, paintingOfTheWeek, planFor } from '../session/plan';
import { useFrenchVoiceStatus } from '../audio/useSpeech';
import { Divider } from '../components/Divider';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Consistency } from '../components/Consistency';
import { Icon } from '../components/Icon';
import { PaintingOfTheWeek } from '../components/Culture';
import { UILabel } from '../components/UILabel';
import shared from './Screen.module.css';
import styles from './Today.module.css';

export function greetingFor(date: Date): { fr: string; en: string } {
  return date.getHours() < EVENING_HOUR
    ? { fr: 'Bonjour', en: 'Hello' }
    : { fr: 'Bonsoir', en: 'Good evening' };
}

export function Today() {
  const navigate = useNavigate();
  const [minutes, setMinutes] = useState<SessionMinutes>(DEFAULT_SESSION_MINUTES);
  const p = usePersonal();
  const state = useLiveQuery(() => loadPlanState(), []);
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const voice = useFrenchVoiceStatus();

  const now = new Date();
  const greeting = greetingFor(now);
  const dateLine = now
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    .toUpperCase();
  const plan = state ? planFor(state, minutes) : null;
  const showVoiceNote = voice === 'none' && settings && !settings.noVoiceNoticeDismissed;

  return (
    <main className={shared.page}>
      <header className={shared.header}>
        <p className={styles.date}>{dateLine}</p>
        <h1 lang="fr">
          {greeting.fr}
          {p.ctx.name && `, ${p.ctx.name}`}
        </h1>
        <p className={shared.subtitle}>{greeting.en}</p>
      </header>

      <Divider />

      {showVoiceNote && (
        <div className={styles.notice} role="note">
          <Icon name="speaker" />
          <div>
            <p className={styles.noticeTitle}>No French voice on this device</p>
            <p className={styles.noticeText}>
              Audio will sound English-accented. Adding a French voice in your phone’s language or
              accessibility settings fixes it.
            </p>
          </div>
          <button
            type="button"
            className={styles.dismiss}
            aria-label="Dismiss"
            onClick={() => void db.settings.update('main', { noVoiceNoticeDismissed: true })}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      )}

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

      <Card>
        <h2 className={styles.cardTitle}>Your session</h2>
        {plan && (
          <ol className={styles.steps}>
            {plan.steps.map((s, i) => (
              <li key={i} className={styles.step}>
                <span className={styles.badge}>{i + 1}</span>
                <span className={styles.stepText}>
                  <span className={styles.stepType}>{s.label}</span>
                  <span className={styles.stepTitle}>{s.title}</span>
                </span>
                <span className={styles.stepMin}>{s.minutes} min</span>
              </li>
            ))}
          </ol>
        )}
        {plan?.note && <p className={styles.note}>{plan.note}</p>}
      </Card>

      <Button onClick={() => navigate(`/session?m=${minutes}`)} disabled={!plan?.steps.length}>
        <UILabel k="btn.start" /> · {minutes} min
      </Button>

      <PaintingOfTheWeek painting={paintingOfTheWeek(now)} />

      <Consistency />
    </main>
  );
}
