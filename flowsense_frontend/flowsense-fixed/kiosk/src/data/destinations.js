// kiosk/src/data/destinations.js
// Placeholder destination data for the EYA Building.
// In production, replace with live data from the FlowSense
// backend API: GET /api/destinations
//
// Each destination maps to a physical room or area and includes
// crowd level data that will be populated by ESP32 node readings.

import { CROWD } from '../constants';

/**
 * @typedef {Object} Destination
 * @property {string}   id        - Unique room identifier
 * @property {string}   name      - Display name
 * @property {string}   emoji     - Icon emoji for the card
 * @property {string}   color     - Accent colour key (see DEST_COLORS)
 * @property {number}   floor     - Floor id (1–6)
 * @property {string}   crowd     - Crowd level: 'low' | 'mid' | 'high'
 * @property {string}   room      - Room code (e.g. 'GF-01')
 * @property {number}   dist      - Approximate distance in metres
 * @property {string[]} navSteps  - Human-readable navigation instructions
 */

export const DESTINATIONS = [
  // ── Ground Floor ──────────────────────────────────────────
  { id:'GF-REC',  name:'Registrar Office',  emoji:'📋', color:'blue',   floor:1, crowd:CROWD.LOW,  room:'GF-01',    dist:38,  navSteps:['Exit Kiosk','Turn Left','Walk 20m'] },
  { id:'GF-LIB',  name:'Library',           emoji:'📚', color:'green',  floor:1, crowd:CROWD.MID,  room:'GF-02',    dist:62,  navSteps:['Exit Kiosk','Go Straight','Turn Right'] },
  { id:'GF-GYM',  name:'Gymnasium',         emoji:'🏋️', color:'orange', floor:1, crowd:CROWD.HIGH, room:'GF-03',    dist:95,  navSteps:['Exit Kiosk','Turn Right','Walk 50m'] },
  { id:'GF-CAF',  name:'Cafeteria',         emoji:'🍽️', color:'red',    floor:1, crowd:CROWD.HIGH, room:'GF-04',    dist:55,  navSteps:['Exit Kiosk','Turn Left','Walk 30m','Turn Left'] },
  { id:'GF-SEC',  name:'Security Office',   emoji:'🛡️', color:'purple', floor:1, crowd:CROWD.LOW,  room:'GF-05',    dist:18,  navSteps:['Exit Kiosk','Turn Right','5m ahead'] },
  // ── 2nd Floor ─────────────────────────────────────────────
  { id:'201',     name:'Room 201',          emoji:'🏫', color:'blue',   floor:2, crowd:CROWD.LOW,  room:'201',      dist:72,  navSteps:['Take Elevator/Stairs','2nd Floor','Turn Left'] },
  { id:'202',     name:'Room 202',          emoji:'🏫', color:'blue',   floor:2, crowd:CROWD.LOW,  room:'202',      dist:80,  navSteps:['Take Elevator/Stairs','2nd Floor','Turn Right'] },
  { id:'OPEN-L',  name:'Open Laboratory',   emoji:'🖥️', color:'purple', floor:2, crowd:CROWD.MID,  room:'Open Lab', dist:90,  navSteps:['Take Elevator/Stairs','2nd Floor','Go Straight'] },
  { id:'CSLAB',   name:'CS Laboratory',     emoji:'💻', color:'green',  floor:2, crowd:CROWD.HIGH, room:'CS-Lab',   dist:100, navSteps:['Take Elevator/Stairs','2nd Floor','End of Hall'] },
  // ── 3rd Floor ─────────────────────────────────────────────
  { id:'301',     name:'Room 301',          emoji:'🏫', color:'blue',   floor:3, crowd:CROWD.LOW,  room:'301',      dist:110, navSteps:['Take Elevator/Stairs','3rd Floor','Turn Left'] },
  { id:'302',     name:'Room 302',          emoji:'🏫', color:'blue',   floor:3, crowd:CROWD.LOW,  room:'302',      dist:115, navSteps:['Take Elevator/Stairs','3rd Floor','Turn Right'] },
  { id:'DEPT-CS', name:'CS Department',     emoji:'🏛️', color:'purple', floor:3, crowd:CROWD.LOW,  room:'CS-Dept',  dist:108, navSteps:['Take Elevator/Stairs','3rd Floor','Center'] },
  // ── 4th Floor ─────────────────────────────────────────────
  { id:'401',     name:'Room 401',          emoji:'🏫', color:'blue',   floor:4, crowd:CROWD.LOW,  room:'401',      dist:140, navSteps:['Take Elevator/Stairs','4th Floor','Turn Left'] },
  { id:'CONF-A',  name:'Conference Room A', emoji:'🤝', color:'orange', floor:4, crowd:CROWD.LOW,  room:'Conf-A',   dist:150, navSteps:['Take Elevator/Stairs','4th Floor','Turn Right'] },
  // ── 5th Floor ─────────────────────────────────────────────
  { id:'501',     name:'Room 501',          emoji:'🏫', color:'blue',   floor:5, crowd:CROWD.LOW,  room:'501',      dist:170, navSteps:['Take Elevator/Stairs','5th Floor','Turn Left'] },
  { id:'FACULTY', name:'Faculty Lounge',    emoji:'👨‍🏫',color:'green',  floor:5, crowd:CROWD.MID,  room:'Faculty',  dist:175, navSteps:['Take Elevator/Stairs','5th Floor','Turn Right'] },
  // ── 6th Floor ─────────────────────────────────────────────
  { id:'601',     name:'Room 601',          emoji:'🏫', color:'blue',   floor:6, crowd:CROWD.LOW,  room:'601',      dist:200, navSteps:['Take Elevator/Stairs','6th Floor','Turn Left'] },
  { id:'ROOF',    name:'Rooftop Area',      emoji:'🌤️', color:'orange', floor:6, crowd:CROWD.LOW,  room:'Rooftop',  dist:220, navSteps:['Take Elevator/Stairs','6th Floor','Exit Straight'] },
];

/** Get all destinations on a specific floor */
export const getByFloor = (floorId) =>
  DESTINATIONS.filter((d) => d.floor === floorId);

/**
 * Search destinations by name or room code.
 * - Empty query → returns active floor only
 * - Query typed → searches ALL floors (user may not know the floor)
 */
export const searchDestinations = (query, floorId) => {
  const q = query.toLowerCase().trim();
  if (!q) return floorId != null ? getByFloor(floorId) : DESTINATIONS;
  return DESTINATIONS.filter(
    (d) =>
      d.name.toLowerCase().includes(q) ||
      d.room.toLowerCase().includes(q)  ||
      d.id.toLowerCase().includes(q)
  );
};
