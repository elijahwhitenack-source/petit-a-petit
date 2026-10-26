// Typed-answer checking (spec §7.4).

export type Verdict = 'correct' | 'accent' | 'wrong';

export interface DiffPart {
  type: 'same' | 'missing' | 'extra';
  text: string;
}

export interface AnswerResult {
  verdict: Verdict;
  /** The accepted form she was closest to (shown in feedback). */
  expected: string;
  /** Character diff of her answer against `expected`, for wrong answers. */
  diff: DiffPart[];
}

/**
 * Lowercase, trim, collapse whitespace, unify apostrophes, and drop punctuation that
 * doesn't change the words (commas, final . ! ?, ellipses, « »). Apostrophes and hyphens stay.
 */
export function normalize(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/…|\.\.\./g, ' ')
    .replace(/[«»"“”.,;:!?¡¿()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
}

export function checkAnswer(input: string, answer: string, alt: string[] = []): AnswerResult {
  const given = normalize(input);
  const accepted = [answer, ...alt];
  for (const a of accepted) {
    if (normalize(a) === given) return { verdict: 'correct', expected: a, diff: [] };
  }
  for (const a of accepted) {
    if (stripAccents(normalize(a)) === stripAccents(given)) return { verdict: 'accent', expected: a, diff: [] };
  }
  // Wrong: diff against whichever accepted form is closest.
  let best = answer;
  let bestScore = -1;
  for (const a of accepted) {
    const score = lcsLength(given, normalize(a));
    if (score > bestScore) [best, bestScore] = [a, score];
  }
  return { verdict: 'wrong', expected: best, diff: diffChars(given, normalize(best)) };
}

/** Words whose accents she missed, for the gentle note ("Watch the accent: café"). */
export function accentedWords(expected: string, input: string): string[] {
  const given = new Set(normalize(input).split(' '));
  return normalize(expected)
    .split(' ')
    .filter((w) => w !== stripAccents(w) && !given.has(w));
}

function lcsTable(a: string, b: string): number[][] {
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  return t;
}

function lcsLength(a: string, b: string): number {
  return lcsTable(a, b)[0][0];
}

/** Character-level diff: `extra` = she typed it but it shouldn't be there, `missing` = she left it out. */
export function diffChars(given: string, expected: string): DiffPart[] {
  const t = lcsTable(given, expected);
  const parts: DiffPart[] = [];
  const add = (type: DiffPart['type'], ch: string) => {
    const last = parts.at(-1);
    if (last?.type === type) last.text += ch;
    else parts.push({ type, text: ch });
  };
  let i = 0;
  let j = 0;
  while (i < given.length && j < expected.length) {
    if (given[i] === expected[j]) {
      add('same', given[i]);
      i++;
      j++;
    } else if (t[i + 1][j] >= t[i][j + 1]) {
      add('extra', given[i++]);
    } else {
      add('missing', expected[j++]);
    }
  }
  while (i < given.length) add('extra', given[i++]);
  while (j < expected.length) add('missing', expected[j++]);
  return parts;
}
