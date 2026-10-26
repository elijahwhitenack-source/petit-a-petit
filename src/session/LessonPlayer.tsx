import { useEffect, useMemo, useRef, useState } from 'react';
import { audioIdFor, getCard, getItem, getLesson, getScript, lessonTitle } from '../content';
import type { ContentItem, LessonStep } from '../content/types';
import { usePersonal } from '../content/usePersonal';
import { db } from '../db/db';
import type { CardType, SrsCard } from '../db/types';
import { useAutoplay } from '../audio/useSpeech';
import { cardId, introduceItems } from '../srs/cards';
import { shuffle } from '../lib/random';
import { AudioButton } from '../components/AudioButton';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { CultureCardView } from '../components/Culture';
import { Dialogue } from '../components/Dialogue';
import { SpeakPractice } from '../components/SpeakPractice';
import { UILabel } from '../components/UILabel';
import { CafeChat } from '../cafe/CafeChat';
import { ReviewRun } from './ReviewRun';
import styles from './Steps.module.css';

export interface LessonResult {
  newItemIds: string[];
  cards: number;
  conversations: number;
}

type Screen = Exclude<LessonStep, { type: 'items' }>;

/** One screen per item, so a beginner meets one new thing at a time. */
function screensFor(steps: LessonStep[]): Screen[] {
  return steps.flatMap((s): Screen[] => {
    if (s.type === 'items') return s.itemIds.map((itemId) => ({ type: 'item' as const, itemId }));
    return [s];
  });
}

/** Plays a lesson's steps in order and marks it done at the end (spec §8.1, §13). */
export function LessonPlayer({ lessonId, onDone }: { lessonId: string; onDone: (r: LessonResult) => void }) {
  const lesson = getLesson(lessonId)!;
  const screens = useMemo(() => screensFor(lesson.steps), [lesson]);
  const [i, setI] = useState(0);
  const [result, setResult] = useState<LessonResult>({ newItemIds: [], cards: 0, conversations: 0 });

  useEffect(() => {
    void db.lessonProgress.get(lessonId).then((p) => {
      if (p?.status !== 'done') void db.lessonProgress.put({ lessonId, status: 'in-progress' });
    });
  }, [lessonId]);

  const next = async (add: Partial<LessonResult> = {}) => {
    const r = {
      newItemIds: [...result.newItemIds, ...(add.newItemIds ?? [])],
      cards: result.cards + (add.cards ?? 0),
      conversations: result.conversations + (add.conversations ?? 0),
    };
    setResult(r);
    if (i + 1 < screens.length) return setI(i + 1);
    await db.lessonProgress.put({ lessonId, status: 'done', completedAt: Date.now() });
    onDone(r);
  };

  const s = screens[i];
  return (
    <div className={styles.lesson}>
      <p className={styles.counter}>
        {lessonTitle(lessonId)} · {i + 1} of {screens.length}
      </p>
      <div key={i} className={styles.screen}>
        {s.type === 'intro' && <IntroScreen en={s.en} onNext={() => void next()} />}
        {s.type === 'item' && <ItemScreen item={getItem(s.itemId)} onNext={(isNew) => void next(isNew ? { newItemIds: [s.itemId] } : {})} />}
        {s.type === 'listen' && (
          <ListenScreen title={s.title} messy={s.messy} lines={s.lines} onNext={() => void next()} />
        )}
        {s.type === 'practice' && <PracticeScreen itemIds={s.itemIds} onNext={(n) => void next({ cards: n })} />}
        {s.type === 'speak' && <SpeakScreen item={getItem(s.itemId)} onNext={() => void next()} />}
        {s.type === 'pairs' && <PairsDrill item={getItem(s.itemId)} onNext={() => void next()} />}
        {s.type === 'culture' && (
          <>
            <CultureCardView card={getCard(s.cardId)!} eyebrow="Cultural twin" />
            <NextButton onClick={() => void next()} />
          </>
        )}
        {s.type === 'cafe' && (
          <CafeChat script={getScript(s.scriptId)!} onDone={() => void next({ conversations: 1 })} />
        )}
      </div>
    </div>
  );
}

function NextButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick}>
      <UILabel k="btn.next" />
    </Button>
  );
}

function IntroScreen({ en, onNext }: { en: string; onNext: () => void }) {
  return (
    <>
      <div className={styles.introCard}>
        <p className={styles.introText}>{en}</p>
      </div>
      <NextButton onClick={onNext} />
    </>
  );
}

