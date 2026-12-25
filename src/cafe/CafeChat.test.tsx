import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { CONTENT, getScript } from '../content';
import { CafeChat } from './CafeChat';

beforeAll(() => {
  // jsdom has no layout, so scrollIntoView is missing.
  Element.prototype.scrollIntoView = () => {};
});

afterEach(cleanup);

const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
const buttons = (cls: string) =>
  Array.from(document.querySelectorAll('button')).filter((b) => b.className.includes(cls));
const chip = (fr: string) =>
  buttons('chip').find((b) => b.textContent?.replace(/\u00a0/g, ' ').includes(fr))!;

// Regression: a rescue after "Je ne comprends pas" (or "Plus lentement") used to throw, because
// the simpler rephrasing had no script node, and every reply button stayed disabled.
test.each(['Je ne comprends pas', 'Plus lentement'])(
  'replies stay usable after « %s » and another rescue',
  async (first) => {
    const script = getScript(CONTENT.cafe[0].id)!;
    render(<CafeChat script={script} onDone={() => {}} />);
    await wait(50);

    fireEvent.click(chip(first));
    await wait(600);
    fireEvent.click(chip('Pardon ?'));
    await wait(600);

    const replies = buttons('reply');
    expect(replies.length).toBeGreaterThan(0);
    expect(replies.every((b) => !b.disabled)).toBe(true);

    // The conversation still moves on.
    fireEvent.click(replies[0]);
    await wait(700);
    expect(document.body.textContent).toContain(
      script.nodes[script.nodes[script.start].replies[0].next].npc.en,
    );
  },
  10000,
);
