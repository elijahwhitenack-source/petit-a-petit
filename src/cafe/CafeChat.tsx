import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { CafeNode, CafeScript } from '../content/types';
import { usePersonal } from '../content/usePersonal';
import { useSpeech } from '../audio/useSpeech';
import { recognitionSupported, recognizeOnce } from '../audio/recognition';
import { normalize } from '../srs/answer';
import { db } from '../db/db';
import { nowMs } from '../lib/dates';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { AudioButton } from '../components/AudioButton';
import styles from './CafeChat.module.css';

// Scripted, branching conversation (spec §10.4). Corrections wait for the end; rescue phrases
// are always one tap away.

/**
 * `nodeId` is the script node an NPC bubble belongs to. A simpler rephrasing of a line keeps
 * its node's id (with `rephrased` set), so a rescue after it still knows which line to act on.
 */
type Bubble = {
  who: 'npc' | 'me';
  fr: string;
  en: string;
  forceEnglish?: boolean;
  nodeId?: string;
  rephrased?: boolean;
};

export interface CafeResult {
  rescuesUsed: number;
  phrasesUsed: number;
}

const RESCUES = [
  { key: 'pardon', fr: 'Pardon\u00a0?', en: 'Sorry?' },
  { key: 'slower', fr: 'Plus lentement', say: 'Plus lentement, s’il vous plaît.', en: 'More slowly' },
  { key: 'lost', fr: 'Je ne comprends pas', say: 'Je ne comprends pas.', en: 'I don’t understand' },
  { key: 'how', fr: 'Comment dit-on…\u00a0?', en: 'How do you say…?' },
] as const;

