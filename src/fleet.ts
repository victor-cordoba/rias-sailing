// Original game approximations. Hull length excludes bowsprits and rudder.
// Turn, heel and drag coefficients are simulated, not certified polars.
export const fleet={
  j80:{
    name:'J/80',kind:'Regata',length:8,beam:2.51,draft:1.49,wheel:false,
    cap:9.5,gain:5,coast:7,leeway:4,boomStop:63,turn:6,maxTurn:24,yawTime:.48,
    heel:.29,maxHeel:28,rollTime:1.2,arm:2.6,radius:1.35
  },
  oceanis:{
    name:'Oceanis 34.1',kind:'Crucero',length:9.96,beam:3.57,draft:2,wheel:true,
    cap:8.4,gain:9.7,coast:12.5,leeway:4.6,boomStop:88,turn:4.3,maxTurn:17,yawTime:.88,
    heel:.21,maxHeel:23,rollTime:1.86,arm:3.14,radius:1.84
  },
  cat16:{
    name:'Cat 16',kind:'Doble trapecio',length:5.05,beam:2.41,draft:.555,wheel:false,
    cap:19,gain:3.35,coast:4.4,leeway:0,boomStop:58,turn:8,maxTurn:32,yawTime:.34,
    heel:0,maxHeel:30,rollTime:.6,arm:2.32,radius:.205
  },
  ilca:{
    name:'ILCA 7',kind:'Vela ligera',length:4.23,beam:1.37,draft:.79,wheel:false,
    cap:10.5,gain:2.15,coast:4,leeway:0,boomStop:88,turn:12.4,maxTurn:39,yawTime:.23,
    heel:.42,maxHeel:36,rollTime:.53,arm:1.39,radius:.73
  }
} as const
export type BoatId=keyof typeof fleet
export function boatId(value:string|null):BoatId {
  return value==='oceanis'||value==='ilca'||value==='cat16'?value:'j80'
}

// A positive tiller command points the stick to starboard, turning the bow
// to port. Turning a wheel clockwise instead turns the bow to starboard.
export const steeringSign=(id:BoatId)=>fleet[id].wheel?-1:1
export function wheelDelta(previous:number,next:number){
  return Math.atan2(Math.sin(next-previous),Math.cos(next-previous))
}
