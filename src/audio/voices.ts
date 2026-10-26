// French voice selection for the browser's speech synthesis (spec §12.1).

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let voicesPromise: Promise<SpeechSynthesisVoice[]> | null = null;

/** Voices load asynchronously in most browsers; wait briefly for them. */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!ttsSupported()) return Promise.resolve([]);
  const now = speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  voicesPromise ??= new Promise((resolve) => {
    const done = () => {
      speechSynthesis.removeEventListener('voiceschanged', done);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener('voiceschanged', done);
    setTimeout(done, 1500);
  });
  return voicesPromise.then((v) => {
    if (!v.length) voicesPromise = null; // try again next time
    return v;
  });
}

export function frenchVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('fr'));
}

const QUALITY = /premium|enhanced|neural|natural|google/i;

function score(v: SpeechSynthesisVoice): number {
  const lang = v.lang.toLowerCase().replace('_', '-');
  return (lang === 'fr-fr' ? 100 : 0) + (QUALITY.test(v.name) ? 10 : 0) + (v.localService ? 1 : 0);
}

/** Her chosen voice; else the best fr-FR voice; else any French voice; else none. */
export function chooseVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI?: string,
): SpeechSynthesisVoice | undefined {
  const fr = frenchVoices(voices);
  const preferred = preferredURI && fr.find((v) => v.voiceURI === preferredURI);
  if (preferred) return preferred;
  return [...fr].sort((a, b) => score(b) - score(a))[0];
}

/**
 * iOS only lets speech start from inside a tap until the first utterance has played. Speaking
 * an empty utterance on the first tap unlocks it, so later lines can start on their own.
 */
export function primeSpeechOnFirstTap(): void {
  if (!ttsSupported()) return;
  const prime = () => {
    speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    void loadVoices();
  };
  window.addEventListener('pointerdown', prime, { once: true, capture: true });
}
