import { Link } from 'react-router-dom';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import shared from './Screen.module.css';

export function Notebook() {
  return (
    <main className={shared.page}>
      <header className={`${shared.header} ${shared.headerRow}`}>
        <div>
          <h1 lang="fr">Mon Carnet</h1>
          <p className={shared.subtitle}>My notebook — what you can do, not points.</p>
        </div>
        <Link to="/settings" className={shared.iconButton} aria-label="Settings">
          <Icon name="gear" />
        </Link>
      </header>
      <Card className={shared.soon}>
        <h2>Coming soon</h2>
        <ul className={shared.soonList}>
          <li>&ldquo;I can…&rdquo; statements you check off yourself</li>
          <li>A monthly listening test to see real progress</li>
          <li>Your phrasebook</li>
        </ul>
      </Card>
    </main>
  );
}
