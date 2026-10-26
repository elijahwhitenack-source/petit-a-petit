import { Card } from '../components/Card';
import shared from './Screen.module.css';

export function Journey() {
  return (
    <main className={shared.page}>
      <header className={shared.header}>
        <h1 lang="fr">Le Voyage</h1>
        <p className={shared.subtitle}>The journey — every practical stop has a cultural twin.</p>
      </header>
      <Card className={shared.soon}>
        <h2>Coming soon</h2>
        <p>A trip through France, one stop at a time:</p>
        <ul className={shared.soonList}>
          <li>Sounds and survival phrases first</li>
          <li>Paris and Lyon, with café and cheese-shop scenes</li>
          <li>Three salons: La Table, Le Palais, L&apos;Atelier</li>
        </ul>
      </Card>
    </main>
  );
}
