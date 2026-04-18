// kiosk/src/components/DestinationInfoSidebar/index.jsx
import { motion, AnimatePresence } from 'framer-motion';
import { useKioskStore } from '../../store/useKioskStore';
import styles from './DestinationInfoSidebar.module.css';

export default function DestinationInfoSidebar() {
  const selectedDest = useKioskStore((s) => s.selectedDest);
  const setDest = useKioskStore((s) => s.setDest);

  return (
    <AnimatePresence>
      {selectedDest && (
        <motion.aside
          initial={{ x: '110%' }} // Start completely off-screen to the right
          animate={{ x: 0 }}       // Slide in
          exit={{ x: '110%' }}    // Slide out
          transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          className={styles.sidebar}
          onPointerDown={(e) => e.stopPropagation()} // Shield: prevents 3D deselection when clicking the sidebar
        >
          <button className={styles.closeBtn} onClick={() => setDest(null)}>✕</button>
          
          <div className={styles.content}>
            <span className={styles.categoryLabel}>LOCATION DETAILS</span>
            <h1 className={styles.title}>{selectedDest.display_name}</h1>
            
            <div className={styles.separator} />
            
            <p className={styles.description}>
              {selectedDest.location_desc || "This campus area is currently mapped for navigation. No additional specific details are provided for this unit."}
            </p>

            {/* Optional: Add extra metadata like floor or type */}
            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <label>FLOOR</label>
                <span>Level {selectedDest.floor_number || '1'}</span>
              </div>
              <div className={styles.metaItem}>
                <label>TYPE</label>
                <span>{selectedDest.node_type === 'RM' ? 'Room / Office' : 'Facility'}</span>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}