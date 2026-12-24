// Abrigo de Canido on its real outline: breakwater in two arms, slip, sea
// wall and the sailing club on the esplanade. Heights, rails, lamps and the
// boats at their moorings are scenic, not port records.
import {elbow,head,root,moleWidth,moleTop,slip,seaWall} from './canido-site.ts'

type Kind='ashlar'|'hip'|'pane'|'house'|'fitting'|'rock'|'hull'|'box'
type Site={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind)=>void
  solid:(x:number,z:number,w:number,d:number)=>void
  quay:(x:number,z:number,w:number,d:number,y?:number)=>void
  facing:(w:number,z:number,top:number)=>void
  slope:(color:number,x:number,z:number,width:number,thickness:number,run:number,h0:number,h1:number)=>void
  at:(x:number,z:number)=>{x:number,z:number}
}
type Area=(x:number,z:number,a:number,floating?:boolean)=>Site
const run=(a:{x:number,z:number},b:{x:number,z:number})=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2,
  length:Math.hypot(b.x-a.x,b.z-a.z),angle:Math.atan2(a.z-b.z,b.x-a.x)})

// Small craft on moorings east of the breakwater, read on the photograph:
// x, z, heading and length.
export const canidoMoorings:[number,number,number,number][]=[
  [-5958,5452,.4,5.2],[-5946,5476,.7,4.6],[-5931,5441,.2,6.1],[-5922,5492,.9,4.8],[-5915,5463,.5,5.4],
  [-5899,5437,.3,6.4],[-5893,5481,.8,4.6],[-5884,5508,.6,5],[-5872,5455,.1,5.8],[-5861,5489,.7,4.7],
  [-5848,5428,.4,6.2],[-5840,5470,.9,5.1],[-5826,5446,.2,4.8],[-5813,5484,.6,5.6],[-5797,5459,.5,4.9],
  [-5990,5478,1.2,4.6],[-5978,5510,.9,5],[-5996,5522,1.5,4.4]
]

