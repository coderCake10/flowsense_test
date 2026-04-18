// admin-dashboard/src/App.jsx
// Root layout — sidebar + topbar + animated page router.

import { AnimatePresence, motion } from 'framer-motion';
import { useAdminStore }  from './store/useAdminStore';
import { useKioskBridge } from './hooks';
import { PAGES }          from './constants';
import {
  Sidebar, TopBar,
  Dashboard, MapAnnotation, Analytics, Settings,
} from './components';

const PAGE_MAP = {
  [PAGES.DASHBOARD]:  Dashboard,
  [PAGES.MAP]:        MapAnnotation,
  [PAGES.ANALYTICS]:  Analytics,
  [PAGES.SETTINGS]:   Settings,
};

export default function App() {
  const activePage = useAdminStore((s) => s.activePage);

  // Activate kiosk ↔ admin BroadcastChannel bridge
  useKioskBridge();

  const PageComponent = PAGE_MAP[activePage] ?? Dashboard;

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden' }}>
      <Sidebar />

      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        <TopBar />

        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity:0, y:6 }}
            animate={{ opacity:1, y:0 }}
            exit={{ opacity:0, y:-4 }}
            transition={{ duration:0.18 }}
            style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}
          >
            <PageComponent />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
