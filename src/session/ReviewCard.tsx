import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { getItem, ITEMS, audioIdFor } from '../content';
import type { ContentItem } from '../content/types';
import type { Grade, SrsCard } from '../db/types';
import { usePersonal } from '../content/usePersonal';
import { useAutoplay, useSpeech } from '../audio/useSpeech';
import { accentedWords, checkAnswer, type AnswerResult } from '../srs/answer';
import { Again, Good } from '../srs/fsrs';
import { AudioButton } from '../components/AudioButton';
import { AnswerFeedback } from '../components/AnswerFeedback';
import { Button } from '../components/Button';
import { GradeButtons } from '../components/GradeButtons';
import { SpeakPractice } from '../components/SpeakPractice';
import { shuffle } from '../lib/random';
import { nowMs } from '../lib/dates';
import styles from './ReviewCard.module.css';

interface Props {
  card: SrsCard;
  onDone: (rating: Grade, elapsedMs: number) => void;
}

/** One review card, by type (spec §7.2). Auto-checked types grade themselves (spec §7.3). */
export function ReviewCard({ card, onDone }: Props) {
  const item = getItem(card.itemId);
  const shown = useRef(0);
  useEffect(() => {
    shown.current = nowMs();
  }, []);
  const elapsed = () => nowMs() - shown.current;
  const finish = (g: Grade) => onDone(g, elapsed());

  switch (card.type) {
    case 'recognition':
      return <Recognition item={item} onGrade={finish} />;
    case 'listening':
      return <Listening item={item} onGrade={finish} />;
    case 'cloze':
      return <Cloze item={item} onGrade={finish} />;
    case 'production':
      return <Production item={item} onGrade={finish} />;
    case 'minimal-pair':
      return <MinimalPair item={item} onGrade={finish} />;
  }
}

type CardProps = { item: ContentItem; onGrade: (g: Grade) => void };

function Task({ children }: { children: string }) {
  return <p className={styles.task}>{children}</p>;
}

function Notes({ item }: { item: ContentItem }) {
  return item.notes ? <p className={styles.notes}>{item.notes}</p> : null;
}

function Recognition({ item, onGrade }: CardProps) {
  const p = usePersonal();
  const fr = p.fr(item);
  const [revealed, setRevealed] = useState(false);
  useAutoplay(fr, { audioId: audioIdFor(item) });
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Task>What does it mean?</Task>
        <p className={styles.french} lang="fr">
          {fr}
        </p>
        <AudioButton text={fr} audioId={audioIdFor(item)} />
        {revealed && (
          <div className={styles.answer}>
            <p className={styles.english}>{p.text(item.en)}</p>
            <Notes item={item} />
          </div>
        )}
      </div>
      {revealed ? (
        <GradeButtons onGrade={onGrade} />
      ) : (
        <Button onClick={() => setRevealed(true)}>Show the meaning</Button>
      )}
    </div>
  );
}

/** Two other meanings to choose from, preferring items of the same kind. */
function distractors(item: ContentItem): string[] {
  const pool = ITEMS.filter((i) => i.id !== item.id && i.kind !== 'sound' && i.en !== item.en);
  const same = shuffle(pool.filter((i) => i.kind === item.kind));
  const rest = shuffle(pool.filter((i) => i.kind !== item.kind));
  return [...same, ...rest].slice(0, 2).map((i) => i.en);
}

function Listening({ item, onGrade }: CardProps) {
  const p = usePersonal();
  const fr = p.fr(item);
  const options = useMemo(() => shuffle([item.en, ...distractors(item)]), [item]);
  const [picked, setPicked] = useState<string | null>(null);
  const [overridden, setOverridden] = useState(false);
  useAutoplay(fr, { audioId: audioIdFor(item) });
  const right = picked === item.en || overridden;
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Task>Listen. What does it mean?</Task>
        <AudioButton text={fr} audioId={audioIdFor(item)} size="large" label="Play again" />
        <AudioButton text={fr} audioId={audioIdFor(item)} pace="slow" />
        {picked && (
          <p className={styles.frenchSmall} lang="fr">
            {fr}
          </p>
        )}
      </div>
      <div className={styles.options} role="group" aria-label="Meanings">
        {options.map((o) => (
          <button
            key={o}
            className={`${styles.option} ${picked && o === item.en ? styles.correct : ''} ${picked === o && o !== item.en ? styles.chosenWrong : ''}`}
            onClick={() => !picked && setPicked(o)}
            disabled={!!picked}
            aria-pressed={picked === o}
          >
            {p.text(o)}
          </button>
        ))}
      </div>
      {picked && (
        <>
          <AnswerFeedback
            verdict={right ? 'correct' : 'wrong'}
            expected={p.text(item.en)}
            onOverride={!right ? () => setOverridden(true) : undefined}
          />
          <Button onClick={() => onGrade(right ? Good : Again)}>Continue</Button>
        </>
      )}
    </div>
  );
}

/** Typed-answer flow shared by cloze and typed production. */
function useTypedAnswer(answer: string, alt: string[] = []) {
  const [value, setValue] = useState('');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [overridden, setOverridden] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim() || result) return;
    setResult(checkAnswer(value, answer, alt));
  };
  const right = !!result && (result.verdict !== 'wrong' || overridden);
  return { value, setValue, result, submit, right, override: () => setOverridden(true) };
}

