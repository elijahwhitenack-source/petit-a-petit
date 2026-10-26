import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DEFAULT_SESSION_MINUTES, SESSION_BUDGETS, type SessionMinutes } from '../config/app';
import { getItem } from '../content';
import { usePersonal } from '../content/usePersonal';
import { db } from '../db/db';
import { localDateKey, nowMs } from '../lib/dates';
import type { SessionPlan } from '../session/builder';
import { loadPlanState, planFor } from '../session/plan';
import { StepView, type StepResult } from '../session/Steps';
import { stopAudio } from '../audio/player';
import { AudioButton } from '../components/AudioButton';
import { Button } from '../components/Button';
import { Consistency } from '../components/Consistency';
import { Icon } from '../components/Icon';
import { UILabel } from '../components/UILabel';
import styles from './Session.module.css';

interface Tally {
  cards: number;
  newItemIds: string[];
  conversations: number;
  newSounds: number;
  lessons: number;
}

const EMPTY: Tally = { cards: 0, newItemIds: [], conversations: 0, newSounds: 0, lessons: 0 };

/** Full-screen session player (spec §8.2). Every step saves as it completes. */
export function Session() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const m = Number(params.get('m'));
  const minutes = (SESSION_BUDGETS as readonly number[]).includes(m) ? (m as SessionMinutes) : DEFAULT_SESSION_MINUTES;

  const [plan, setPlan] = useState<SessionPlan | null>(null);
  const [i, setI] = useState(0);
  const [tally, setTally] = useState<Tally>(EMPTY);
  const startedAt = useRef(0);
  const saved = useRef(false);
  const stepsDone = useRef(0);

  useEffect(() => {
    startedAt.current = nowMs();
    void loadPlanState().then((s) => setPlan(planFor(s, minutes)));
  }, [minutes]);

  /** One row per session with at least one finished step — quitting early still counts. */
  const saveSession = async () => {
    if (saved.current || stepsDone.current === 0) return;
    saved.current = true;
    await db.sessions.add({
      date: localDateKey(new Date()),
      minutesPlanned: minutes,
      stepsCompleted: stepsDone.current,
      durationMs: nowMs() - startedAt.current,
    });
  };

  const stepDone = (r: StepResult) => {
    stepsDone.current += 1;
    setTally((t) => ({
      cards: t.cards + (r.cards ?? 0),
      newItemIds: [...t.newItemIds, ...(r.newItemIds ?? [])],
      conversations: t.conversations + (r.conversations ?? 0),
      newSounds: t.newSounds + (r.lessonPhase === 0 ? 1 : 0),
      lessons: t.lessons + (r.lessonPhase !== undefined ? 1 : 0),
    }));
    setI((n) => n + 1);
    window.scrollTo({ top: 0 });
  };

  const quit = async () => {
    stopAudio();
    await saveSession();
    navigate('/');
  };

  if (!plan) return <main className={styles.page} aria-busy="true" />;

  const step = plan.steps[i];
  const total = plan.steps.length;

  if (!step) return <SessionEnd tally={tally} onFinish={quit} onMount={saveSession} />;

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <button type="button" className={styles.close} onClick={() => void quit()} aria-label="End session">
          <Icon name="close" />
        </button>
        <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i}>
          <span style={{ width: `${(i / total) * 100}%` }} />
        </div>
        <p className={styles.stepLabel}>
          <span className={styles.stepType}>{step.label}</span> · {i + 1} of {total}
        </p>
      </header>
      <div key={i} className={styles.body}>
        <StepView step={step} onDone={stepDone} />
      </div>
    </main>
  );
}

function SessionEnd({ tally, onFinish, onMount }: { tally: Tally; onFinish: () => void; onMount: () => void }) {
  const p = usePersonal();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    onMount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const words = tally.newItemIds.filter((id) => getItem(id).kind !== 'sound').length;
  const parts = [
    tally.cards && `${tally.cards} ${tally.cards === 1 ? 'card' : 'cards'}`,
    tally.newSounds && `${tally.newSounds} new ${tally.newSounds === 1 ? 'sound' : 'sounds'}`,
    words && `${words} new ${words === 1 ? 'word' : 'words'}`,
    tally.conversations && `${tally.conversations} ${tally.conversations === 1 ? 'conversation' : 'conversations'}`,
  ].filter(Boolean);

  // One new thing to keep in the phrasebook: the last phrase she met today.
  const keepId = [...tally.newItemIds].reverse().find((id) => getItem(id).kind !== 'sound');
  const keep = keepId ? getItem(keepId) : null;
  const save = async () => {
    if (!keep) return;
    await db.phrasebook.put({ id: keep.id, fr: p.fr(keep), en: p.text(keep.en), savedAt: nowMs() });
    setSaved(true);
  };

  return (
    <main className={`${styles.page} ${styles.end}`}>
      <h1 lang="fr">Très bien !</h1>
      <p className={styles.endSub}>Very good — that’s today’s session.</p>
      <p className={styles.summary}>{parts.length ? parts.join(', ') + '.' : 'You showed up. That counts.'}</p>

      {keep && (
        <section className={styles.keep} aria-label="Save to your phrasebook">
          <p className={styles.eyebrow}>Keep one for your phrasebook</p>
          <div className={styles.keepRow}>
            <div>
              <p className={styles.keepFr} lang="fr">
                {p.fr(keep)}
              </p>
              <p className={styles.keepEn}>{p.text(keep.en)}</p>
            </div>
            <AudioButton text={p.fr(keep)} audioId={keep.audioId ?? keep.id} />
          </div>
          <Button variant="secondary" onClick={() => void save()} disabled={saved}>
            {saved ? 'Saved' : 'Save it'}
          </Button>
        </section>
      )}

      <Consistency />
      <Button onClick={onFinish}>
        <UILabel k="btn.done" />
      </Button>
    </main>
  );
}
