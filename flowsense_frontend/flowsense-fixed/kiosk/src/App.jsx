// kiosk/src/App.jsx
// Root component — screen router and admin bridge activation.

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useKioskStore }  from './store/useKioskStore';
import { useAdminBridge } from './hooks';
import { SCREENS }        from './constants';
import {
  AttractScreen,
  TopBar,
  DestinationPanel,
  NavigationView,
  RouteBar,
  IdleCountdown,
} from './components';

// ── Admin alert toast ─────────────────────────────────────────────────────────
// Shown when admin pushes a message from the dashboard.
function AdminAlertToast() {
  const adminAlert      = useKioskStore((s) => s.adminAlert);
  const clearAdminAlert = useKioskStore((s) => s.clearAdminAlert);

  useEffect(() => {
    if (!adminAlert) return;
    const id = setTimeout(clearAdminAlert, 6000);
    return () => clearTimeout(id);
  }, [adminAlert, clearAdminAlert]);

  if (!adminAlert) return null;

  return (
    <motion.div
      initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:24 }}
      onClick={clearAdminAlert}
      style={{
        position:'fixed', bottom:100, left:'50%', transform:'translateX(-50%)',
        background:'rgba(45,51,107,0.95)', backdropFilter:'blur(12px)',
        border:'1px solid rgba(169,181,223,0.25)', borderRadius:'var(--fs-radius-pill)',
        padding:'12px 28px', color:'#fff', fontSize:14, fontWeight:600,
        zIndex:9999, whiteSpace:'nowrap', boxShadow:'0 8px 32px rgba(0,0,0,0.4)',
        cursor:'pointer',
      }}
    >
      {adminAlert}
    </motion.div>
  );
}

// ── Kiosk main layout (TopBar + DestinationPanel + NavigationView + RouteBar) ─
function KioskLayout() {
  return (
    <motion.div
      key="kiosk"
      initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      transition={{ duration:0.55 }}
      style={{ position:'fixed', inset:0, display:'flex', flexDirection:'column', background:'var(--fs-surface)' }}
    >
      <TopBar />
      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>
        <DestinationPanel />
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
          <NavigationView />
          <RouteBar />
        </div>
      </div>
    </motion.div>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  const screen     = useKioskStore((s) => s.screen);
  const adminAlert = useKioskStore((s) => s.adminAlert);
  const isKiosk    = screen === SCREENS.KIOSK || screen === SCREENS.NAVIGATING;

  // Activate real-time connection to admin dashboard
  useAdminBridge();

  return (
    <>
      <AnimatePresence mode="wait">
        {screen === SCREENS.ATTRACT && <AttractScreen key="attract" />}
        {isKiosk                    && <KioskLayout   key="kiosk"   />}
      </AnimatePresence>

      {/* Always mounted — shows/hides internally */}
      <IdleCountdown />

      {/* Bug 5 fix: conditionally render so AnimatePresence detects mount/unmount
           and plays the exit animation properly. Static key caused silent drop. */}
      <AnimatePresence>
        {adminAlert && <AdminAlertToast key={adminAlert} />}
      </AnimatePresence>
    </>
  );
}
