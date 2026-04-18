// kiosk/src/components/OnScreenKeyboard/index.jsx
// Full QWERTY + numbers on-screen keyboard.
// Uses onPointerDown (not onClick) for faster response on touchscreen.

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './OnScreenKeyboard.module.css';

const QWERTY = [
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l'],
  ['z','x','c','v','b','n','m'],
];

const NUMBERS = [
  ['1','2','3','4','5','6','7','8','9','0'],
  ['-','/','.',',','?','!','@','#','$','%'],
  ['&','*','(',')','"',"'",'~','+','='],
];

function Key({ label, onPress, variant = '', wide = false }) {
  const [pressed, setPressed] = useState(false);
  const handle = useCallback(() => {
    setPressed(true);
    onPress(label);
    setTimeout(() => setPressed(false), 120);
  }, [label, onPress]);

  const cx = [
    styles.key,
    wide                         ? styles['key--wide']       : '',
    variant === 'backspace'      ? styles['key--backspace']   : '',
    variant === 'space'          ? styles['key--space']       : '',
    variant === 'shift'          ? styles['key--shift']       : '',
    variant === 'clear'          ? styles['key--clear']       : '',
    variant === 'numbers'        ? styles['key--numbers']     : '',
    pressed                      ? styles['key--pressed']     : '',
  ].filter(Boolean).join(' ');

  return <button type="button" className={cx} onPointerDown={handle}>{label}</button>;
}

/**
 * @param {{ value: string, onChange: (v:string)=>void, onClose: ()=>void, placeholder?: string }} props
 */
export default function OnScreenKeyboard({ value = '', onChange, onClose, placeholder = 'Search…' }) {
  const [shifted,     setShifted]     = useState(false);
  const [showNumbers, setShowNumbers] = useState(false);

  const addChar      = useCallback((c) => { onChange(value + (shifted ? c.toUpperCase() : c)); if (shifted) setShifted(false); }, [value, onChange, shifted]);
  const doBackspace  = useCallback(() => onChange(value.slice(0, -1)), [value, onChange]);
  const doClear      = useCallback(() => onChange(''), [onChange]);
  const doSpace      = useCallback(() => onChange(value + ' '), [value, onChange]);
  const toggleShift  = useCallback(() => setShifted((s) => !s), []);
  const toggleNums   = useCallback(() => setShowNumbers((s) => !s), []);

  const rows = showNumbers ? NUMBERS : QWERTY;

  return (
    <AnimatePresence>
      <div>
        <div className={styles.backdrop} onPointerDown={onClose} />
        <motion.div
          className={styles.keyboard}
          initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        >
          {/* Preview bar */}
          <div className={styles.previewBar}>
            <span className={styles.previewLabel}>Search</span>
            <div className={styles.previewValue}>
              {value
                ? <span>{value}</span>
                : <span className={styles.previewPlaceholder}>{placeholder}</span>}
            </div>
            <button type="button" className={styles.closeBtn} onPointerDown={onClose}>✓ Done</button>
          </div>

          {/* Keys */}
          <div className={styles.rows}>
            {rows.map((row, ri) => (
              <div key={ri} className={styles.row}>
                {!showNumbers && ri === 2 && (
                  <Key label="⇧" onPress={toggleShift} variant="shift" wide />
                )}
                {row.map((c) => (
                  <Key key={c} label={shifted && !showNumbers ? c.toUpperCase() : c} onPress={addChar} />
                ))}
                {ri === 2 && <Key label="⌫" onPress={doBackspace} variant="backspace" wide />}
              </div>
            ))}
            <div className={styles.row}>
              <Key label={showNumbers ? 'ABC' : '123'} onPress={toggleNums} variant="numbers" wide />
              <Key label="SPACE" onPress={doSpace} variant="space" />
              <Key label="Clear" onPress={doClear} variant="clear" wide />
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
