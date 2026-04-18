// admin-dashboard/src/data/nodes.js
// Placeholder ESP32 sniffer node data.
// In production: replace with live polling from GET /api/nodes

import { NODE_STATUS } from '../constants';

export const NODES = [
  { id:'GF-A', name:'Node GF-A', floor:1, room:'Room 103', rssi:-62, devices:34, uptime:'99.1%', status:NODE_STATUS.ONLINE,  lastSeen:'2s ago'  },
  { id:'GF-B', name:'Node GF-B', floor:1, room:'Lobby',    rssi:-58, devices:47, uptime:'98.7%', status:NODE_STATUS.ONLINE,  lastSeen:'1s ago'  },
  { id:'2F-A', name:'Node 2F-A', floor:2, room:'Room 210', rssi:-71, devices:22, uptime:'97.3%', status:NODE_STATUS.ONLINE,  lastSeen:'3s ago'  },
  { id:'2F-B', name:'Node 2F-B', floor:2, room:'Room 206', rssi:-85, devices:5,  uptime:'88.0%', status:NODE_STATUS.WARN,    lastSeen:'18s ago' },
  { id:'3F-A', name:'Node 3F-A', floor:3, room:'Room 305', rssi:-66, devices:41, uptime:'99.4%', status:NODE_STATUS.ONLINE,  lastSeen:'1s ago'  },
  { id:'3F-B', name:'Node 3F-B', floor:3, room:'Stair A',  rssi:-90, devices:0,  uptime:'0%',    status:NODE_STATUS.OFFLINE, lastSeen:'5m ago'  },
  { id:'4F-A', name:'Node 4F-A', floor:4, room:'Faculty',  rssi:-69, devices:18, uptime:'96.2%', status:NODE_STATUS.ONLINE,  lastSeen:'4s ago'  },
  { id:'5F-A', name:'Node 5F-A', floor:5, room:'Room 502', rssi:-73, devices:12, uptime:'95.5%', status:NODE_STATUS.ONLINE,  lastSeen:'2s ago'  },
  { id:'6F-A', name:'Node 6F-A', floor:6, room:'Room 601', rssi:-80, devices:8,  uptime:'91.0%', status:NODE_STATUS.WARN,    lastSeen:'22s ago' },
  { id:'6F-B', name:'Node 6F-B', floor:6, room:'Rooftop',  rssi:-95, devices:0,  uptime:'0%',    status:NODE_STATUS.OFFLINE, lastSeen:'12m ago' },
];

export const getNodesByFloor = (floor) => NODES.filter((n) => n.floor === floor);
