// admin-dashboard/src/data/floors.js
export const FLOORS = [
  { id:1, key:'F1', label:'Ground Floor', color:'#2778FB', use:'Lobby · Registrar · Library' },
  { id:2, key:'F2', label:'2nd Floor',    color:'#22C55E', use:'Open Lab · CS Lab · Classrooms' },
  { id:3, key:'F3', label:'3rd Floor',    color:'#F0A840', use:'Classrooms · CS Department' },
  { id:4, key:'F4', label:'4th Floor',    color:'#7886C7', use:"Dean's Office · Faculty · Conf." },
  { id:5, key:'F5', label:'5th Floor',    color:'#A9B5DF', use:'Classrooms · Faculty Lounge' },
  { id:6, key:'F6', label:'6th Floor',    color:'#F07070', use:'Classrooms · Rooftop' },
];

export const FLOOR_ROOMS = {
  F1:['Lobby','101','102','103','104','105','Restroom','Stair A','106','Open Lab','108','Elev.','109','110'],
  F2:['201','202','203','204','205','206','Restroom','Stair A','207','208','Open Lab','Elev.','209','210'],
  F3:['301','302','303','304','305','306','Restroom','Stair A','307','Open Lab','309','Elev.','310','311'],
  F4:['401','Dean','403','404','405','406','Restroom','Stair A','407','Faculty','409','Elev.','410','411'],
  F5:['501','502','503','504','505','506','Restroom','Stair A','507','508','509','Elev.','510','511'],
  F6:['601','602','603','604','605','606','Restroom','Stair A','607','608','609','Elev.','610','611'],
};
