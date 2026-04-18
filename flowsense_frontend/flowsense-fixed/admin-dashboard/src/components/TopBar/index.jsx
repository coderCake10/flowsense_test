// admin-dashboard/src/components/TopBar/index.jsx
import { useEffect, useState } from 'react';
import { useAdminStore } from '../../store/useAdminStore';
import { useClock }      from '../../hooks';
import { PAGES }         from '../../constants';
import api               from '../../services/api';
import styles            from './TopBar.module.css';

const PAGE_LABELS = {
  [PAGES.DASHBOARD]: 'Dashboard', [PAGES.MAP]: 'Map Annotation',
  [PAGES.MEDIA]: 'Media Timeline', [PAGES.ANALYTICS]: 'Analytics', [PAGES.SETTINGS]: 'Settings',
};

export default function TopBar() {
  const activePage      = useAdminStore((s) => s.activePage);
  const notifCount      = useAdminStore((s) => s.notifCount);
  const clearNotifs     = useAdminStore((s) => s.clearNotifs);
  const kioskState      = useAdminStore((s) => s.kioskState);
  
  // Pull the global building name and setter from Zustand
  const buildingName    = useAdminStore((s) => s.buildingName);
  const setBuildingName = useAdminStore((s) => s.setBuildingName);
  
  const { time }        = useClock();
  const [systemAlerts, setSystemAlerts] = useState(0);

  useEffect(() => {
    const fetchHeaderData = async () => {
      try {
        // Fetch the building name and update the GLOBAL store
        const settingsRes = await api.get('settings/');
        const nameSetting = settingsRes.data.find(s => s.setting_key === 'building_name');
        if (nameSetting) {
          setBuildingName(nameSetting.setting_value);
        }

        // Fetch hardware status for system alerts
        const sniffersRes = await api.get('sniffers/');
        const activeIssues = sniffersRes.data.filter(s => s.status === 'OF' || s.status === 'WN').length;
        setSystemAlerts(activeIssues);
      } catch (error) {
        console.error("TopBar fetch error:", error);
      }
    };

    fetchHeaderData();
    const interval = setInterval(fetchHeaderData, 30000); 
    return () => clearInterval(interval);
  }, [setBuildingName]); // Added setBuildingName to dependency array

  const totalNotifs = notifCount + systemAlerts;

  return (
    <header className={styles.topbar}>
      <div className={styles.breadcrumb}>
        {/* Render the global building name */}
        <span className={styles.breadcrumbRoot}>{buildingName}</span>
        <span className={styles.breadcrumbSep}>/</span>
        <span className={styles.breadcrumbCurrent}>{PAGE_LABELS[activePage]}</span>
      </div>
      
      <div className={styles.right}>
        <time className={styles.time}>{time}</time>
        <div style={{display:'flex',alignItems:'center',gap:5}}>
          <div className={styles.liveDot}/>
          <span className={styles.liveLabel}>LIVE</span>
        </div>
        
        {kioskState && (
          <div className={styles.kioskPill}>
            <span className={styles.kioskPillDot}/>
            Kiosk Connected
          </div>
        )}
        
        <button className={styles.iconBtn} onClick={clearNotifs} aria-label="Notifications">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {totalNotifs > 0 && <span className={styles.notifBadge}>{totalNotifs}</span>}
        </button>
        
        <div className={styles.avatar}>AD</div>
      </div>
    </header>
  );
}