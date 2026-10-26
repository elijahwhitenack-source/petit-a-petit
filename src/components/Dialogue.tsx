import { useState } from 'react';
import type { DialogueLine } from '../content/types';
import { usePersonal } from '../content/usePersonal';
import { useSpeech } from '../audio/useSpeech';
import { Icon } from './Icon';
import styles from './Dialogue.module.css';

interface Props {
  lines: DialogueLine[];
  /** Real-speed version: plays the `messy` text a little faster. */
  messy?: boolean;
  translationsDefault?: boolean;
}

/** A listen-and-read dialogue: play all, tap any line to replay, English on or off. */
export function Dialogue({ lines, messy = false, translationsDefault = true }: Props) {
  const p = usePersonal();
  const { play, playAll } = useSpeech();
  const [english, setEnglish] = useState(translationsDefault);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const spoken = (l: DialogueLine) => (messy && l.messy ? l.messy : p.fr(l));
  const pace = messy ? ('fast' as const) : ('normal' as const);

  const all = async () => {
    setPlaying(true);
    await playAll(
      lines.map((l) => ({ text: spoken(l), audioId: l.audioId, pace })),
      setCurrent,
    );
    setCurrent(null);
    setPlaying(false);
  };

  const one = async (i: number) => {
    setPlaying(false);
    setCurrent(i);
    await play(spoken(lines[i]), { audioId: lines[i].audioId, pace });
    setCurrent((c) => (c === i ? null : c));
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <button type="button" className={styles.playAll} onClick={all} aria-pressed={playing}>
          <Icon name="play" size={18} /> {playing ? 'Playing…' : 'Play the conversation'}
        </button>
        <button type="button" className={styles.toggle} onClick={() => setEnglish((e) => !e)} aria-pressed={english}>
          English {english ? 'on' : 'off'}
        </button>
      </div>
      <ol className={styles.lines}>
        {lines.map((l, i) => (
          <li key={i} className={`${styles.line} ${l.speaker === 'me' ? styles.me : styles.npc}`}>
            <button
              type="button"
              className={`${styles.bubble} ${current === i ? styles.current : ''}`}
              onClick={() => void one(i)}
              aria-label={`Play: ${spoken(l)}`}
            >
              {l.speaker === 'npc' && l.name && <span className={styles.name}>{l.name}</span>}
              <span lang="fr" className={styles.fr}>
                {spoken(l)}
              </span>
              {english && <span className={styles.en}>{p.text(l.en)}</span>}
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.hint}>Tap any line to hear it again.</p>
    </div>
  );
}
