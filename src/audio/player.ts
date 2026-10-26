import audioFiles from 'virtual:audio-manifest';
import { SPEECH_RATE_FAST, SPEECH_RATE_SLOW } from '../config/app';
import { chooseVoice, loadVoices, ttsSupported } from './voices';

// File-first playback with a text-to-speech fallback (spec §12.1).

export type Pace = 'normal' | 'slow' | 'fast';

const AVAILABLE = new Set(audioFiles);
let current: HTMLAudioElement | null = null;
let token = 0;

export function hasAudioFile(audioId: string | undefined): audioId is string {
  return !!audioId && AVAILABLE.has(audioId);
}

/** Text as it should be spoken: no blanks, ellipses or guillemets. */
export function speakable(text: string): string {
  return text
    .replace(/_{2,}/g, ' … ')
    .replace(/[«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopAudio(): void {
  token++;
  current?.pause();
  current = null;
  if (ttsSupported()) speechSynthesis.cancel();
}

export interface PlayOptions {
  audioId?: string;
  pace?: Pace;
  /** Normal speech rate from Settings (default 0.95). */
  normalRate: number;
  voiceURI?: string;
  delayMs?: number;
}

/** Plays one French line. Resolves when it finishes, or when something else starts playing. */
export async function playFrench(text: string, opts: PlayOptions): Promise<void> {
  stopAudio();
  const mine = ++token;
  if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
  await playLine(text, opts, mine);
}

/** Plays several lines in order; stops early if anything else starts playing. */
export async function playSequence(
  lines: { text: string; audioId?: string; pace?: Pace }[],
  opts: Omit<PlayOptions, 'audioId' | 'pace'>,
  onLine?: (index: number) => void,
): Promise<void> {
  stopAudio();
  const mine = ++token;
  for (let i = 0; i < lines.length; i++) {
    await new Promise((r) => setTimeout(r, i ? 350 : (opts.delayMs ?? 0)));
    if (mine !== token) return;
    onLine?.(i);
    await playLine(lines[i].text, { ...opts, audioId: lines[i].audioId, pace: lines[i].pace }, mine);
  }
}

async function playLine(text: string, opts: PlayOptions, mine: number): Promise<void> {
  if (mine !== token) return;
  const pace = opts.pace ?? 'normal';
  if (hasAudioFile(opts.audioId)) {
    const el = new Audio(`${import.meta.env.BASE_URL}audio/${opts.audioId}.mp3`);
    // Recordings are already natural speed; only slow them down.
    el.playbackRate = pace === 'slow' ? 0.75 : 1;
    el.preservesPitch = true;
    current = el;
    await new Promise<void>((resolve) => {
      el.onended = el.onerror = el.onpause = () => resolve();
      el.play().catch(() => resolve());
    });
    return;
  }

  if (!ttsSupported()) return;
  const voices = await loadVoices();
  if (mine !== token) return;
  const u = new SpeechSynthesisUtterance(speakable(text));
  const voice = chooseVoice(voices, opts.voiceURI);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'fr-FR';
  u.rate = pace === 'slow' ? SPEECH_RATE_SLOW : pace === 'fast' ? SPEECH_RATE_FAST : opts.normalRate;
  u.volume = 1;
  await new Promise<void>((resolve) => {
    // Some engines never fire `end` (or fire nothing without a voice); don't let a
    // conversation wait forever. Generous estimate: ~110 ms per character at rate 1.
    const guard = setTimeout(resolve, 2000 + (u.text.length * 110) / u.rate);
    u.onend = u.onerror = () => {
      clearTimeout(guard);
      resolve();
    };
    speechSynthesis.speak(u);
  });
}
