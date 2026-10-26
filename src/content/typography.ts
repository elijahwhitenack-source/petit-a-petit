// French typography: the space before ? ! : ; » and after « must never break, or the
// punctuation wraps onto a line by itself on a phone screen.

const NBSP = ' ';

export function frenchSpacing(s: string): string {
  return s.replace(/ ([?!:;»])/g, `${NBSP}$1`).replace(/« /g, `«${NBSP}`);
}

/** Deep copy of a JSON-like value with every string passed through frenchSpacing. */
export function typeset<T>(value: T): T {
  if (typeof value === 'string') return frenchSpacing(value) as T;
  if (Array.isArray(value)) return value.map(typeset) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typeset(v)])) as T;
  }
  return value;
}
