// kiosk/src/components/RouteBar/index.jsx
import { useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKioskStore } from '../../store/useKioskStore';
import { useETA }        from '../../hooks';
import styles            from './RouteBar.module.css';

export default function RouteBar() {
  const selectedDest    = useKioskStore((s) => s.selectedDest);
  const navigating      = useKioskStore((s) => s.navigating);
  const startNavigation = useKioskStore((s) => s.startNavigation);
  const stopNavigation  = useKioskStore((s) => s.stopNavigation);
  const { minutes, floors } = useETA(selectedDest);
  const steps = selectedDest?.navSteps ?? [];

  // Hooks must always be at the top level — never inside JSX or conditionals
  const handleStart = useCallback(() => startNavigation(), [startNavigation]);
  const handleStop  = useCallback(() => stopNavigation(),  [stopNavigation]);

  return (
    <footer className={styles.routeBar} role="navigation" aria-label="Route info">
      <AnimatePresence mode="wait">
        {!selectedDest ? (
          <motion.div key="idle" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className={styles.idleMsg}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
            Select a destination to see your route
          </motion.div>
        ) : (
          <motion.div key="route" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} className={styles.content}>
            <div className={styles.stat}>
              <span className={styles.statVal}>{selectedDest.dist}</span>
              <span className={styles.statLabel}>meters</span>
            </div>
            <div className={styles.divider}/>
            <div className={styles.stat}>
              <span className={styles.statVal}>{minutes}</span>
              <span className={styles.statLabel}>minutes</span>
            </div>
            <div className={styles.divider}/>
            <div className={styles.stat}>
              <span className={styles.statVal}>{floors}</span>
              {/* Bug 8 fix: show ordinal floor number, not a static "floor" label */}
              <span className={styles.statLabel}>{floors === 1 ? '1st floor' : floors === 2 ? '2nd floor' : floors === 3 ? '3rd floor' : `${floors}th floor`}</span>
            </div>
            <div className={styles.divider}/>

            <div className={styles.steps}>
              {steps.map((step, i) => (
                <div key={i} className={styles.stepWrap}>
                  <span className={`${styles.stepPill} ${i===0 ? (navigating ? styles['stepPill--navigating'] : styles['stepPill--active']) : ''}`}>
                    {i===0 && navigating && <span className={styles.activeDot}/>}
                    {step}
                  </span>
                  {i < steps.length-1 && <span className={styles.stepArrow} aria-hidden="true">›</span>}
                </div>
              ))}
            </div>

            {navigating ? (
              <motion.button
                whileTap={{scale:0.96}}
                onClick={handleStop}
                className={`btn btn-outline-danger ${styles.stopBtn}`}
                type="button"
              >
                ✕ Stop
              </motion.button>
            ) : (
              <motion.button
                whileHover={{scale:1.02, y:-1}}
                whileTap={{scale:0.97}}
                onClick={handleStart}
                className={`btn btn-primary ${styles.startBtn}`}
                type="button"
              >
                ▶ Start Navigation
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
}