// kiosk/src/store/useKioskStore.js
//
// Global state for the kiosk using Zustand.
//
// WHY ZUSTAND over Redux or Context:
//   - No Provider wrapper required
//   - Tiny bundle (~1KB vs Redux ~5KB)
//   - Selector-based subscriptions prevent unnecessary re-renders
//   - Simple flat store matches our simple state shape

import { create } from 'zustand';
import { SCREENS } from '../constants';

export const useKioskStore = create((set) => ({

  navigationPath: [], // Array of {x, y, z} coordinates
  setNavigationPath: (path) => set({ navigationPath: path }),

  setActiveFloor: (floor) => set({ activeFloor: floor }),

  // ── Screen ─────────────────────────────────────────────
  screen: SCREENS.ATTRACT,
  setScreen: (screen) => set({ screen }),

  // ── Floor selector ──────────────────────────────────────
  // Kiosk uses numeric floor IDs (1–6) to match destination data.
  // Bug 3 fix: the bridge serialises activeFloor as a string via JSON
  // so the admin always receives it as a number-safe value. The admin
  // displays it with a template literal (`Floor ${x}`) which is fine
  // for both types. Any filtering in the admin uses its own 'F1'-keyed
  // data, so numeric kiosk IDs never interact with admin string keys.
  activeFloor: 1,
  setFloor: (floor) => set({ activeFloor: Number(floor) }),

  // ── Search ──────────────────────────────────────────────
  searchQuery: '',
  setSearch: (query) => set({ searchQuery: query }),

  // ── Destination ─────────────────────────────────────────
  selectedDest: null,
  setDest: (dest) => set({ 
    selectedDest: dest, 
    navigationPath: dest ? [] : [] // Path will be fetched by a useEffect
  }),

  // ── Navigation ──────────────────────────────────────────
  navigating: false,
  startNavigation: () => set({ navigating: true,  screen: SCREENS.NAVIGATING }),
  stopNavigation:  () => set({ navigating: false, screen: SCREENS.KIOSK }),

  // ── On-screen keyboard ───────────────────────────────────
  keyboardOpen: false,
  openKeyboard:  () => set({ keyboardOpen: true  }),
  closeKeyboard: () => set({ keyboardOpen: false }),

  // ── Admin bridge — crowd overrides from admin dashboard ─
  // Populated by useAdminBridge when admin pushes a live update.
  crowdOverrides: {},
  setCrowdOverride: (roomId, level) =>
    set((s) => ({ crowdOverrides: { ...s.crowdOverrides, [roomId]: level } })),

  // ── Admin bridge — alert toast from admin dashboard ─────
  adminAlert: null,
  setAdminAlert:   (msg) => set({ adminAlert: msg }),
  clearAdminAlert: ()    => set({ adminAlert: null }),

  // ── Reset ───────────────────────────────────────────────
  resetToAttract: () =>
    set({
      screen:       SCREENS.ATTRACT,
      selectedDest: null,
      navigating:   false,
      searchQuery:  '',
      activeFloor:  1,
      keyboardOpen: false,
      adminAlert:   null,
    }),
}));
