import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { UILabel } from './UILabel';
import type { UiLabelKey } from '../ladder/labels';
import styles from './TabBar.module.css';

const TABS: { to: string; icon: IconName; label: UiLabelKey }[] = [
  { to: '/', icon: 'sun', label: 'tab.today' },
  { to: '/journey', icon: 'map', label: 'tab.journey' },
  { to: '/cafe', icon: 'cup', label: 'tab.cafe' },
  { to: '/notebook', icon: 'book', label: 'tab.notebook' },
];

export function TabBar() {
  return (
    <nav className={styles.bar} aria-label="Main">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.to === '/'}
          className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}
        >
          <Icon name={t.icon} />
          <span className={styles.label}>
            <UILabel k={t.label} />
          </span>
        </NavLink>
      ))}
    </nav>
  );
}
