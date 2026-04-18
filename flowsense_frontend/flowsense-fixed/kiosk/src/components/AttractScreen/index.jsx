// kiosk/src/components/AttractScreen/index.jsx
// Attract screen with:
//   - Animated gradient background (replaces video until attract-video.mp4 is added)
//   - Floating orb lights for depth
//   - Real FlowSense logo (logo.png from /public)
//   - Video will auto-show once /public/attract-video.mp4 exists

import { useCallback, useState, useEffect } from 'react'; // 👈 NEW: Added useEffect
import { motion } from 'framer-motion';
import { useKioskStore } from '../../store/useKioskStore';
import { useClock }      from '../../hooks';
import { SCREENS }       from '../../constants';
import api               from '../../services/api';       // 👈 NEW IMPORT
import styles            from './AttractScreen.module.css';

const fadeIn  = { initial:{ opacity:0 }, animate:{ opacity:1 }, transition:{ duration:0.8 } };
const slideL  = (d=0) => ({ initial:{ opacity:0, x:-24 }, animate:{ opacity:1, x:0 }, transition:{ delay:d, duration:0.6 } });
const slideR  = (d=0) => ({ initial:{ opacity:0, x: 24 }, animate:{ opacity:1, x:0 }, transition:{ delay:d, duration:0.6 } });
const slideUp = (d=0) => ({ initial:{ opacity:0, y: 20 }, animate:{ opacity:1, y:0 }, transition:{ delay:d, duration:0.7 } });

export default function AttractScreen() {
  const setScreen      = useKioskStore((s) => s.setScreen);
  const { time, date } = useClock();
  const [videoOk, setVideoOk] = useState(false);

  // 👇 NEW: State for dynamic settings
  const [buildingName, setBuildingName] = useState('Loading Building...');
  const [institution, setInstitution] = useState('Loading Institution...');

  const handleEnter = useCallback(() => setScreen(SCREENS.KIOSK), [setScreen]);

  // 👇 NEW: Fetch system settings on boot
  useEffect(() => {
    api.get('settings/') 
      .then(res => {
        const bldgSetting = res.data.find(s => s.setting_key === 'building_name');
        const instSetting = res.data.find(s => s.setting_key === 'institution');
        
        if (bldgSetting) setBuildingName(bldgSetting.setting_value);
        if (instSetting) setInstitution(instSetting.setting_value);
      })
      .catch(err => console.error("Failed to fetch settings:", err));
  }, []);

  return (
    <motion.div
      key="attract"
      {...fadeIn}
      exit={{ opacity:0, transition:{ duration:0.5 } }}
      className={styles.root}
      onClick={handleEnter}
    >
      {/* ── Animated gradient background (always shown) ── */}
      <div className={styles.animBg} />

      {/* ── Floating orb lights ── */}
      <div className={`${styles.orb} ${styles.orb1}`} />
      <div className={`${styles.orb} ${styles.orb2}`} />
      <div className={`${styles.orb} ${styles.orb3}`} />

      {/* ── Dot grid overlay ── */}
      <div className={styles.grid} />

      {/* ── Video background — shown once file exists ── */}
      {/* Drop attract-video.mp4 into kiosk/public/ to activate */}
      <video
        className={styles.videoBg}
        src="/attract-video.mp4"
        autoPlay loop muted playsInline
        aria-hidden="true"
        onCanPlay={() => setVideoOk(true)}
        style={{ opacity: videoOk ? 1 : 0, transition: 'opacity 1s' }}
      />

      {/* ── Dark gradient overlay ── */}
      <div className={styles.overlay} />
      <div className={styles.scanLines} />

      {/* ── Location badge ── */}
      <motion.div {...slideL(0.3)} className={styles.locationBadge}>
        <span className={styles.glowDot} />
        {/* 👇 FIX: Injecting dynamic strings */}
        {buildingName} · {institution}
      </motion.div>

      {/* ── Clock ── */}
      <motion.div {...slideR(0.3)} className={styles.clock}>
        <div className={styles.clockTime}>{time}</div>
        <div className={styles.clockDate}>{date}</div>
      </motion.div>

      {/* ── Center: logo + name + CTA ── */}
      <div className={styles.center}>
        <motion.div {...slideUp(0.35)} className={styles.logoRow}>
          <img
            src="/logo.png"
            alt="FlowSense logo"
            className={styles.logoImg}
          />
          <div className={styles.logoName}>FlowSense</div>
        </motion.div>

        <motion.p {...slideUp(0.5)} className={styles.subtitle}>
          {/* 👇 FIX: Injecting dynamic building name */}
          Predictive Indoor Navigation · {buildingName}
        </motion.p>

        <motion.div
          initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.7 }}
          className={styles.cta}
        >
          <div className={styles.ctaLine} />
          Tap anywhere to begin
          <div className={styles.ctaLine} />
        </motion.div>
      </div>

      {/* ── Bottom institution tag ── */}
      <motion.div
        initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:1 }}
        className={styles.bottomBrand}
      >
        {/* 👇 FIX: Injecting dynamic institution name */}
        {institution}
      </motion.div>
    </motion.div>
  );
}