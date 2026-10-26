import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_RECORDING_SECONDS } from '../config/app';

// Voice recording for speaking practice (spec §12.2). Nothing is stored: the recording lives
// in memory until the card moves on.

export type RecorderState = 'idle' | 'asking' | 'recording' | 'recorded' | 'denied' | 'unsupported';

export function recordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  );
}

export function useRecorder() {
  const [state, setState] = useState<RecorderState>(recordingSupported() ? 'idle' : 'unsupported');
  const [url, setUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORDING_SECONDS);
  const recorder = useRef<MediaRecorder | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };

  const stop = useCallback(() => {
    clearTimers();
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (!recordingSupported()) return setState('unsupported');
    setState('asking');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setState('denied');
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    recorder.current = rec;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/mp4' });
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
      setState('recorded');
    };
    rec.start();
    setState('recording');
    setSecondsLeft(MAX_RECORDING_SECONDS);
    for (let s = 1; s <= MAX_RECORDING_SECONDS; s++) {
      timers.current.push(window.setTimeout(() => setSecondsLeft(MAX_RECORDING_SECONDS - s), s * 1000));
    }
    timers.current.push(window.setTimeout(() => rec.state === 'recording' && rec.stop(), MAX_RECORDING_SECONDS * 1000));
  }, []);

  const reset = useCallback(() => {
    stop();
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setState(recordingSupported() ? 'idle' : 'unsupported');
  }, [stop]);

  useEffect(
    () => () => {
      clearTimers();
      if (recorder.current?.state === 'recording') recorder.current.stop();
    },
    [],
  );
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  return { state, url, secondsLeft, start, stop, reset };
}

/** Plays a recording URL; resolves when it ends. */
export function playRecording(url: string): Promise<void> {
  return new Promise((resolve) => {
    const el = new Audio(url);
    el.onended = el.onerror = () => resolve();
    el.play().catch(() => resolve());
  });
}
