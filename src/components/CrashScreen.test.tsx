import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CrashBoundary, CrashScreen } from './CrashScreen';

function Boom(): never {
  throw new Error('boom');
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test('a crash shows the way back instead of a blank screen', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <CrashBoundary>
      <Boom />
    </CrashBoundary>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Oups');
  expect(screen.getByRole('button', { name: 'Back to Today' })).toBeInTheDocument();
});

test('children render normally when nothing crashes', () => {
  render(
    <CrashBoundary>
      <p>Bonjour</p>
    </CrashBoundary>,
  );
  expect(screen.getByText('Bonjour')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('Back to Today restarts the app', () => {
  const onRestart = vi.fn();
  render(<CrashScreen onRestart={onRestart} />);
  fireEvent.click(screen.getByRole('button', { name: 'Back to Today' }));
  expect(onRestart).toHaveBeenCalledOnce();
});
