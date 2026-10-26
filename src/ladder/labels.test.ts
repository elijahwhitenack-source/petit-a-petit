import { describe, expect, it } from 'vitest';
import { UI_LABELS, resolveLabel } from './labels';

const none = new Set<string>();

describe('resolveLabel', () => {
  it('english mode always shows English', () => {
    expect(resolveLabel('tab.today', 'english', new Set(['tab.today']))).toEqual({
      text: 'Today',
      lang: 'en',
      en: 'Today',
    });
    expect(resolveLabel('tab.cafe', 'english', none).lang).toBe('en');
  });

  it('french mode always shows French', () => {
    expect(resolveLabel('tab.notebook', 'french', none)).toMatchObject({ text: 'Mon Carnet', lang: 'fr' });
  });

  it('ladder mode shows English until the label is unlocked', () => {
    expect(resolveLabel('tab.today', 'ladder', none).text).toBe('Today');
    expect(resolveLabel('tab.today', 'ladder', new Set(['tab.today']))).toMatchObject({
      text: "Aujourd'hui",
      lang: 'fr',
      en: 'Today',
    });
  });

  it('ladder mode treats words with no item (Café) as already known', () => {
    expect(resolveLabel('tab.cafe', 'ladder', none)).toMatchObject({ text: 'Café', lang: 'fr' });
  });

  it('covers every key in the spec label map', () => {
    expect(UI_LABELS).toHaveLength(15);
  });

  it('rejects unknown keys', () => {
    expect(() => resolveLabel('nope', 'ladder', none)).toThrow();
  });
});
