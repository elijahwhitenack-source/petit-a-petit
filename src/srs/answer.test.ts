import { describe, expect, it } from 'vitest';
import { accentedWords, checkAnswer, diffChars, normalize } from './answer';

describe('normalize', () => {
  it('trims, lowercases and collapses whitespace', () => {
    expect(normalize('  Bonjour   Madame ')).toBe('bonjour madame');
  });

  it('unifies apostrophes', () => {
    expect(normalize('L’addition')).toBe(normalize("L'addition"));
    expect(normalize('s‘il vous plaît')).toBe("s'il vous plaît");
  });

  it('ignores final punctuation and French spacing before it', () => {
    expect(normalize('Ah bon ?')).toBe('ah bon');
    expect(normalize('Merci beaucoup !')).toBe('merci beaucoup');
    expect(normalize('Je ne comprends pas.')).toBe('je ne comprends pas');
  });

  it('ignores commas, ellipses and guillemets', () => {
    expect(normalize('Non, merci.')).toBe('non merci');
    expect(normalize('Est-ce que vous avez… ?')).toBe('est-ce que vous avez');
    expect(normalize('« Bonjour »')).toBe('bonjour');
  });
});

describe('checkAnswer', () => {
  it('accepts an exact answer', () => {
    expect(checkAnswer('voudrais', 'voudrais').verdict).toBe('correct');
  });

  it('accepts answers that differ only in case, spacing and punctuation', () => {
    expect(checkAnswer('je voudrais un café s’il vous plaît', "Je voudrais un café, s'il vous plaît.").verdict).toBe(
      'correct',
    );
  });

  it('counts a missing accent as correct, with a note', () => {
    const r = checkAnswer('cafe', 'café');
    expect(r.verdict).toBe('accent');
    expect(accentedWords('café', 'cafe')).toEqual(['café']);
  });

  it('handles œ typed as oe', () => {
    expect(checkAnswer('des oeufs', 'des œufs').verdict).toBe('accent');
  });

  it('accepts listed alternatives', () => {
    expect(checkAnswer('un crème', 'un café crème', ['café crème', 'un crème']).verdict).toBe('correct');
  });

  it('marks wrong answers and diffs against the closest accepted form', () => {
    const r = checkAnswer('voudrai', 'voudrais');
    expect(r.verdict).toBe('wrong');
    expect(r.expected).toBe('voudrais');
    expect(r.diff).toEqual([
      { type: 'same', text: 'voudrai' },
      { type: 'missing', text: 's' },
    ]);
  });

  it('wrong accent on a different letter is still wrong when letters differ', () => {
    expect(checkAnswer('cafo', 'café').verdict).toBe('wrong');
  });
});

describe('diffChars', () => {
  it('marks extra and missing characters', () => {
    expect(diffChars('bonjoure', 'bonjour')).toEqual([
      { type: 'same', text: 'bonjour' },
      { type: 'extra', text: 'e' },
    ]);
    expect(diffChars('mrci', 'merci')).toEqual([
      { type: 'same', text: 'm' },
      { type: 'missing', text: 'e' },
      { type: 'same', text: 'rci' },
    ]);
  });
});
