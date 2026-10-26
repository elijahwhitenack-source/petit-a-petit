import styles from './Divider.module.css';

/** Gilt ornament: thin line, small diamond, thin line. Decorative only. */
export function Divider() {
  return (
    <div className={styles.divider} aria-hidden="true">
      <span className={styles.line} />
      <svg width="12" height="24" viewBox="0 0 12 24" className={styles.diamond}>
        <path d="M6 2 10 12 6 22 2 12Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <span className={styles.line} />
    </div>
  );
}
