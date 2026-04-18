// admin-dashboard/src/data/media.js
export const MEDIA_CLIPS = [
  { id:'c1', name:'lobby_intro_v2.mp4',    dur:'00:45', size:'12.4 MB', track:'VIDEO'   },
  { id:'c2', name:'welcome_screen.mp4',    dur:'00:15', size:'4.2 MB',  track:'VIDEO'   },
  { id:'c3', name:'floor3_walkthrough.mp4',dur:'01:12', size:'38.1 MB', track:'VIDEO'   },
  { id:'c4', name:'idle_animation.mp4',    dur:'00:24', size:'8.7 MB',  track:'VIDEO'   },
  { id:'c5', name:'directory_map.mp4',     dur:'00:42', size:'15.3 MB', track:'VIDEO'   },
  { id:'c6', name:'emergency_notice.mp4',  dur:'00:20', size:'5.1 MB',  track:'VIDEO'   },
  { id:'c7', name:'campus_tour.mp4',       dur:'02:36', size:'94.2 MB', track:'VIDEO'   },
  { id:'a1', name:'background_music.mp3',  dur:'05:12', size:'7.8 MB',  track:'AUDIO'   },
  { id:'a2', name:'ambient.mp3',           dur:'00:42', size:'1.2 MB',  track:'AUDIO'   },
  { id:'o1', name:'logo_watermark.png',    dur:'—',     size:'0.3 MB',  track:'OVERLAY' },
  { id:'o2', name:'floor3_label.svg',      dur:'—',     size:'0.04 MB', track:'OVERLAY' },
];

export const TIMELINE_TRACKS = [
  {
    id:'VIDEO', label:'VIDEO', height:38,
    clips:[
      { name:'lobby_intro',   width:150, color:'var(--fs-indigo)'      },
      { name:'welcome',       width:50,  color:'var(--fs-shadow-blue)' },
      { name:'floor3_walk',   width:240, color:'var(--fs-indigo)'      },
      { name:'idle',          width:80,  color:'var(--fs-shadow-blue)' },
      { name:'directory_map', width:140, color:'var(--fs-indigo)'      },
      { name:'emergency',     width:65,  color:'var(--fs-shadow-blue)' },
      { name:'campus_tour',   width:520, color:'var(--fs-indigo)'      },
    ],
  },
  {
    id:'AUDIO', label:'AUDIO', height:28,
    clips:[
      { name:'background_music.mp3', width:1048, color:'rgba(120,134,199,0.4)' },
      { name:'ambient.mp3',          width:140,  color:'rgba(39,120,251,0.35)' },
    ],
  },
  {
    id:'OVERLAY', label:'OVERLAY', height:28,
    clips:[
      { name:'',              width:50,  color:'transparent'            },
      { name:'logo_watermark',width:200, color:'rgba(240,168,64,0.35)'  },
      { name:'',              width:300, color:'transparent'            },
      { name:'floor3_label',  width:150, color:'rgba(240,112,112,0.35)' },
    ],
  },
];
