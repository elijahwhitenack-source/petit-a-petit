/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministic pick for daily/weekly rotation. */
export function rotate<T>(items: readonly T[], counter: number): T | undefined {
  if (!items.length) return undefined;
  return items[((counter % items.length) + items.length) % items.length];
}
