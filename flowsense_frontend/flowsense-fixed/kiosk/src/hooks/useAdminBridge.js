import { useEffect, useRef } from 'react';
import { useKioskStore }     from '../store/useKioskStore';
import { BROADCAST_CHANNEL } from '../constants';

export function useAdminBridge() {
  const screen       = useKioskStore((s) => s.screen);
  const navigating   = useKioskStore((s) => s.navigating);
  const selectedDest = useKioskStore((s) => s.selectedDest);
  const activeFloor  = useKioskStore((s) => s.activeFloor);
  const bcRef        = useRef(null);

  // Store latest state in a ref so the request handler can read it
  const stateRef = useRef({});
  stateRef.current = { screen, navigating, selectedDest, activeFloor };

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;

    bcRef.current = new BroadcastChannel(BROADCAST_CHANNEL);

    bcRef.current.onmessage = (evt) => {
      // Admin is requesting current state on its own load
      if (evt.data?.key === 'flowsense_request_state') {
        publish(bcRef.current, stateRef.current);
        return;
      }

      // Incoming admin commands
      if (evt.data?.key !== 'flowsense_admin_cmd') return;
      try {
        const { type, payload } = JSON.parse(evt.data.value ?? '{}');
        dispatch(type, payload);
      } catch (e) {}
    };

    // Publish immediately on mount so admin sees state right away
    publish(bcRef.current, stateRef.current);

    return () => {
      bcRef.current?.close();
      bcRef.current = null;
    };
  }, []); // eslint-disable-line

  // Re-publish whenever state changes
  useEffect(() => {
    if (!bcRef.current) return;
    publish(bcRef.current, { screen, navigating, selectedDest, activeFloor });
  }, [screen, navigating, selectedDest, activeFloor]);
}

function publish(channel, state) {
  try {
    channel.postMessage({
      key: 'flowsense_kiosk_state',
      value: JSON.stringify({ ...state, ts: Date.now() }),
    });
  } catch (e) {}
}

function dispatch(type, payload) {
  const store = useKioskStore.getState();
  if (type === 'ADMIN_ALERT')    store.setAdminAlert(payload.message);
  if (type === 'CROWD_OVERRIDE') store.setCrowdOverride(payload.roomId, payload.level);
}