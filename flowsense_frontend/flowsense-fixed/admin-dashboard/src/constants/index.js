// admin-dashboard/src/constants/index.js

export const PAGES = Object.freeze({
  DASHBOARD:  'dashboard',
  MAP:        'map',
  MEDIA:      'media',
  ANALYTICS:  'analytics',
  SETTINGS:   'settings',
});

export const NODE_STATUS = Object.freeze({
  ONLINE:  'online',
  OFFLINE: 'offline',
  WARN:    'warn',
});

/**
 * MUST match kiosk/src/constants/index.js BROADCAST_CHANNEL.
 * Both apps use this string to find each other via BroadcastChannel.
 */
export const BROADCAST_CHANNEL = 'flowsense-kiosk';

/**
 * Backend API base URL — same as kiosk.
 * Set via .env: REACT_APP_API_URL=http://your-flask-server
 */
export const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
