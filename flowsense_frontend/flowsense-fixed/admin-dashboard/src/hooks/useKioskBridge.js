import { useEffect, useCallback, useRef } from 'react';
import { useAdminStore }     from '../store/useAdminStore';
import { BROADCAST_CHANNEL } from '../constants';

export function useKioskBridge() {
  const setKioskState = useAdminStore((s) => s.setKioskState);
  const bcRef         = useRef(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;

    bcRef.current = new BroadcastChannel(BROADCAST_CHANNEL);

    bcRef.current.onmessage = (evt) => {
      try {
        if (evt.data?.key !== 'flowsense_kiosk_state') return;
        const state = JSON.parse(evt.data.value);
        if (Date.now() - (state.ts ?? 0) < 10000) {
          setKioskState(state);
        }
      } catch (e) {}
    };

    // Ask the kiosk to re-broadcast its current state immediately
    // in case admin dashboard loaded after the kiosk already published
    bcRef.current.postMessage({ key: 'flowsense_request_state' });

    return () => {
      bcRef.current?.close();
      bcRef.current = null;
    };
  }, [setKioskState]);

  function sendCmd(cmd) {
    const value = JSON.stringify({ ...cmd, ts: Date.now() });
    try { bcRef.current?.postMessage({ key: 'flowsense_admin_cmd', value }); } catch (e) {}
  }

  const pushAlert = useCallback((message) => {
    sendCmd({ type: 'ADMIN_ALERT', payload: { message } });
  }, []); // eslint-disable-line

  const pushCrowdUpdate = useCallback((roomId, level) => {
    sendCmd({ type: 'CROWD_OVERRIDE', payload: { roomId, level } });
  }, []); // eslint-disable-line

  return { pushAlert, pushCrowdUpdate };
}