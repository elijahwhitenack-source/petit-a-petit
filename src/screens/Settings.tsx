import { useNavigate } from 'react-router-dom';
import { APP_VERSION } from '../config/app';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { UILabel } from '../components/UILabel';
import shared from './Screen.module.css';

export function Settings() {
  const navigate = useNavigate();
  return (
    <main className={shared.page}>
      <header className={`${shared.header} ${shared.headerRow}`}>
        <h1>
          <UILabel k="nav.settings" />
        </h1>
        <button className={shared.iconButton} onClick={() => navigate(-1)} aria-label="Back">
          <Icon name="back" />
        </button>
      </header>
      <Card className={shared.soon}>
        <h2>About</h2>
        <p>Petit à Petit · version {APP_VERSION}</p>
        <p style={{ marginTop: 8 }}>
          Fonts: Cormorant Garamond and Source Sans 3 (SIL Open Font License).
        </p>
        <p style={{ marginTop: 8 }}>More settings, including backup, arrive in a later update.</p>
      </Card>
    </main>
  );
}
