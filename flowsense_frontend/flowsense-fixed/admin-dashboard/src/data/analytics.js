// admin-dashboard/src/data/analytics.js
// Placeholder analytics data. Replace with GET /api/analytics

export const PEAK_HOURS = {
  labels: ['7a','8a','9a','10a','11a','12p','1p','2p','3p','4p','5p','6p'],
  values: [12,45,78,92,87,65,55,80,95,70,45,20],
};

export const HEATMAP_DATA = {
  F3:[[0.9,0.7,0.4,0.3,0.95,0.5,0.2],[0.6,0.8,0.3,0.2,0.7,0.4,0.1],[0.4,0.5,0.2,0.15,0.5,0.3,0.1],[0.2,0.3,0.1,0.1,0.3,0.2,0.05]],
  F2:[[0.4,0.5,0.3,0.2,0.6,0.3,0.1],[0.3,0.4,0.2,0.15,0.4,0.2,0.1],[0.2,0.3,0.15,0.1,0.3,0.15,0.05],[0.1,0.2,0.1,0.05,0.2,0.1,0.05]],
  F1:[[0.7,0.5,0.3,0.4,0.5,0.3,0.15],[0.5,0.6,0.25,0.3,0.4,0.2,0.1],[0.3,0.4,0.2,0.2,0.3,0.15,0.05],[0.15,0.2,0.1,0.1,0.2,0.1,0.05]],
};

export const HEATMAP_ROOM_NAMES = [
  ['301','302','303','304','305','Stair','Restroom'],
  ['306','307','308','309','310','Elev','311'],
  ['Corridor','Corridor','Corridor','Corridor','Corridor','Corridor','Corridor'],
  ['Lobby','Open Lab','312','313','Faculty','Stair B','Exit'],
];

export const MOST_VISITED = [
  { name:'Room 305',        visits:312, pct:95, color:'var(--fs-danger)'      },
  { name:'Lobby',           visits:278, pct:84, color:'var(--fs-indigo)'      },
  { name:'Open Laboratory', visits:201, pct:61, color:'var(--fs-indigo)'      },
  { name:"Dean's Office",   visits:154, pct:47, color:'var(--fs-shadow-blue)' },
  { name:'Faculty Lounge',  visits:98,  pct:30, color:'var(--fs-lavender)'    },
];

export const ANALYTICS_STATS = [
  { label:'Total Visits',      value:'1,043', sub:'↑ 8% vs prev. day',    subColor:'#16A34A'               },
  { label:'Busiest Hour',      value:'10:00', sub:'95 devices detected',  subColor:'var(--fs-text-3)'      },
  { label:'Avg Dwell Time',    value:'4.2m',  sub:'↑ 12% vs prev. day',  subColor:'#DC2626'               },
  { label:'Congestion Events', value:'7',     sub:'3 reroutes triggered', subColor:'var(--fs-text-3)'      },
  { label:'Unique Devices',    value:'389',   sub:'↑ 5% vs prev. day',   subColor:'#16A34A'               },
];
