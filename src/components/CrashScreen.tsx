import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';
import shared from '../screens/Screen.module.css';
import styles from './CrashScreen.module.css';

interface Props {
  children: ReactNode;
}

interface State {
  crashed: boolean;
}

/**
 * Catches a crash anywhere below it and shows a calm way back, instead of a blank screen. From
 * the home screen there's no address bar or back button, so this is the only way out.
 */
export class CrashBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError(): State {
    return { crashed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Petit à Petit crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return <CrashScreen onRestart={restartAtToday} />;
  }
}

/** Back to Today with a fresh page, so nothing broken is left in memory. */
export function restartAtToday() {
  window.location.hash = '#/';
  window.location.reload();
}

export function CrashScreen({ onRestart }: { onRestart: () => void }) {
  return (
    <main className={`${shared.page} ${styles.page}`} role="alert">
      <header className={shared.header}>
        <h1 lang="fr">Oups !</h1>
        <p className={shared.subtitle}>Something went wrong on this screen.</p>
      </header>
      <Card>
        <p>
          Your progress up to this point is saved on this phone. Going back to Today picks up from
          there.
        </p>
      </Card>
      <Button onClick={onRestart}>Back to Today</Button>
    </main>
  );
}
