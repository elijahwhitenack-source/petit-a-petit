// Tunable constants (spec §7, §8, §12).

export const APP_VERSION = '0.1.0';

// FSRS (spec §7.1)
export const REQUEST_RETENTION = 0.9;
export const MAXIMUM_INTERVAL_DAYS = 365;
export const ENABLE_FUZZ = true;

// Card unlocks (spec §7.2, §7.6)
export const PRODUCTION_UNLOCK_STABILITY_DAYS = 3;
export const MASTERED_STABILITY_DAYS = 21;

// Daily limits (spec §7.5)
export const DEFAULT_NEW_CARDS_PER_DAY = 10;
export const REVIEW_BACKLOG_PAUSE_NEW = 60;

// Session sizing (spec §8.1)
export const SECONDS_PER_REVIEW = 8;
export const SESSION_BUDGETS = [5, 15, 30] as const;
export type SessionMinutes = (typeof SESSION_BUDGETS)[number];
export const DEFAULT_SESSION_MINUTES: SessionMinutes = 15;

// Audio (spec §12.1)
export const SPEECH_RATE_NORMAL = 0.95;
export const SPEECH_RATE_SLOW = 0.7;
/** "Messy" real-speed versions play a little faster than normal. */
export const SPEECH_RATE_FAST = 1.1;
/** A short breath before audio that starts on its own, so it never sounds abrupt. */
export const AUTOPLAY_DELAY_MS = 300;
export const MAX_RECORDING_SECONDS = 10;

// Greeting switches from Bonjour to Bonsoir at this hour (spec §10.2)
export const EVENING_HOUR = 18;

// Backup reminder (spec §16.4)
export const BACKUP_REMINDER_DAYS = 30;