export function buildCanido(area:Area){
  const granite=0xb9b2a2,concrete=0x9f9a8e,white=0xf3f1e8,steel=0x56646a
  let seed=5490
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const half=moleWidth/2,top=moleTop
  // Each arm overlaps the elbow, so the corner is solid stone.
  const arms=[run({x:elbow.x-3.4,z:elbow.z+3.9},head),run(root,{x:elbow.x-2.6,z:elbow.z-4.3})]
  arms.forEach((r,n)=>{
    const arm=area(r.x,r.z,r.angle)
    arm.quay(0,0,r.length,moleWidth,top)
    arm.facing(r.length,-half,top)
    area(r.x,r.z,r.angle+Math.PI).facing(r.length,-half,top)
    // Parapet against the swell and a low berthing ledge on the inside.
    arm.put(granite,0,top+.85,-half+.6,r.length,1.7,1.2,'ashlar')
    arm.put(0x8f8b80,0,top+1.74,-half+.6,r.length+.2,.12,1.4)
    arm.put(0x77756c,0,.55,half+1.1,r.length-(n?9:6),2.5,2.2)
    for(let u=-r.length/2+4;u<r.length/2-2;u+=7.5)arm.put(0x2f3537,u,top+.34,half-.9,.36,.5,.36)
    // Armour stone on the seaward face, darker and wet towards the foot.
    arm.solid(0,-half-3.7,r.length+5,7.4)
    arm.solid(0,half+1.1,r.length-(n?9:6),2.4)
    for(let i=0;i<4;i++)for(let u=-r.length/2-2;u<r.length/2+3;u+=1.5+rnd()){
      const size=1.3+1.3*rnd()*rnd()+.35*i
      arm.put(i===3?[0x3a3d36,0x4a4a41][Math.floor(2*rnd())]:i===2?[0x5f5b50,0x6f6a5c,0x55524a][Math.floor(3*rnd())]:
        [0x9a9384,0x857f72,0xa8a092,0x7a7468][Math.floor(4*rnd())],u+rnd(),2.7-.95*i+.5*rnd(),-half-.9-1.25*i-.7*rnd(),
        size*(.8+.5*rnd()),.9+.8*rnd(),size*(.7+.5*rnd()),'rock')
    }
  })
  // Round head with its light, and three lamps along the deck.
  const tip=area(head.x,head.z,arms[0].angle)
  for(let i=0;i<9;i++){
    const a=-Math.PI/2+i*Math.PI/8,r=half+1.6+rnd()
    for(let k=0;k<3;k++)tip.put([0xa8a092,0x8e8778,0x6f6a5c][k],(r+1.2*k)*Math.cos(a)+1+rnd(),2.3-1.1*k+.5*rnd(),(r+1.2*k)*Math.sin(a)+rnd(),1.6+rnd(),1+.8*rnd(),1.5+rnd(),'rock')
  }
  tip.solid(3.5,0,17,moleWidth+17)
  tip.put(white,-1.5,top+1.6,-half+2.6,.8,3.2,.8)
  tip.put(0x2f7d4f,-1.5,top+3.5,-half+2.6,1,.6,1)
  tip.put(0xe8f3e4,-1.5,top+4,-half+2.6,.36,.4,.36,'fitting')
  arms.forEach(r=>{
    const arm=area(r.x,r.z,r.angle)
    for(const u of [-r.length/4,r.length/4]){
      arm.put(steel,u,top+3.1,-half+1.9,.13,6.2,.13,'fitting')
      arm.put(0xdad6c4,u,top+6.2,-half+2.3,.3,.14,.9,'fitting')
    }
  })
  // Inner quay under the esplanade, between the root and the slip.
  const inner=run({x:root.x+5,z:root.z-1},{x:slip.x-slip.width/2,z:slip.top-2})
  const wharf=area(inner.x,inner.z,inner.angle)
  wharf.quay(0,3,inner.length+1,8,top-.1)
  wharf.facing(inner.length+1,-1,top-.1)
  // Concrete slip, dipping north into the basin, with its side kerbs.
  const ramp=area(slip.x,(slip.toe+slip.top)/2,0)
  const length=slip.top-slip.toe
  ramp.slope(concrete,0,0,slip.width,.5,length,-1.3,top-.15)
  for(const k of [-1,1])ramp.slope(0x8f8b80,k*(slip.width/2+.25),0,.5,1.1,length,-1.3,top-.05)
  ramp.put(0x7a776d,0,top-2.2,length/2+2.5,slip.width+1,4,5)
  ramp.solid(0,3,slip.width+2,30)
  // Sea wall towards the beach, with its railing.
  for(let i=0;i+1<seaWall.length;i++){
    const [ax,az]=seaWall[i],[bx,bz]=seaWall[i+1]
    const r=run({x:ax,z:az},{x:bx,z:bz}),wall=area(r.x,r.z,r.angle)
    wall.quay(0,1.6,r.length+.6,3.2,top-.3)
    wall.facing(r.length+.6,0,top-.3)
    wall.put(white,0,top+.75,.5,r.length,.07,.07,'fitting')
    for(let u=-r.length/2;u<=r.length/2;u+=2.4)wall.put(white,u,top+.25,.5,.07,1.05,.07,'fitting')
  }
  // Club and sailing school: white, flat roofed, with a terrace over the
  // boat store whose doors open towards the slip.
  const club=area(-5984,5584,.1)
  club.put(white,0,top+3.3,0,22,6.6,13,'house')
  club.put(0xdcd9cf,0,top+6.75,0,22.6,.3,13.6)
  club.put(white,-14,top+1.7,1.5,10,3.4,10,'house')
  club.put(0xdcd9cf,-14,top+3.5,1.5,10.5,.2,10.5)
  club.put(0x27343a,3,top+1.5,-6.56,7,2.6,.12,'pane')
  for(const u of [-7,-3,5.5,8.5])club.put(0x2d4652,u,top+4.9,-6.56,2.4,1.5,.12,'pane')
  for(let u=-19;u<=-9;u+=2)club.put(0xcfd3d1,u,top+4.1,-3.5,.06,1,.06,'fitting')
  club.put(0xcfd3d1,-14,top+4.6,-3.5,10,.06,.06,'fitting')
  // Dinghies and trailers parked beside the slip.
  for(let i=0;i<7;i++){
    const boat=area(-5975+4.3*i+rnd(),5569+1.5*rnd(),.2+.5*rnd())
    boat.put([white,0xdde5e5,0xc23b2e,0x2c5a84,white,0xe9c23a,white][i],0,top+.72,0,1.6,.6,4.3,'hull')
    boat.put(0x3d4244,0,top+.24,0,1.3,.12,3.4)
  }
  // Open boats at their moorings: they swing to a buoy and stop a hull.
  for(const [x,z,a,size] of canidoMoorings){
    const boat=area(x,z,a,true),beam=size*.36
    boat.solid(0,0,beam,size)
    boat.put([white,white,0xdde5e5,0x2f6f8f,0xc8d1cd,0xb23a30][Math.floor(6*rnd())],0,.28,0,beam,.95,size,'hull')
    boat.put(0x8d7a61,0,.66,.1*size,beam*.74,.07,size*.5)
    if(size>5.3){
      boat.put(white,0,.95,-.08*size,beam*.62,.62,size*.26)
      boat.put(0x23424a,0,1.02,-.08*size,beam*.64,.24,size*.2,'pane')
    }else boat.put(0x2b2f31,0,.78,.47*size,.34,.7,.3)
    const buoy=area(x,z,a,true).at(0,-size/2-2.2)
    area(buoy.x,buoy.z,0,true).put(0xe2572c,0,.22,0,.55,.5,.55,'fitting')
  }
}
