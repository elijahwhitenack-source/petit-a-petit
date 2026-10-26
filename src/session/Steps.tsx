import { useEffect, useRef, useState } from 'react';
import { CONTENT, audioIdFor, getItem, getLesson, getScript } from '../content';
import { usePersonal } from '../content/usePersonal';
import { db } from '../db/db';
import type { SrsCard } from '../db/types';
import { useAutoplay } from '../audio/useSpeech';
import { introduceItems } from '../srs/cards';
import { AudioButton } from '../components/AudioButton';
import { Button } from '../components/Button';
import { CultureCardView, MythCard, PaintingFigure } from '../components/Culture';
import { NavyCard } from '../components/Card';
import { Dialogue } from '../components/Dialogue';
import { SpeakPractice } from '../components/SpeakPractice';
import { UILabel } from '../components/UILabel';
import { CafeChat } from '../cafe/CafeChat';
import type { SessionStep } from './builder';
import { LessonPlayer } from './LessonPlayer';
import { ReviewRun } from './ReviewRun';
import styles from './Steps.module.css';

export interface StepResult {
  cards?: number;
  newItemIds?: string[];
  conversations?: number;
  lessonPhase?: number;
}

type Done = (r: StepResult) => void;

/** Renders one step of the session (spec §8). */
export function StepView({ step, onDone }: { step: SessionStep; onDone: Done }) {
  switch (step.kind) {
    case 'review':
      return <ReviewStep cardIds={step.cardIds} onDone={onDone} />;
    case 'lesson':
      return (
        <LessonPlayer
          lessonId={step.lessonId}
          onDone={(r) => onDone({ ...r, lessonPhase: getLesson(step.lessonId)?.phase })}
        />
      );
    case 'listen':
      return <ListenStep lessonId={step.lessonId} stepIndex={step.stepIndex} onDone={onDone} />;
    case 'speak':
      return <SpeakStep step={step} onDone={onDone} />;
    case 'cafe':
      return <CafeChat script={getScript(step.scriptId)!} onDone={() => onDone({ conversations: 1 })} />;
    case 'read':
      return <ReadStep mode={step.mode} id={step.id} onDone={onDone} />;
  }
}

function DoneButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick}>
      <UILabel k="btn.next" />
    </Button>
  );
}

function ReviewStep({ cardIds, onDone }: { cardIds: string[]; onDone: Done }) {
  const [cards, setCards] = useState<SrsCard[] | null>(null);
  const finished = useRef(false);
  useEffect(() => {
    void db.cards.bulkGet(cardIds).then((rows) => setCards(rows.filter((c): c is SrsCard => !!c)));
  }, [cardIds]);
  const done = (n: number) => {
    if (finished.current) return;
    finished.current = true;
    onDone({ cards: n });
  };
  useEffect(() => {
    if (cards && !cards.length) done(0);
  });
  if (!cards?.length) return null;
  return <ReviewRun cards={cards} onDone={done} />;
}

function ListenStep({ lessonId, stepIndex, onDone }: { lessonId: string; stepIndex: number; onDone: Done }) {
  const step = getLesson(lessonId)?.steps[stepIndex];
  if (step?.type !== 'listen') return <DoneButton onClick={() => onDone({})} />;
  return (
    <div className={styles.screen}>
      <h2 className={styles.screenTitle}>{step.title}</h2>
      <p className={styles.counter}>Listen first. Turn the English off if you’d like a challenge.</p>
      <Dialogue lines={step.lines} messy={step.messy} />
      <DoneButton onClick={() => onDone({})} />
    </div>
  );
}

function SpeakStep({ step, onDone }: { step: Extract<SessionStep, { kind: 'speak' }>; onDone: Done }) {
  const p = usePersonal();

  if (step.mode === 'painting') {
    const painting = CONTENT.paintings.find((x) => x.id === step.paintingId)!;
    return (
      <div className={styles.moment}>
        <NavyCard>
          <PaintingFigure painting={painting} />
        </NavyCard>
        <p className={styles.introText}>{painting.promptEn}</p>
        <p className={styles.starter}>
          Start with: <b lang="fr">{painting.starterFr}</b> — {painting.starterEn}
        </p>
        <SpeakPractice fr={painting.starterFr} />
        <DoneButton onClick={() => onDone({})} />
      </div>
    );
  }

  if (step.mode === 'about') {
    const prompt = CONTENT.aboutMe.find((a) => a.topic === step.topic)!;
    return <AboutMoment prompt={prompt} onDone={() => onDone({})} />;
  }

  const item = getItem(step.itemId);
  const fr = p.fr(item);
  return (
    <div className={styles.moment}>
      <div className={styles.itemCard}>
        <p className={styles.eyebrow}>Say it after the model</p>
        <p className={styles.itemFr} lang="fr">
          {fr}
        </p>
        <p className={styles.itemEn}>{p.text(item.en)}</p>
      </div>
      <SpeakPractice fr={fr} audioId={audioIdFor(item)} />
      <DoneButton onClick={() => onDone({})} />
    </div>
  );
}

function AboutMoment({ prompt, onDone }: { prompt: (typeof CONTENT.aboutMe)[number]; onDone: () => void }) {
  useAutoplay(prompt.questionFr);
  return (
    <div className={styles.moment}>
      <div className={styles.itemCard}>
        <p className={styles.eyebrow}>A question about you</p>
        <p className={styles.question} lang="fr">
          {prompt.questionFr}
        </p>
        <AudioButton text={prompt.questionFr} />
        <p className={styles.itemEn}>{prompt.questionEn}</p>
      </div>
      <p className={styles.starter}>
        Start with: <b lang="fr">{prompt.starterFr}</b> — {prompt.starterEn}. Then make it yours.
      </p>
      <SpeakPractice fr={prompt.starterFr} />
      <DoneButton onClick={onDone} />
    </div>
  );
}

function ReadStep({ mode, id, onDone }: { mode: 'myth' | 'salon'; id: string; onDone: Done }) {
  const p = usePersonal();
  const [answered, setAnswered] = useState(false);

  if (mode === 'myth') {
    const myth = CONTENT.myths.find((m) => m.id === id)!;
    return (
      <div className={styles.moment}>
        <MythCard card={myth} onAnswered={() => setAnswered(true)} />
        {answered && <DoneButton onClick={() => onDone({})} />}
      </div>
    );
  }

  const salon = CONTENT.salons.find((s) => s.id === id)!;
  const item = salon.items[0];
  const fr = p.fr(item);
  const learn = async () => {
    const added = await introduceItems([item.id]);
    onDone({ newItemIds: added ? [item.id] : [] });
  };
  return (
    <div className={styles.moment}>
      <div className={styles.itemCard}>
        <p className={styles.eyebrow}>
          {salon.name} · {salon.en}
        </p>
        <p className={styles.itemFr} lang="fr">
          {fr}
        </p>
        <AudioButton text={fr} audioId={audioIdFor(item)} />
        <p className={styles.itemEn}>{p.text(item.en)}</p>
        {item.notes && <p className={styles.notes}>{item.notes}</p>}
      </div>
      {salon.cards.map((c) => (
        <CultureCardView key={c.id} card={c} />
      ))}
      <DoneButton onClick={() => void learn()} />
    </div>
  );
}
