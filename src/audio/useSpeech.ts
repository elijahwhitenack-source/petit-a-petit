import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { AUTOPLAY_DELAY_MS, SPEECH_RATE_NORMAL } from '../config/app';
import { playFrench, playSequence, stopAudio, type Pace } from './player';
import { frenchVoices, loadVoices, ttsSupported } from './voices';

/** Playback bound to her Settings (speech rate, chosen voice). */
export function useSpeech() {
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const normalRate = settings?.speechRate ?? SPEECH_RATE_NORMAL;
  const voiceURI = settings?.voiceURI;

  const play = useCallback(
    (text: string, opts: { audioId?: string; pace?: Pace; auto?: boolean } = {}) =>
      playFrench(text, { ...opts, normalRate, voiceURI, delayMs: opts.auto ? AUTOPLAY_DELAY_MS : 0 }),
    [normalRate, voiceURI],
  );

  const playAll = useCallback(
    (lines: { text: string; audioId?: string; pace?: Pace }[], onLine?: (i: number) => void) =>
      playSequence(lines, { normalRate, voiceURI, delayMs: AUTOPLAY_DELAY_MS }, onLine),
    [normalRate, voiceURI],
  );

  useEffect(() => stopAudio, []);

  return { play, playAll, stop: stopAudio };
}

export type VoiceStatus = 'checking' | 'french' | 'none';

/** Whether the device has a French voice at all (spec §12.1's one-time note). */
export function useFrenchVoiceStatus(): VoiceStatus {
  const [status, setStatus] = useState<VoiceStatus>(() => (ttsSupported() ? 'checking' : 'none'));
  useEffect(() => {
    let alive = true;
    if (!ttsSupported()) return;
    void loadVoices().then((v) => alive && setStatus(frenchVoices(v).length ? 'french' : 'none'));
    return () => {
      alive = false;
    };
  }, []);
  return status;
}

/**
 * Plays a line once when `key` first appears (e.g. a new card), after a short breath. It won't
 * replay just because settings finished loading.
 */
export function useAutoplay(text: string | null, opts: { audioId?: string; key?: string } = {}) {
  const { play } = useSpeech();
  const latest = useRef(play);
  useEffect(() => {
    latest.current = play;
  });
  const key = opts.key ?? text;
  useEffect(() => {
    if (text) void latest.current(text, { audioId: opts.audioId, auto: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
