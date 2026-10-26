import raw from './personal.json';

export type Personal = typeof raw;

export const personal: Personal = raw;

/** True for an unfilled `[LIKE_THIS]` placeholder (or an empty string). */
export function isPlaceholder(value: string): boolean {
  return value.trim() === '' || /^\[.*\]$/.test(value.trim());
}

/** The value, or '' while it is still a placeholder, so screens never show brackets. */
export function filled(value: string): string {
  return isPlaceholder(value) ? '' : value;
}
