import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { UpdateNotice } from './components/UpdateNotice';
import { CrashBoundary } from './components/CrashScreen';
import { Today } from './screens/Today';
import { Journey } from './screens/Journey';
import { Cafe } from './screens/Cafe';
import { Notebook } from './screens/Notebook';
import { Settings } from './screens/Settings';
import { Session } from './screens/Session';
import styles from './App.module.css';

/** The four main tabs share the bottom tab bar; full-screen flows (session, chat) won't. */
function TabLayout() {
  return (
    <>
      <Outlet />
      <TabBar />
    </>
  );
}

export function App() {
  return (
    <HashRouter>
      <div className={styles.column}>
        <CrashBoundary>
          <Routes>
            <Route element={<TabLayout />}>
              <Route path="/" element={<Today />} />
              <Route path="/journey" element={<Journey />} />
              <Route path="/cafe" element={<Cafe />} />
              <Route path="/notebook" element={<Notebook />} />
            </Route>
            <Route path="/settings" element={<Settings />} />
            <Route path="/session" element={<Session />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CrashBoundary>
      </div>
      <UpdateNotice />
    </HashRouter>
  );
}
