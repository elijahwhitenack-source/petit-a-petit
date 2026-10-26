import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { AudioButton } from './AudioButton';
import { useSpeech } from '../audio/useSpeech';
import { playRecording, useRecorder } from '../audio/recorder';
import { recognitionSupported, recognizeOnce } from '../audio/recognition';
import styles from './SpeakPractice.module.css';

interface Props {
  /** The model line she says. */
  fr: string;
  audioId?: string;
  /** Called once she has recorded (or recording is unavailable), so the caller can show next actions. */
  onAttempt?: () => void;
}

/**
 * Hear the model, record yourself, compare back-to-back (spec §12.2). Optional "Check what I
 * said" shows a transcript where the browser supports it — never a score (spec §12.3).
 */
export function SpeakPractice({ fr, audioId, onAttempt }: Props) {
  const rec = useRecorder();
  const { play } = useSpeech();
  const [heard, setHeard] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [explained, setExplained] = useState(false);

  const record = async () => {
    if (rec.state === 'recording') return rec.stop();
    setExplained(true);
    await rec.start();
  };

  const compare = async () => {
    if (!rec.url) return;
    await playRecording(rec.url);
    await play(fr, { audioId, auto: true });
  };

  const check = async () => {
    setListening(true);
    setHeard(null);
    setHeard(await recognizeOnce('fr-FR'));
    setListening(false);
  };

  const attempted = rec.state === 'recorded' || rec.state === 'denied' || rec.state === 'unsupported';
  useEffect(() => {
    if (attempted) onAttempt?.();
  }, [attempted, onAttempt]);

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <AudioButton text={fr} audioId={audioId} label="Hear it" />
        <AudioButton text={fr} audioId={audioId} pace="slow" label="Hear it slowly" />
        {rec.state !== 'denied' && rec.state !== 'unsupported' && (
          <button
            type="button"
            className={`${styles.mic} ${rec.state === 'recording' ? styles.recording : ''}`}
            onClick={record}
            aria-label={rec.state === 'recording' ? 'Stop recording' : 'Record yourself'}
            aria-pressed={rec.state === 'recording'}
          >
            <Icon name="mic" size={26} />
          </button>
        )}
      </div>

      {rec.state === 'idle' && !explained && (
        <p className={styles.hint}>Tap the microphone and say it out loud. Your recording stays on this phone.</p>
      )}
      {rec.state === 'recording' && (
        <p className={styles.hint} role="status">
          Recording… tap again to stop ({rec.secondsLeft}s)
        </p>
      )}
      {(rec.state === 'denied' || rec.state === 'unsupported') && (
        <p className={styles.hint}>
          {rec.state === 'denied' ? 'No microphone access — that’s fine.' : 'Recording isn’t available here.'} Say it
          out loud anyway, along with the audio.
        </p>
      )}

      {rec.state === 'recorded' && rec.url && (
        <div className={styles.row}>
          <button type="button" className={styles.pill} onClick={() => void playRecording(rec.url!)}>
            <Icon name="play" size={18} /> Me
          </button>
          <button type="button" className={styles.pill} onClick={compare}>
            <Icon name="play" size={18} /> Me, then the model
          </button>
        </div>
      )}

      {recognitionSupported() && rec.state !== 'recording' && (
        <div className={styles.check}>
          <button type="button" className={styles.link} onClick={check} disabled={listening}>
            {listening ? 'Listening… say it now' : 'Check what I said'}
          </button>
          {heard !== null && !listening && (
            <p className={styles.heard} role="status">
              {heard ? (
                <>
                  Here’s what I heard: <span lang="fr">«&nbsp;{heard}&nbsp;»</span>
                </>
              ) : (
                'I didn’t catch anything that time.'
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
