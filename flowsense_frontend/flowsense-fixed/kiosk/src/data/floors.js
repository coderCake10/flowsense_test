// kiosk/src/data/floors.js
// EYA Building floor definitions.
// Replace or extend once actual floor plans are available.

export const FLOORS = [
  { id: 1, key: 'GF', label: 'GF', name: 'Ground Floor' },
  { id: 2, key: '2F', label: '2F', name: '2nd Floor'    },
  { id: 3, key: '3F', label: '3F', name: '3rd Floor'    },
  { id: 4, key: '4F', label: '4F', name: '4th Floor'    },
  { id: 5, key: '5F', label: '5F', name: '5th Floor'    },
  { id: 6, key: '6F', label: '6F', name: '6th Floor'    },
];

/** Look up a floor object by its numeric id */
export const getFloorById = (id) =>
  FLOORS.find((f) => f.id === id) ?? FLOORS[0];
