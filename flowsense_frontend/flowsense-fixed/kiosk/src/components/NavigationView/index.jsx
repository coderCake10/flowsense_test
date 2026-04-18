// kiosk/src/components/NavigationView/index.jsx
import { motion, AnimatePresence } from 'framer-motion';
import { useKioskStore } from '../../store/useKioskStore';
import { CROWD_META }    from '../../constants';
import Kiosk3DView       from '../Kiosk3DView'; // Injecting the permanent 3D Map
import styles            from './NavigationView.module.css';

const BAR_HEIGHTS  = [12, 18, 10, 22, 16, 24];
// Updated to match potential backend density enums (Uppercase safe)
const FILLED_COUNT = { LOW: 2, MODERATE: 4, HIGH: 6, OF: 0 }; 

function FloorIndicator({ dest }) {
  // Use the database floor ID directly instead of the old static data lookup
  const floorNum = dest?.floor || 1;
  return (
    <div className={styles.floorIndicator}>
      <p className={styles.floorIndLabel}>Floor</p>
      <p className={styles.floorIndVal}>F{floorNum}</p>
      <p className={styles.floorIndSub}>EYA Building</p>
    </div>
  );
}

function MiniMap() {
  return (
    <div className={styles.minimap} aria-hidden="true">
      <span className={styles.minimapLabel}>Floor Map</span>
      <svg width="176" height="130" style={{ paddingTop:22 }}>
        <rect x="10" y="24" width="156" height="72" rx="3" fill="none" stroke="rgba(169,181,223,0.14)" strokeWidth="1"/>
        {[0,1,2,3].map((i) => <rect key={i} x={14+i*37} y="28" width="32" height="24" rx="2" fill="rgba(169,181,223,0.04)" stroke="rgba(169,181,223,0.1)" strokeWidth="0.8"/>)}
        <polyline points="30,95 30,54 88,40" fill="none" stroke="#4F5FD4" strokeWidth="1.8" strokeDasharray="4,3"/>
        <circle cx="30" cy="95" r="4" fill="#22C55E"/>
        <circle cx="88" cy="40" r="4" fill="#4F5FD4"><animate attributeName="r" values="4;6;4" dur="1.5s" repeatCount="indefinite"/></circle>
      </svg>
    </div>
  );
}

function CrowdOverlay({ dest }) {
  // Safely extract the density from the database node, defaulting to LOW if missing
  const level  = (dest?.current_density || 'LOW').toUpperCase();
  const meta   = CROWD_META[level] || Object.values(CROWD_META)[0] || { hex: '#A9B5DF', label: 'No Data' };
  const filled = FILLED_COUNT[level] || 0;
  
  return (
    <div className={styles.crowdOverlay}>
      <div>
        <p className={styles.crowdLabel}>Crowd</p>
        <div className={styles.crowdBars}>
          {BAR_HEIGHTS.map((h,i) => (
            <div key={i} className={styles.crowdBar} style={{ height:h, background: i < filled ? meta.hex : 'rgba(169,181,223,0.15)' }}/>
          ))}
        </div>
      </div>
      <span className={styles.crowdStatus} style={{ color:meta.hex }}>{meta.label.split(' ')[0]}</span>
    </div>
  );
}

export default function NavigationView() {
  const selectedDest = useKioskStore((s) => s.selectedDest);

  return (
    <main className={styles.navArea} style={{ position: 'relative', width: '100%', height: '100%' }}>
      
      {/* 1. The Permanent Base Layer: 3D Kiosk Map */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <Kiosk3DView />
      </div>

    </main>
  );
}