import { useState } from 'react';
import { Icon } from './Icon';
import { useSpeech } from '../audio/useSpeech';
import type { Pace } from '../audio/player';
import styles from './AudioButton.module.css';

interface Props {
  text: string;
  audioId?: string;
  pace?: Pace;
  label?: string;
  size?: 'small' | 'large';
  tone?: 'cream' | 'navy';
}

/** Speaker button that plays a French line (file first, else TTS). */
export function AudioButton({ text, audioId, pace = 'normal', label, size = 'small', tone = 'cream' }: Props) {
  const { play } = useSpeech();
  const [playing, setPlaying] = useState(false);
  const onClick = async () => {
    setPlaying(true);
    await play(text, { audioId, pace });
    setPlaying(false);
  };
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[size]} ${styles[tone]} ${playing ? styles.playing : ''}`}
      onClick={onClick}
      aria-label={label ?? (pace === 'slow' ? 'Play slowly' : 'Play')}
    >
      <Icon name="speaker" size={size === 'large' ? 30 : 20} />
      {pace === 'slow' && <span className={styles.slow}>slow</span>}
    </button>
  );
}
