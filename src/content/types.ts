import type { ItemKind } from '../db/types';

// Shapes of the static JSON content (spec §14.2). Learner state lives in the database instead.

export interface Cloze {
  /** Sentence with exactly one "___" blank. */
  fr: string;
  answer: string;
  alt?: string[];
}

export interface MinimalPair {
  a: { fr: string; en?: string };
  b: { fr: string; en?: string };
}

export interface ContentItem {
  id: string; // "<kind>.<slug>", e.g. "chunk.je-voudrais"
  kind: ItemKind;
  /** Female-speaker form where forms differ (spec §14.1). May contain {name}-style tokens. */
  fr: string;
  frMale?: string;
  en: string;
  audioId?: string; // defaults to the item id
  notes?: string;
  /** Other accepted answers for typed production. */
  alt?: string[];
  cloze?: Cloze;
  /** Sound items only: pairs for minimal-pair cards. */
  pairs?: MinimalPair[];
  verified: boolean;
}

export interface DialogueLine {
  speaker: 'npc' | 'me';
  name?: string;
  fr: string;
  frMale?: string;
  en: string;
  /** Easier rephrasing, used by "Plus lentement" / "Je ne comprends pas". */
  simple?: string;
  simpleEn?: string;
  /** Fast spoken version (dropped ne, contractions). */
  messy?: string;
  audioId?: string;
  curveball?: boolean;
}

export type LessonStep =
  | { type: 'intro'; en: string }
  | { type: 'item'; itemId: string }
  | { type: 'items'; itemIds: string[] }
  | { type: 'listen'; title?: string; audioId?: string; lines: DialogueLine[]; messy?: boolean }
  | { type: 'practice'; itemIds: string[] }
  | { type: 'speak'; itemId: string }
  | { type: 'pairs'; itemId: string }
  | { type: 'cafe'; scriptId: string }
  | { type: 'culture'; cardId: string };

export type StepType = LessonStep['type'];

export interface Lesson {
  id: string; // "phase0.lesson1", "unit.paris-cafe.step2"
  title: string;
  phase: 0 | 1 | 2 | 3 | 4;
  steps: LessonStep[];
  verified: boolean;
}

export interface LessonFile {
  id: string;
  title: string;
  phase: 0 | 1 | 2 | 3 | 4;
  items: ContentItem[];
  lessons: Lesson[];
}

export interface CultureCard {
  id: string;
  title?: string;
  fr?: string;
  en: string;
  /** Myth cards only. */
  answer?: 'true' | 'myth';
  explanation?: string;
  source: string;
  needsSource: boolean;
  verified: boolean;
}

export type SalonId = 'salon.la-table' | 'salon.le-palais' | 'salon.l-atelier';

export interface UnitFile extends LessonFile {
  number: number;
  city: string;
  skill: string;
  salonId: SalonId | null;
  twin: CultureCard;
}

export interface ItineraryStop {
  id: string;
  number: number | '★';
  city: string;
  skill: string;
  twin: string;
  salonId: SalonId | null;
  description: string;
  /** True when the unit ships in this version; false = shown as "Later". */
  available: boolean;
}

export interface Salon {
  id: SalonId;
  name: string;
  en: string;
  blurb: string;
  teaches: string;
  items: ContentItem[];
  cards: CultureCard[];
}

export interface CafeReply {
  fr: string;
  frMale?: string;
  en: string;
  next: string;
}

export interface CafeNode {
  npc: Omit<DialogueLine, 'speaker'>;
  replies: CafeReply[];
}

export interface CafeScript {
  id: string;
  character: { name: string; role: string; place: string; monogram: string };
  unitId: string | null;
  /** Available before its unit is done (the Paris café, so the tab is never empty). */
  unlockedFromStart?: boolean;
  difficulty: 'gentle' | 'steady';
  start: string;
  nodes: Record<string, CafeNode>;
  curveballs: string[];
  /** Gentle end-of-chat tips; `when` = shown only if she passed that node. */
  corrections: { when?: string; tip: string; fr?: string }[];
  verified: boolean;
}

export interface Painting {
  id: string;
  title: string;
  artist: string;
  year: number;
  museum: string;
  image: string | null;
  url: string;
  license: string;
  promptEn: string;
  starterFr: string;
  starterEn: string;
  verified: boolean;
}

export interface CanDoStatement {
  id: string;
  level: 'A1' | 'A2';
  en: string;
  /** Lesson or unit whose completion makes it confirmable; null = taught after v1. */
  linkedTo: string | null;
}

export interface ListeningTestContent {
  id: string;
  title: string;
  speaker: string;
  /** Where the audio came from — TTS until a native recording replaces it (spec §10.5). */
  audioSource: string;
  lines: { fr: string; en: string }[];
  questions: { q: string; options: string[]; answer: number }[];
  verified: boolean;
}

export interface Onboarding {
  soundItemIds: string[];
  chunkItemIds: string[];
  roleplay: CafeScript;
}

/** Phase 4 "about me" speaking prompts (spec §13, §15); v1 uses them as speaking moments. */
export interface AboutMePrompt {
  topic: string;
  questionFr: string;
  questionEn: string;
  starterFr: string;
  starterEn: string;
  verified: boolean;
}

export interface UiVocabEntry {
  key: string;
  en: string;
  fr: string;
  itemId: string | null;
  taughtIn: string;
}

/** Everything, gathered in one place for loaders, validation and the review file. */
export interface ContentBundle {
  phase0: LessonFile;
  phase1: LessonFile;
  itinerary: ItineraryStop[];
  units: UnitFile[];
  salons: Salon[];
  cafe: CafeScript[];
  myths: CultureCard[];
  paintings: Painting[];
  canDo: CanDoStatement[];
  listeningTest: ListeningTestContent;
  onboarding: Onboarding;
  aboutMe: AboutMePrompt[];
  uiVocabulary: UiVocabEntry[];
}