function TypedFeedback({
  t,
  given,
  onGrade,
  onRight,
}: {
  t: ReturnType<typeof useTypedAnswer>;
  given: string;
  onGrade: (g: Grade) => void;
  onRight?: () => void;
}) {
  const r = t.result!;
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current && r.verdict !== 'wrong') {
      fired.current = true;
      onRight?.();
    }
  });
  return (
    <>
      <AnswerFeedback
        verdict={t.right && r.verdict === 'wrong' ? 'correct' : r.verdict}
        expected={r.expected}
        diff={r.diff}
        accentWords={accentedWords(r.expected, given)}
        onOverride={r.verdict === 'wrong' && !t.right ? t.override : undefined}
      />
      <Button onClick={() => onGrade(t.right ? Good : Again)}>Continue</Button>
    </>
  );
}

function AnswerInput({ t, label }: { t: ReturnType<typeof useTypedAnswer>; label: string }) {
  return (
    <form className={styles.form} onSubmit={t.submit}>
      <label className="visually-hidden" htmlFor="answer">
        {label}
      </label>
      <input
        id="answer"
        className={styles.input}
        lang="fr"
        value={t.value}
        onChange={(e) => t.setValue(e.target.value)}
        readOnly={!!t.result}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="done"
        autoFocus
      />
      {!t.result && (
        <Button type="submit" disabled={!t.value.trim()}>
          Check
        </Button>
      )}
    </form>
  );
}

function Cloze({ item, onGrade }: CardProps) {
  const p = usePersonal();
  const { play } = useSpeech();
  const cloze = item.cloze!;
  const sentence = p.text(cloze.fr);
  const [before, after] = sentence.split('___');
  const t = useTypedAnswer(cloze.answer, cloze.alt);
  const full = sentence.replace('___', cloze.answer);
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Task>Fill in the missing word</Task>
        <p className={styles.french} lang="fr">
          {before}
          <span className={styles.blank}>{t.result ? cloze.answer : ' '.repeat(6)}</span>
          {after}
        </p>
        <p className={styles.hintEn}>{p.text(item.en)}</p>
      </div>
      <AnswerInput t={t} label="Missing word" />
      {t.result && <TypedFeedback t={t} given={t.value} onGrade={onGrade} onRight={() => void play(full, { auto: true })} />}
    </div>
  );
}

function Production({ item, onGrade }: CardProps) {
  const p = usePersonal();
  const fr = p.fr(item);
  const [mode, setMode] = useState<'type' | 'say'>('type');
  const [revealed, setRevealed] = useState(false);
  const t = useTypedAnswer(fr, item.alt?.map(p.text));
  const { play } = useSpeech();
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Task>Say it in French</Task>
        <p className={styles.englishBig}>{p.text(item.en)}</p>
        {(revealed || t.result) && (
          <p className={styles.frenchSmall} lang="fr">
            {fr}
          </p>
        )}
      </div>

      {mode === 'type' ? (
        <>
          <AnswerInput t={t} label="Your answer in French" />
          {t.result ? (
            <TypedFeedback t={t} given={t.value} onGrade={onGrade} onRight={() => void play(fr, { audioId: audioIdFor(item), auto: true })} />
          ) : (
            <Button variant="quiet" onClick={() => setMode('say')}>
              Say it out loud instead
            </Button>
          )}
        </>
      ) : revealed ? (
        <>
          <SpeakPractice fr={fr} audioId={audioIdFor(item)} />
          <p className={styles.task}>Did you get it?</p>
          <GradeButtons onGrade={onGrade} />
        </>
      ) : (
        <>
          <p className={styles.hintEn}>Say it out loud first, then check.</p>
          <Button onClick={() => setRevealed(true)}>Show the answer</Button>
          <Button variant="quiet" onClick={() => setMode('type')}>
            Type it instead
          </Button>
        </>
      )}
    </div>
  );
}

function MinimalPair({ item, onGrade }: CardProps) {
  const [{ pair, target }] = useState(() => {
    const pairs = item.pairs!;
    const pair = pairs[Math.floor(Math.random() * pairs.length)];
    return { pair, target: Math.random() < 0.5 ? pair.a : pair.b };
  });
  const [picked, setPicked] = useState<string | null>(null);
  const [overridden, setOverridden] = useState(false);
  useAutoplay(target.fr);
  const right = picked === target.fr || overridden;
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <Task>Which word do you hear?</Task>
        <AudioButton text={target.fr} size="large" label="Play again" />
        <AudioButton text={target.fr} pace="slow" />
      </div>
      <div className={styles.pairs} role="group" aria-label="Words">
        {[pair.a, pair.b].map((w) => (
          <button
            key={w.fr}
            className={`${styles.option} ${styles.pairOption} ${picked && w.fr === target.fr ? styles.correct : ''} ${picked === w.fr && w.fr !== target.fr ? styles.chosenWrong : ''}`}
            onClick={() => !picked && setPicked(w.fr)}
            disabled={!!picked}
            aria-pressed={picked === w.fr}
          >
            <span lang="fr" className={styles.pairWord}>
              {w.fr}
            </span>
            {w.en && <span className={styles.pairEn}>{w.en}</span>}
          </button>
        ))}
      </div>
      {picked && (
        <>
          <AnswerFeedback
            verdict={right ? 'correct' : 'wrong'}
            expected={target.fr}
            onOverride={!right ? () => setOverridden(true) : undefined}
          />
          <div className={styles.row}>
            <AudioButton text={pair.a.fr} label={`Play ${pair.a.fr}`} />
            <span className={styles.vs} lang="fr">
              {pair.a.fr} · {pair.b.fr}
            </span>
            <AudioButton text={pair.b.fr} label={`Play ${pair.b.fr}`} />
          </div>
          <Button onClick={() => onGrade(right ? Good : Again)}>Continue</Button>
        </>
      )}
    </div>
  );
}