export function CafeChat({ script, onDone }: { script: CafeScript; onDone: (r: CafeResult) => void }) {
  const p = usePersonal();
  const { play } = useSpeech();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const [english, setEnglish] = useState<boolean | null>(null);
  const showEnglish = english ?? settings?.translationsDefault ?? true;

  const [nodeId, setNodeId] = useState(script.start);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [visited, setVisited] = useState<string[]>([script.start]);
  const [used, setUsed] = useState<{ fr: string; en: string }[]>([]);
  const [rescues, setRescues] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lookup, setLookup] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const node: CafeNode = script.nodes[nodeId];
  const lastNpc = [...bubbles].reverse().find((b) => b.who === 'npc');
  const finished = nodeId === 'end' && bubbles.some((b) => b.nodeId === 'end');

  const npcSays = useCallback(
    async (id: string) => {
      const n = script.nodes[id];
      const fr = p.fr(n.npc);
      setBubbles((b) => [...b, { who: 'npc', fr, en: p.text(n.npc.en), nodeId: id }]);
      await play(fr, { audioId: n.npc.audioId, auto: true });
    },
    [script, p, play],
  );

  // Opening line.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    void npcSays(script.start);
  }, [npcSays, script.start]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [bubbles, finished]);

  const reply = async (index: number) => {
    if (busy) return;
    const r = node.replies[index];
    setBusy(true);
    try {
      setHeard(null);
      const fr = p.fr(r);
      setBubbles((b) => [...b, { who: 'me', fr, en: p.text(r.en) }]);
      setUsed((u) => [...u, { fr, en: p.text(r.en) }]);
      setNodeId(r.next);
      setVisited((v) => [...v, r.next]);
      await new Promise((res) => setTimeout(res, 500));
      await npcSays(r.next);
    } finally {
      setBusy(false);
    }
  };

  const rescue = async (key: (typeof RESCUES)[number]['key']) => {
    if (busy || !lastNpc?.nodeId) return;
    const def = RESCUES.find((r) => r.key === key)!;
    setRescues((n) => n + 1);
    if (key === 'how') return setLookup(true);
    setBusy(true);
    try {
      const said = 'say' in def ? def.say : def.fr;
      setBubbles((b) => [...b, { who: 'me', fr: said, en: def.en }]);
      const lineId = lastNpc.nodeId;
      const npc = script.nodes[lineId].npc;
      // A recording exists only for the original line, not for a simpler rephrasing.
      const audioId = lastNpc.rephrased ? undefined : npc.audioId;
      await new Promise((res) => setTimeout(res, 400));
      if (key === 'pardon') {
        await play(lastNpc.fr, { audioId });
      } else if (key === 'slower') {
        if (npc.simple) {
          setBubbles((b) => [
            ...b,
            { who: 'npc', fr: p.text(npc.simple!), en: p.text(npc.simpleEn ?? npc.en), nodeId: lineId, rephrased: true },
          ]);
          await play(p.text(npc.simple), { pace: 'slow' });
        } else {
          await play(lastNpc.fr, { audioId, pace: 'slow' });
        }
      } else {
        // "Je ne comprends pas": show the English for that line, and rephrase more simply.
        setBubbles((b) => b.map((x) => (x === lastNpc ? { ...x, forceEnglish: true } : x)));
        const simple = npc.simple ?? lastNpc.fr;
        setBubbles((b) => [
          ...b,
          {
            who: 'npc',
            fr: p.text(simple),
            en: p.text(npc.simpleEn ?? npc.en),
            forceEnglish: true,
            nodeId: lineId,
            rephrased: true,
          },
        ]);
        await play(p.text(simple), { pace: 'slow' });
      }
    } finally {
      // Never leave the replies locked, whatever happened above.
      setBusy(false);
    }
  };

  // Say a reply out loud: where speech recognition exists, the closest reply is sent.
  const speakReply = async () => {
    setListening(true);
    setHeard(null);
    const text = await recognizeOnce('fr-FR');
    setListening(false);
    setHeard(text);
    if (!text) return;
    const said = normalize(text);
    let best = -1;
    let bestScore = 0;
    node.replies.forEach((r, i) => {
      const s = similarity(said, normalize(p.fr(r)));
      if (s > bestScore) [best, bestScore] = [i, s];
    });
    if (best >= 0 && bestScore >= 0.55) void reply(best);
  };

  return (
    <div className={styles.chat}>
      <header className={styles.header}>
        <span className={styles.avatar} aria-hidden="true">
          {script.character.monogram}
        </span>
        <div className={styles.who}>
          <h2 className={styles.name}>{script.character.name}</h2>
          <p className={styles.place}>{script.character.place}</p>
        </div>
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setEnglish(!showEnglish)}
          aria-pressed={showEnglish}
        >
          English {showEnglish ? 'on' : 'off'}
        </button>
      </header>

      <p className={styles.promise}>
        {script.character.name} will go slowly. Corrections come at the end, not mid-chat.
      </p>

      <ol className={styles.bubbles} aria-live="polite">
        {bubbles.map((b, i) => (
          <li key={i} className={`${styles.row} ${b.who === 'me' ? styles.me : styles.npc}`}>
            <button
              type="button"
              className={styles.bubble}
              onClick={() => b.who === 'npc' && void play(b.fr)}
              aria-label={b.who === 'npc' ? `Replay: ${b.fr}` : undefined}
              disabled={b.who === 'me'}
            >
              <span lang="fr" className={styles.fr}>
                {b.fr}
              </span>
              {(showEnglish || b.forceEnglish) && <span className={styles.en}>{b.en}</span>}
            </button>
          </li>
        ))}
      </ol>

      {finished ? (
        <Summary script={script} visited={visited} used={used} rescues={rescues} onDone={onDone} />
      ) : (
        <div className={styles.dock}>
          <p className={styles.eyebrow}>Rescue phrases · tap to say</p>
          <div className={styles.chips}>
            {RESCUES.map((r) => (
              <button key={r.key} type="button" className={styles.chip} onClick={() => void rescue(r.key)} disabled={busy}>
                <span lang="fr" className={styles.chipFr}>
                  {r.fr}
                </span>
                <span className={styles.chipEn}>{r.en}</span>
              </button>
            ))}
          </div>

          {lookup && <WordLookup onClose={() => setLookup(false)} />}

          <p className={styles.eyebrow}>Your reply</p>
          <div className={styles.replies}>
            {node.replies.map((r, i) => (
              <button key={i} type="button" className={styles.reply} onClick={() => void reply(i)} disabled={busy}>
                <span lang="fr" className={styles.replyFr}>
                  {p.fr(r)}
                </span>
                <span className={styles.replyEn}>{p.text(r.en)}</span>
              </button>
            ))}
          </div>
          {recognitionSupported() && (
            <div className={styles.micRow}>
              <button
                type="button"
                className={`${styles.mic} ${listening ? styles.listening : ''}`}
                onClick={() => void speakReply()}
                disabled={busy || listening}
                aria-label="Say your reply out loud"
              >
                <Icon name="mic" size={24} />
              </button>
              <p className={styles.micHint} role="status">
                {listening
                  ? 'Listening… say one of the replies.'
                  : heard === null
                    ? 'Or say a reply out loud.'
                    : heard
                      ? `Here’s what I heard: «\u00a0${heard}\u00a0»`
                      : 'I didn’t catch that — try again, or tap a reply.'}
              </p>
            </div>
          )}
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}

/** Rough word-overlap similarity, 0–1, for matching a spoken reply. */
function similarity(a: string, b: string): number {
  const wa = new Set(a.split(' '));
  const wb = b.split(' ');
  if (!wb.length) return 0;
  return wb.filter((w) => wa.has(w)).length / Math.max(wb.length, wa.size);
}

/** "Comment dit-on… ?": search the words she has met, by English. */
function WordLookup({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const items = useLiveQuery(() => db.items.toArray(), [], []);
  const p = usePersonal();
  const query = q.trim().toLowerCase();
  const matches = items
    .filter((i) => i.kind !== 'sound' && (!query || i.en.toLowerCase().includes(query)))
    .slice(0, 6);
  return (
    <div className={styles.lookup}>
      <div className={styles.lookupHead}>
        <label htmlFor="lookup" className={styles.eyebrow}>
          How do you say… (in English)
        </label>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} />
        </button>
      </div>
      <input
        id="lookup"
        className={styles.lookupInput}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="e.g. thank you"
        autoComplete="off"
      />
      {matches.length === 0 ? (
        <p className={styles.micHint}>
          {items.length ? 'Nothing yet for that — try another word.' : 'Words you learn will show up here.'}
        </p>
      ) : (
        <ul className={styles.lookupList}>
          {matches.map((m) => (
            <li key={m.id}>
              <span lang="fr" className={styles.replyFr}>
                {p.text(m.fr)}
              </span>
              <span className={styles.replyEn}>{p.text(m.en)}</span>
              <AudioButton text={p.text(m.fr)} audioId={m.audioId ?? m.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Summary({
  script,
  visited,
  used,
  rescues,
  onDone,
}: {
  script: CafeScript;
  visited: string[];
  used: { fr: string; en: string }[];
  rescues: number;
  onDone: (r: CafeResult) => void;
}) {
  const [saved, setSaved] = useState(false);
  const tips = script.corrections.filter((c) => !c.when || visited.includes(c.when)).slice(0, 2);
  const unique = used.filter((u, i) => used.findIndex((x) => x.fr === u.fr) === i);

  const save = async () => {
    const now = nowMs();
    await db.phrasebook.bulkPut(unique.map((u) => ({ id: `phrase:${u.fr}`, fr: u.fr, en: u.en, savedAt: now })));
    setSaved(true);
  };

  const finish = async () => {
    await db.cafeRuns.add({
      scriptId: script.id,
      completedAt: nowMs(),
      rescuesUsed: rescues,
      phrasesSaved: saved ? unique.map((u) => u.fr) : [],
    });
    onDone({ rescuesUsed: rescues, phrasesUsed: unique.length });
  };

  return (
    <section className={styles.summary} aria-labelledby="summary-title">
      <p className={styles.eyebrowNavy}>Conversation complete</p>
      <h2 id="summary-title" className={styles.summaryTitle}>
        Bien joué !
      </h2>
      <p className={styles.summaryText}>
        {rescues === 0
          ? 'No rescues needed — smooth.'
          : rescues === 1
            ? 'You recovered once — that’s the real skill.'
            : `You recovered ${rescues} times — that’s the real skill.`}
      </p>
      <p className={styles.eyebrowNavy}>Phrases you used</p>
      <ul className={styles.used}>
        {unique.map((u) => (
          <li key={u.fr}>
            <span lang="fr">{u.fr}</span>
            <span className={styles.usedEn}>{u.en}</span>
          </li>
        ))}
      </ul>
      {tips.length > 0 && (
        <>
          <p className={styles.eyebrowNavy}>{tips.length === 1 ? 'One tip' : 'Two tips'}</p>
          <ul className={styles.used}>
            {tips.map((t) => (
              <li key={t.tip}>
                <span>{t.tip}</span>
                {t.fr && (
                  <span lang="fr" className={styles.tipFr}>
                    {t.fr}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className={styles.summaryActions}>
        <Button variant="secondary" className={styles.onNavy} onClick={() => void save()} disabled={saved || !unique.length}>
          {saved ? 'Saved to your phrasebook' : 'Save these phrases'}
        </Button>
        <Button onClick={() => void finish()}>Continue</Button>
      </div>
    </section>
  );
}
