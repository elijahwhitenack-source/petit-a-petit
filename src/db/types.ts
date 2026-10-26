import type { Card, ReviewLog } from 'ts-fsrs';

// Learner state only (spec §6). Lesson content ships as static JSON.

export type ItemKind = 'sound' | 'chunk' | 'word' | 'sentence' | 'ui';

export interface Item {
  id: string; // e.g. "chunk.je-voudrais"
  kind: ItemKind;
  fr: string;
  en: string;
  audioId?: string;
  sourceId: string;
  unlockedAt?: number;
}

export type CardType = 'recognition' | 'listening' | 'cloze' | 'production' | 'minimal-pair';

export interface SrsCard {
  id: string; // `${itemId}::${cardType}`
  itemId: string;
  type: CardType;
  fsrs: Card;
  suspended: boolean;
  createdAt: number;
  /** Most recent rating, for the "mastered" rule (spec §7.6). */
  lastRating?: Grade;
}

export type Grade = 1 | 2 | 3 | 4;

export interface ReviewLogRow {
  id?: number;
  cardId: string;
  rating: Grade;
  reviewedAt: number;
  elapsedMs: number;
  log: ReviewLog;
}

export interface LessonProgress {
  lessonId: string;
  status: 'not-started' | 'in-progress' | 'done';
  completedAt?: number;
}

export interface SessionRow {
  id?: number;
  date: string; // YYYY-MM-DD, local
  minutesPlanned: 5 | 15 | 30;
  stepsCompleted: number;
  durationMs: number;
}

export interface PhrasebookEntry {
  id: string;
  fr: string;
  en: string;
  note?: string;
  savedAt: number;
}

export interface CanDo {
  id: string;
  status: 'not-yet' | 'practicing' | 'can-do';
  confirmedAt?: number;
}

export interface ListeningTest {
  id?: number;
  month: string; // YYYY-MM
  scorePct: number;
  selfRatingPct: number;
  takenAt: number;
}

export interface CafeRun {
  id?: number;
  scriptId: string;
  completedAt: number;
  rescuesUsed: number;
  phrasesSaved: string[];
}

export interface UiLabelState {
  key: string; // e.g. "tab.today"
  unlocked: boolean;
  unlockedAt?: number;
  seenToast: boolean;
}

export type UiMode = 'ladder' | 'english' | 'french';

export interface Settings {
  id: 'main';
  name?: string; // overrides personal.json recipientName once she edits it
  uiMode: UiMode;
  translationsDefault: boolean;
  speechRate: number;
  voiceURI?: string;
  newCardsPerDay: number;
  twoButtonGrading: boolean;
  lastBackupAt?: number;
  onboardingDone: boolean;
  storagePersisted?: boolean;
  /** One-time note when the device has no French voice (spec §12.1). */
  noVoiceNoticeDismissed?: boolean;
}
