import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './bundle';
import { validateContent } from './validate';
import { buildReview } from './review';
import { ITEMS, PATH, getItem, lessonIdsFor } from './index';
import { personalContext, personalize, pickFr } from './personalize';
import type { ContentBundle } from './types';

const clone = (): ContentBundle => structuredClone(CONTENT);

describe('shipped content', () => {
  it('passes validation', () => {
    expect(validateContent(CONTENT)).toEqual([]);
  });

  it('covers the v1 scope', () => {
    expect(CONTENT.phase0.lessons).toHaveLength(9);
    expect(CONTENT.phase1.lessons.length).toBeGreaterThanOrEqual(5);
    expect(CONTENT.units.map((u) => u.id)).toEqual(['unit.paris-cafe', 'unit.lyon-market']);
    expect(CONTENT.units.every((u) => u.lessons.length === 5)).toBe(true);
    expect(CONTENT.salons.every((s) => s.items.length >= 1)).toBe(true);
    expect(CONTENT.cafe).toHaveLength(2);
    expect(CONTENT.canDo).toHaveLength(16);
    expect(CONTENT.itinerary).toHaveLength(9);
  });

  it('keeps every entry unverified until a human checks it', () => {
    expect(ITEMS.every((i) => i.verified === false)).toBe(true);
  });

  it('orders the path Phase 0 → Phase 1 → units', () => {
    expect(PATH[0].id).toBe('phase0.lesson1');
    expect(PATH.at(-1)!.id).toBe('unit.lyon-market.step5');
    const phases = PATH.map((l) => l.phase);
    expect([...phases].sort((a, b) => a - b)).toEqual(phases);
  });

  it('resolves unit ids to their steps for can-do links', () => {
    expect(lessonIdsFor('unit.paris-cafe')).toHaveLength(5);
    expect(lessonIdsFor('phase1.lesson2')).toEqual(['phase1.lesson2']);
    expect(lessonIdsFor('unit.giverny')).toEqual([]);
  });

  it('CONTENT_REVIEW.md is up to date (run `npm run build` to regenerate)', () => {
    const onDisk = readFileSync(resolve(process.cwd(), 'CONTENT_REVIEW.md'), 'utf8');
    expect(onDisk).toBe(buildReview(CONTENT));
  });

  it('lists every item in the review file', () => {
    const review = buildReview(CONTENT);
    for (const item of ITEMS) expect(review).toContain(`\`${item.id}\``);
  });
});

describe('validateContent catches broken content', () => {
  it('unknown item reference in a lesson', () => {
    const c = clone();
    c.phase1.lessons[0].steps.push({ type: 'speak', itemId: 'chunk.nope' });
    expect(validateContent(c).join()).toContain('unknown item "chunk.nope"');
  });

  it('duplicate item ids', () => {
    const c = clone();
    c.phase1.items.push({ ...c.phase1.items[0], fr: 'autre' });
    expect(validateContent(c).join()).toContain('duplicate item id');
  });

  it('cloze without exactly one blank', () => {
    const c = clone();
    c.phase1.items[0].cloze = { fr: 'Bonjour madame', answer: 'Bonjour' };
    expect(validateContent(c).join()).toContain('exactly one "___"');
  });

  it('café reply pointing at a missing node, and unreachable nodes', () => {
    const c = clone();
    c.cafe[0].nodes.n1.replies[0].next = 'nowhere';
    const errors = validateContent(c).join();
    expect(errors).toContain('unknown node "nowhere"');
    expect(errors).toContain('node "n2" can\'t be reached');
  });

  it('script with no curveball', () => {
    const c = clone();
    c.cafe[1].curveballs = [];
    expect(validateContent(c).join()).toContain('curveball');
  });

  it('listening test answer out of range', () => {
    const c = clone();
    c.listeningTest.questions[0].answer = 9;
    expect(validateContent(c).join()).toContain('answer out of range');
  });

  it('unknown personalization token', () => {
    const c = clone();
    c.phase1.items[0].fr = 'Bonjour {prenom} !';
    expect(validateContent(c).join()).toContain('unknown token {prenom}');
  });

  it('missing verified flag', () => {
    const c = clone();
    delete (c.phase0.items[1] as { verified?: boolean }).verified;
    expect(validateContent(c).join()).toContain('"verified"');
  });
});

describe('personalization', () => {
  const her = { ...personalContext(), name: 'Claire' };

  it('fills tokens', () => {
    expect(personalize(getItem('chunk.je-mappelle').fr, her)).toBe("Je m'appelle Claire.");
    expect(personalize(getItem('chunk.je-suis-nationalite').fr, her)).toBe('Je suis américaine.');
    expect(personalize(getItem('chunk.je-suis-nationalite').en, her)).toBe("I'm American.");
  });

  it('keeps a sentence readable before the name is filled in', () => {
    expect(personalize('Je m\'appelle {name}.', { ...her, name: '' })).toBe("Je m'appelle ….");
  });

  it('uses female forms by default and male forms when set', () => {
    const item = getItem('chunk.enchantee');
    expect(pickFr(item, her)).toBe('Enchantée\u00a0!');
    expect(pickFr(item, { ...her, gender: 'male' })).toBe('Enchanté\u00a0!');
    expect(pickFr(getItem('chunk.merci'), { ...her, gender: 'male' })).toBe('Merci\u00a0!');
  });

  it('keeps French punctuation attached to its word', () => {
    expect(getItem('chunk.pardon-question').fr).toBe('Pardon\u00a0?');
    expect(getItem('chunk.ah-bon').fr).toBe('Ah bon\u00a0?');
  });

  it('hides placeholder values from personal.json', () => {
    expect(personalContext().name).toBe('');
    expect(personalContext('Claire').name).toBe('Claire');
  });
});
