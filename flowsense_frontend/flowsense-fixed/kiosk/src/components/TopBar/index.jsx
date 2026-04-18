// kiosk/src/components/TopBar/index.jsx
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useKioskStore } from '../../store/useKioskStore';
import { useClock }      from '../../hooks';
import api               from '../../services/api'; // 👈 NEW IMPORT
import styles            from './TopBar.module.css';

export default function TopBar() {
  const resetToAttract = useKioskStore((s) => s.resetToAttract);
  const { time }       = useClock();
  const handleHome     = useCallback(() => resetToAttract(), [resetToAttract]);

  // 👇 NEW: State for dynamic header text
  const [buildingName, setBuildingName] = useState('Loading Building...');
  const [kioskName, setKioskName] = useState('Unregistered Kiosk');

  useEffect(() => {
    // 1. Fetch Building Name from system_settings
    // Note: Adjust the 'settings/' endpoint if your DRF router uses a different URL
    api.get('settings/') 
      .then(res => {
        // Find the specific row where setting_key is 'building_name'
        const bldgSetting = res.data.find(s => s.setting_key === 'building_name');
        if (bldgSetting) setBuildingName(bldgSetting.setting_value);
      })
      .catch(err => console.error("Failed to fetch settings:", err));

    // 2. Fetch Kiosk Name based on the MAC Address in localStorage
    const myMac = localStorage.getItem('FLOWSENSE_MAC');
    if (myMac) {
      api.get(`kiosks/?mac_address=${myMac}`)
        .then(res => {
          if (res.data && res.data.length > 0) {
            // This pulls the specific "Kiosk Name" you typed in the Admin Dashboard modal
            setKioskName(res.data[0].kiosk_name); 
          }
        })
        .catch(err => console.error("Failed to fetch kiosk identity:", err));
    }
  }, []);

  return (
    <header className={styles.topbar}>
      <div className={styles.logo}>
        <img 
            src="/logo.png"
            alt="FlowSense logo"
            className={styles.logoImg}
        />
        <div className={styles.logoName}>Flow<span>Sense</span></div>
      </div>
      
      <div className={styles.location}>
        <span className="fs-glow-dot fs-glow-dot--sm" />
        {/* 👇 NEW: Injecting the dynamic strings */}
        {buildingName} — {kioskName}
      </div>

      <div className={styles.right}>
        <time className={styles.clock}>{time}</time>
        <motion.button whileTap={{ scale: 0.95 }} onClick={handleHome} className={styles.homeBtn}>
          ← Home
        </motion.button>
      </div>
    </header>
  );
}