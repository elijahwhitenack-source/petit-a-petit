import { afterEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { DEFAULT_SETTINGS, PetitDB, SCHEMA_V1, getSettings } from './db';

const opened: PetitDB[] = [];
function freshDb(): PetitDB {
  const d = new PetitDB(`test-${Math.random().toString(36).slice(2)}`);
  opened.push(d);
  return d;
}

afterEach(async () => {
  while (opened.length) await opened.pop()!.delete();
});

describe('database v1', () => {
  it('creates every table from the spec', async () => {
    const d = freshDb();
    await d.open();
    expect(d.tables.map((t) => t.name).sort()).toEqual(Object.keys(SCHEMA_V1).sort());
    expect(d.verno).toBe(1);
  });

  it('seeds default settings on first open', async () => {
    const d = freshDb();
    expect(await getSettings(d)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS).toMatchObject({
      uiMode: 'ladder',
      translationsDefault: true,
      twoButtonGrading: true,
      newCardsPerDay: 10,
      speechRate: 0.95,
    });
  });

  it('recreates settings if the row was removed', async () => {
    const d = freshDb();
    await d.settings.clear();
    expect((await getSettings(d)).uiMode).toBe('ladder');
    expect(await d.settings.count()).toBe(1);
  });

  it('keeps data written by a plain v1 database (forward-compatibility baseline)', async () => {
    const name = `test-raw-${Math.random().toString(36).slice(2)}`;
    const raw = new Dexie(name);
    raw.version(1).stores(SCHEMA_V1);
    await raw.table('phrasebook').add({ id: 'chunk.merci', fr: 'Merci', en: 'Thank you', savedAt: 1 });
    raw.close();

    const d = new PetitDB(name);
    opened.push(d);
    expect(await d.phrasebook.get('chunk.merci')).toMatchObject({ fr: 'Merci' });
  });
});
