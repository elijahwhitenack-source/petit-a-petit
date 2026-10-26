// Optional speech-to-text check (spec §12.3). This is "here's what I heard", never a grade:
// recognizers are built to forgive accents.

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: unknown) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => RecognitionLike;

function ctor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function recognitionSupported(): boolean {
  return !!ctor();
}

/** Listens once in French. Resolves with the transcript ('' if nothing was heard). */
export function recognizeOnce(lang = 'fr-FR', timeoutMs = 8000): Promise<string> {
  const Ctor = ctor();
  if (!Ctor) return Promise.resolve('');
  return new Promise((resolve) => {
    const rec = new Ctor();
    let text = '';
    const timer = setTimeout(() => rec.abort(), timeoutMs);
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      text = Array.from(e.results)
        .map((r) => r[0]?.transcript ?? '')
        .join(' ')
        .trim();
    };
    rec.onerror = () => undefined;
    rec.onend = () => {
      clearTimeout(timer);
      resolve(text);
    };
    try {
      rec.start();
    } catch {
      clearTimeout(timer);
      resolve('');
    }
  });
}
