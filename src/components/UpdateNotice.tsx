import { useRegisterSW } from 'virtual:pwa-register/react';
import styles from './UpdateNotice.module.css';

/** "Update available — refresh" when a new version is deployed (spec §16.2). */
export function UpdateNotice() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <div className={styles.notice} role="status">
      <span>Update available</span>
      <button className={styles.refresh} onClick={() => void updateServiceWorker(true)}>
        Refresh
      </button>
      <button className={styles.later} onClick={() => setNeedRefresh(false)}>
        Later
      </button>
    </div>
  );
}
