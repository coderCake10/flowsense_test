// kiosk/src/components/IdleCountdown/index.jsx
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKioskStore }  from '../../store/useKioskStore';
import { useIdleTimer }   from '../../hooks';
import { IDLE_TIMEOUT_MS, IDLE_COUNTDOWN_S, SCREENS } from '../../constants';
import styles             from './IdleCountdown.module.css';

export default function IdleCountdown() {
  const screen         = useKioskStore((s) => s.screen);
  const resetToAttract = useKioskStore((s) => s.resetToAttract);
  const [warning, setWarning] = useState(false);
  const [count,   setCount]   = useState(IDLE_COUNTDOWN_S);

  const onIdle = useCallback(() => { setWarning(true); setCount(IDLE_COUNTDOWN_S); }, []);
  const resetIdle = useIdleTimer({ timeout: IDLE_TIMEOUT_MS, onIdle, enabled: screen !== SCREENS.ATTRACT });
  const dismiss   = useCallback(() => { setWarning(false); resetIdle(); }, [resetIdle]);

  useEffect(() => {
    if (!warning) return;
    if (count <= 0) { setWarning(false); resetToAttract(); return; }
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [warning, count, resetToAttract]);

  return (
    <AnimatePresence>
      {warning && (
        <motion.div role="alert" aria-live="assertive"
          initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:20}}
          onClick={dismiss} className={styles.toast}
        >
          <span className={styles.toastText}>
            ⏱ Returning to home in <span className={styles.toastCount}>{count}s</span>
          </span>
          <span className={styles.toastHint}>— tap to stay</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
