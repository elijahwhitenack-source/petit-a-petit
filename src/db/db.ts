import Dexie, { type EntityTable } from 'dexie';
import { DEFAULT_NEW_CARDS_PER_DAY, SPEECH_RATE_NORMAL } from '../config/app';
import type {
  CafeRun,
  CanDo,
  Item,
  LessonProgress,
  ListeningTest,
  PhrasebookEntry,
  ReviewLogRow,
  SessionRow,
  Settings,
  SrsCard,
  UiLabelState,
} from './types';

export const DB_NAME = 'petit-a-petit';

/** Schema history. Never edit a shipped version — add a new one with an upgrade (spec §6). */
export const SCHEMA_V1 = {
  items: 'id, kind, sourceId, unlockedAt',
  cards: 'id, itemId, type, fsrs.due',
  reviewLogs: '++id, cardId, reviewedAt',
  lessonProgress: 'lessonId, status',
  sessions: '++id, date',
  phrasebook: 'id, savedAt',
  canDo: 'id, status',
  listeningTests: '++id, month',
  cafeRuns: '++id, scriptId, completedAt',
  uiLabels: 'key',
  settings: 'id',
};

export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  uiMode: 'ladder',
  translationsDefault: true,
  speechRate: SPEECH_RATE_NORMAL,
  newCardsPerDay: DEFAULT_NEW_CARDS_PER_DAY,
  twoButtonGrading: true,
  onboardingDone: false,
};

export class PetitDB extends Dexie {
  items!: EntityTable<Item, 'id'>;
  cards!: EntityTable<SrsCard, 'id'>;
  reviewLogs!: EntityTable<ReviewLogRow, 'id'>;
  lessonProgress!: EntityTable<LessonProgress, 'lessonId'>;
  sessions!: EntityTable<SessionRow, 'id'>;
  phrasebook!: EntityTable<PhrasebookEntry, 'id'>;
  canDo!: EntityTable<CanDo, 'id'>;
  listeningTests!: EntityTable<ListeningTest, 'id'>;
  cafeRuns!: EntityTable<CafeRun, 'id'>;
  uiLabels!: EntityTable<UiLabelState, 'key'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores(SCHEMA_V1);
    this.on('populate', (tx) => {
      void tx.table('settings').add(DEFAULT_SETTINGS);
    });
  }
}

export const db = new PetitDB();

/** Settings row, recreated with defaults if it is ever missing. */
export async function getSettings(database: PetitDB = db): Promise<Settings> {
  const row = await database.settings.get('main');
  if (row) return { ...DEFAULT_SETTINGS, ...row };
  await database.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}
