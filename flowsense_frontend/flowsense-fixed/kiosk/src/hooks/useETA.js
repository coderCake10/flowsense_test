// kiosk/src/hooks/useETA.js
// Calculates estimated walking time from destination distance.
// Uses average walking speed from constants (1.2 m/s).

import { useMemo } from 'react';
import { WALK_SPEED_MPS } from '../constants';

/**
 * @param {import('../data/destinations').Destination|null} dest
 * @returns {{ minutes: number, floors: number }}
 */
export function useETA(dest) {
  return useMemo(() => {
    if (!dest) return { minutes: 0, floors: 0 };
    const minutes = Math.max(1, Math.ceil(dest.dist / (WALK_SPEED_MPS * 60)));
    return { minutes, floors: dest.floor };
  }, [dest]);
}
