// admin-dashboard/src/store/useAdminStore.js
import { create } from 'zustand';
import { PAGES }  from '../constants';
import { NODES }  from '../data/nodes';

export const useAdminStore = create((set) => ({
  // ── Navigation ──────────────────────────────────────────
  activePage: PAGES.DASHBOARD,
  setPage: (page) => set({ activePage: page }),

  // ── Sidebar ─────────────────────────────────────────────
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  // ── Active floor (shared: Map + Analytics) ──────────────
  activeFloor: 'F1',
  setFloor: (floor) => set({ activeFloor: floor }),

  // ── Node data ───────────────────────────────────────────
  nodes: NODES,
  updateCrowdLevel: (roomId, level) =>
    set((s) => ({
      nodes: s.nodes.map((n) => n.room === roomId ? { ...n, crowdOverride: level } : n),
    })),

  // ── Kiosk live state (via localStorage poll + BroadcastChannel) ──────────
  kioskState: null,
  setKioskState: (state) => set({ kioskState: state }),

  // Building

  buildingName: 'EYA Building', // Add this
  setBuildingName: (name) => set({ buildingName: name }),

  // ── Notifications ───────────────────────────────────────
  notifCount: 3,
  clearNotifs: () => set({ notifCount: 0 }),

  // ── Settings toggles ────────────────────────────────────
  settings: {
    congestionAlerts: true,
    autoReroute:      true,
    predictiveMode:   false,
    darkMode:         false,
    soundAlerts:      false,
    emailReports:     true,
  },
  toggleSetting: (key) =>
    set((s) => ({ settings: { ...s.settings, [key]: !s.settings[key] } })),
}));
