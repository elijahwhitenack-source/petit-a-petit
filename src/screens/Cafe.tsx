import { Card } from '../components/Card';
import shared from './Screen.module.css';

export function Cafe() {
  return (
    <main className={shared.page}>
      <header className={shared.header}>
        <h1 lang="fr">Le Café</h1>
        <p className={shared.subtitle}>Practice real conversations, slowly, with a friendly face.</p>
      </header>
      <Card className={shared.soon}>
        <h2>Coming soon</h2>
        <p>
          Short scenes at a Paris café and a Lyon cheese shop, with rescue phrases always one tap
          away.
        </p>
      </Card>
    </main>
  );
}
