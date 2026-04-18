// kiosk/src/constants/index.js
// Single source of truth for all app-wide magic values.
// Change these here and they propagate everywhere.

/** Kiosk screen states */
export const SCREENS = Object.freeze({
  ATTRACT:    'attract',    // Idle loop — video + logo
  KIOSK:      'kiosk',      // Destination selector
  NAVIGATING: 'navigating', // First-person corridor view
});

/** Crowd density levels (matches FlowSense backend output) */
export const CROWD = Object.freeze({
  LOW:  'low',
  MID:  'mid',
  HIGH: 'high',
});

/** Crowd display metadata — colour + label per level */
export const CROWD_META = {
  low:  { label: 'Low Traffic',      hex: '#22C55E', bg: 'rgba(34,197,94,0.12)',   bsVariant: 'success' },
  mid:  { label: 'Moderate Traffic', hex: '#FACC15', bg: 'rgba(250,204,21,0.12)',  bsVariant: 'warning' },
  high: { label: 'High Traffic',     hex: '#F87171', bg: 'rgba(248,113,113,0.12)', bsVariant: 'danger'  },
};

/** Destination card accent colours */
export const DEST_COLORS = {
  blue:   { bg: 'rgba(39,120,251,0.12)',  text: '#2778FB' },
  green:  { bg: 'rgba(34,197,94,0.12)',   text: '#22C55E' },
  orange: { bg: 'rgba(251,146,60,0.12)',  text: '#FB923C' },
  red:    { bg: 'rgba(248,113,113,0.12)', text: '#F87171' },
  purple: { bg: 'rgba(120,134,199,0.14)', text: '#7886C7' },
};

/** Idle timer (ms before showing countdown warning) */
export const IDLE_TIMEOUT_MS  = 60_000;
/** Countdown duration before reset (seconds) */
export const IDLE_COUNTDOWN_S = 10;

/** Clock refresh interval */
export const CLOCK_INTERVAL_MS = 10_000;

/** Walking speed used for ETA calculation (metres per second) */
export const WALK_SPEED_MPS = 1.2;

/**
 * BroadcastChannel name shared with admin-dashboard.
 * Both apps must use this exact string to communicate.
 */
export const BROADCAST_CHANNEL = 'flowsense-kiosk';

/**
 * Backend API base URL.
 * Replace with your Flask server address in production.
 * Set via .env: REACT_APP_API_URL=http://your-server
 */
export const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