/** Meet one item. Moving on introduces it (creates its review cards). */
function ItemScreen({ item, onNext }: { item: ContentItem; onNext: (isNew: boolean) => void }) {
  const p = usePersonal();
  const fr = p.fr(item);
  const sound = item.kind === 'sound';
  useAutoplay(sound ? null : fr, { audioId: audioIdFor(item), key: item.id });

  const go = async () => onNext((await introduceItems([item.id])) > 0);

  return (
    <>
      <div className={styles.itemCard}>
        <p className={styles.eyebrow}>{sound ? 'The sound' : item.kind === 'word' ? 'New word' : 'New phrase'}</p>
        <p className={sound ? styles.soundTitle : styles.itemFr} lang="fr">
          {fr}
        </p>
        {!sound && (
          <div className={styles.audioRow}>
            <AudioButton text={fr} audioId={audioIdFor(item)} />
            <AudioButton text={fr} audioId={audioIdFor(item)} pace="slow" />
          </div>
        )}
        <p className={sound ? styles.soundEn : styles.itemEn}>{p.text(item.en)}</p>
        {item.notes && <p className={styles.notes}>{item.notes}</p>}
        {item.pairs && (
          <ul className={styles.pairList}>
            {item.pairs.map((pair) => (
              <li key={pair.a.fr + pair.b.fr}>
                <PairWord fr={pair.a.fr} en={pair.a.en} />
                <span className={styles.vs}>vs</span>
                <PairWord fr={pair.b.fr} en={pair.b.en} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <NextButton onClick={() => void go()} />
    </>
  );
}

function PairWord({ fr, en }: { fr: string; en?: string }) {
  return (
    <span className={styles.pairWord}>
      <AudioButton text={fr} label={`Play ${fr}`} />
      <span>
        <b lang="fr">{fr}</b>
        {en && <span className={styles.pairEn}>{en}</span>}
      </span>
    </span>
  );
}

function ListenScreen({
  title,
  lines,
  messy,
  onNext,
}: {
  title?: string;
  lines: Extract<LessonStep, { type: 'listen' }>['lines'];
  messy?: boolean;
  onNext: () => void;
}) {
  return (
    <>
      {title && <h2 className={styles.screenTitle}>{title}</h2>}
      <Dialogue lines={lines} messy={messy} />
      <NextButton onClick={onNext} />
    </>
  );
}

/** One card per item — fill-in if it has one, else listening, else recognition. */
const PRACTICE_ORDER: CardType[] = ['cloze', 'listening', 'recognition', 'minimal-pair'];

function PracticeScreen({ itemIds, onNext }: { itemIds: string[]; onNext: (cards: number) => void }) {
  const [cards, setCards] = useState<SrsCard[] | null>(null);
  useEffect(() => {
    void (async () => {
      // Practice may include words from earlier lessons; make sure they exist.
      await introduceItems(itemIds);
      const picked: SrsCard[] = [];
      for (const id of itemIds) {
        for (const type of PRACTICE_ORDER) {
          const c = await db.cards.get(cardId(id, type));
          if (c) {
            picked.push(c);
            break;
          }
        }
      }
      setCards(shuffle(picked));
    })();
  }, [itemIds]);

  const skipped = useRef(false);
  useEffect(() => {
    if (cards && !cards.length && !skipped.current) {
      skipped.current = true;
      onNext(0);
    }
  }, [cards, onNext]);

  if (!cards?.length) return null;
  return (
    <>
      <h2 className={styles.screenTitle}>Practice</h2>
      <ReviewRun cards={cards} onDone={onNext} />
    </>
  );
}

function SpeakScreen({ item, onNext }: { item: ContentItem; onNext: () => void }) {
  const p = usePersonal();
  const fr = p.fr(item);
  return (
    <>
      <div className={styles.itemCard}>
        <p className={styles.eyebrow}>Say it after the model</p>
        <p className={styles.itemFr} lang="fr">
          {fr}
        </p>
        <p className={styles.itemEn}>{p.text(item.en)}</p>
      </div>
      <SpeakPractice fr={fr} audioId={audioIdFor(item)} />
      <NextButton onClick={onNext} />
    </>
  );
}

const PAIR_ROUNDS = 6;

/** Minimal-pair ear training: hear one word, pick which (spec §7.2, Phase 0). */
function PairsDrill({ item, onNext }: { item: ContentItem; onNext: () => void }) {
  const [rounds] = useState(() =>
    Array.from({ length: PAIR_ROUNDS }, (_, r) => {
      const pair = item.pairs![r % item.pairs!.length];
      return { pair, target: Math.random() < 0.5 ? pair.a : pair.b };
    }),
  );
  const [r, setR] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const round = rounds[r];

  useAutoplay(round?.target.fr ?? null, { key: `round-${r}` });

  if (!round) {
    return (
      <>
        <div className={styles.introCard}>
          <p className={styles.eyebrow}>Ear training</p>
          <p className={styles.introText}>
            {score} of {PAIR_ROUNDS}.{' '}
            {score >= PAIR_ROUNDS - 1
              ? 'Your ear is already tuning in.'
              : 'These are genuinely hard for English speakers — they’ll come back in your reviews.'}
          </p>
        </div>
        <NextButton onClick={onNext} />
      </>
    );
  }

  const choose = (fr: string) => {
    if (picked) return;
    setPicked(fr);
    if (fr === round.target.fr) setScore((s) => s + 1);
  };

  return (
    <>
      <div className={styles.itemCard}>
        <p className={styles.eyebrow}>
          Which word do you hear? · {r + 1} of {PAIR_ROUNDS}
        </p>
        <AudioButton text={round.target.fr} size="large" label="Play again" />
      </div>
      <div className={styles.pairChoices}>
        {[round.pair.a, round.pair.b].map((w) => (
          <button
            key={w.fr}
            type="button"
            className={`${styles.choice} ${picked && w.fr === round.target.fr ? styles.choiceRight : ''} ${picked === w.fr && w.fr !== round.target.fr ? styles.choiceWrong : ''}`}
            onClick={() => choose(w.fr)}
            disabled={!!picked}
          >
            <b lang="fr">{w.fr}</b>
            {w.en && <span className={styles.pairEn}>{w.en}</span>}
          </button>
        ))}
      </div>
      {picked && (
        <>
          <p className={styles.feedback} role="status">
            <Icon name={picked === round.target.fr ? 'check' : 'close'} size={20} />
            <span>
              {picked === round.target.fr ? 'Yes — ' : 'It was '}
              <b lang="fr">{round.target.fr}</b>
              {picked === round.target.fr ? '.' : `, not ${picked}.`}
            </span>
          </p>
          <Button
            onClick={() => {
              setPicked(null);
              setR(r + 1);
            }}
          >
            <UILabel k="btn.next" />
          </Button>
        </>
      )}
    </>
  );
}
