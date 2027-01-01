import type {Area,Zone} from './zone.ts'
import {packed} from './bateas-data.ts'
import {packed as packedMuros} from './muros-bateas-data.ts'

// Every mussel raft of the rías of Pontevedra, Arousa and Muros, where the 2023
// orthophoto shows it. The layout of that flight only: not an aquaculture
// register, and never a chart to sail by.
export type Raft={x:number,z:number,angle:number,length:number,width:number,tone:number}

const unpack=(text:string,west:number,north:number):Raft[]=>{
  const bytes=Uint8Array.from(atob(text.replace(/\s/g,'')),c=>c.charCodeAt(0))
  return Array.from({length:bytes.length/6},(_,i)=>{
    const [a,b,c,d,turn,shape]=bytes.subarray(6*i,6*i+6)
    return {x:a*256+b+west,z:c*256+d+north,angle:turn*Math.PI/180,
      length:18+(shape>>4),width:14+3.5*(shape>>2&3),tone:shape&3}
  })
}
export const northRafts:Raft[]=[...unpack(packed,-30208,-51712),...unpack(packedMuros,-34304,-68096)]

// Weathered timber, red paint, new planks and sun-bleached grey.
const slats=[0x7c766b,0x85564e,0xa39274,0x96938a],beams=[0x56504a,0x66413b,0x7f735e,0x6d6a64]
const floats=[0x3b3832,0x4a2f2b,0x54493a,0x55544f]

function raft(area:Area,{x,z,angle,length,width,tone}:Raft){
  const bed=area(x,z,angle,true),side=.38*width
  bed.solid(0,0,width,length)
  // Three boxes carry as far as a raft can be told from the water. Those
  // with «balcony» drop out at about a mile: there are 2 700 of them.
  for(const u of [-side,0,side])bed.put(floats[tone],u,.1,0,2.2,1.4,.72*length)
  for(const u of [-side,0,side])bed.put(beams[tone],u,.98,0,.7,.34,length,'balcony')
  const rows=Math.round(length/3)
  for(let n=0;n<=rows;n++)bed.put((n%3?slats:beams)[tone],0,1.24,(n/rows-.5)*(length-.6),width,.2,.4,'balcony')
  for(const u of [-.48,.48])bed.put(beams[tone],u*width,1.44,0,.34,.28,length,'balcony')
}

// A zone for each square of 4800 m, three cells of port.ts, so that the
// boat never pays for a whole ría at once. The reach, doubled by the
// binoculars, stops short of Vigo: the hills of O Morrazo hide them anyway.
const side=4800
const squares=new Map<string,Raft[]>()
for(const r of northRafts){
  const key=Math.floor(r.x/side)+','+Math.floor(r.z/side)
  if(!squares.has(key))squares.set(key,[])
  squares.get(key)!.push(r)
}
export const bateas:Zone[]=[...squares].map(([key,rafts])=>{
  const [i,j]=key.split(',').map(Number)
  return {
    name:'Bateas '+key,x:(i+.5)*side,z:(j+.5)*side,reach:6000,
    starts:[],beacons:[],landmarks:[],patches:[],pads:[],
    works:(area,height)=>{for(const r of rafts)if(height(r.x,r.z)===0)raft(area,r)}
  }
})
