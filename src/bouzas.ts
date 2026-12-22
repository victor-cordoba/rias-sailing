import * as T from 'three/webgpu'
import {carrier,terminal,bouzasPoint} from './bouzas-site.ts'
import {stations} from './ro-ro.ts'
import type {Sections} from './hull-contact.ts'

type Kind='box'|'balcony'|'wall'|'pane'|'pad'|'shutter'|'carrier'|'car'|'gable'
type Point=[number,number,number]
type Site={
  put:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind)=>void
  beam:(c:number,a:Point,b:Point,w:number,kind?:Kind)=>void
  at:(x:number,z:number)=>{x:number,z:number}
  solid:(x:number,z:number,w:number,d:number,sections?:Sections)=>void
}
type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
type Ground=(x:number,z:number)=>number
const enamel=0xe3e3d7,iron=0x455558,grey=0x899090,navy=0x245166
const amber=0xd69b3c,rubber=0x2a3030,pale=0xd3d6ce,red=0xa74630
const bays=47
// Fairlead centre in ship coordinates and bollard offset in berth pitches.
export const fairleads=[[-68,14.68,-11],[-63,15,-6],[76,15.74,-3],[81,15.68,1],[85,15.63,2]] as const

// Fixed apron. Cars, light poles, sheds and crew shelter are illustrative.
// The vehicle batch uses one low-poly body per tint even through binoculars.
function apron(site:Site,height:Ground){
  const {put,at,solid}=site
  const {length:w,depth:d,top}=terminal
  solid(0,d/2,w,d)
  const bay=w/bays
  for(let j=0;j<bays;j++){
    const u=-w/2+bay*(j+.5)
    put(j%3?0xbdbbb3:0xb4b3ac,u,(top-2.5)/2,d/2,bay,top+2.5,d,'wall')
    put(0x9b9990,u,top+.03,d/2,bay,.082,d+.06)
    put(0xc9c7b9,u,top+.08,.63,bay,.24,1.32)
    put(0x5e645e,u-bay/2,3.01,-.029,.097,5.18,.077,'balcony')
    put(rubber,u,2.95,-.32,2.12,4,.76,'pad')
    solid(u,-.32,2.12,.76)
    put(amber,u,top+.52,1.44,.72,.73,.75,'balcony')
    put(amber,u,top+.88,1.42,1.03,.18,.88,'balcony')
    put(j%2?0xedca68:0x44433e,u,top+.09,-.054,bay,.32,.12,'balcony')
    if(j%4===0){
      for(const side of [-1,1])put(amber,u+3+side*.38,3.65,-.17,.08,4.63,.08,'balcony')
      for(let i=0;i<14;i++)put(amber,u+3,1.6+i*.31,-.17,.79,.05,.066,'balcony')
    }
  }
  // Separate parking courts leave longitudinal lanes and a turning area
  // beside the ramp. Car positions and colours do not consume the city seed.
  let seed=1949
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const paint=[0xe9ebe7,0x899595,0xcdd2d1,0xfafbf7,0x4d5a62,0x366585,0x99332a,0xd6d8d2]
  for(const end of [-395,-272,85,214,335])for(const z of [15,20.5,31.8]){
    put(0xd9d3bb,end+45,top+.079,z+2.52,91,.018,.145,'balcony')
    for(let j=0;j<35;j++){
      if(random()<.12)continue
      const colour=paint[Math.floor(random()*paint.length)]
      put(colour,end+j*2.59,top+.075,z,1,1,1,'car')
    }
  }
  for(let j=0;j<8;j++){
    const u=-419+j*118,h=28+j%3*2,z=8.6
    put(grey,u,top+h/2,z,.51,h,.51)
    put(iron,u,top+h,z,5.13,.45,2.45)
    for(let k=-2;k<=2;k++){
      put(pale,u+k,top+h+.51,z-.96,.8,.8,.67,'balcony')
      put(0x434b49,u+k,top+h+.51,z-1.31,.7,.64,.05,'balcony')
    }
  }
  // Set each roof above the highest sampled corner and bury the base.
  for(const [x,z,w,d,h] of [[-333,152,141,57,12],[-111,256,94,55,18],[94,106,94,48,13]]){
    let low=Infinity,high=0
    for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++){
      const p=at(x+i*w/12,z+j*d/6),y=height(p.x,p.z)
      low=Math.min(low,y);high=Math.max(high,y)
    }
    if(low<1.25)continue
    const foot=low-1,ridge=high+h
    put(0xb6b9b4,x,(foot+ridge)/2,z,w,ridge-foot,d)
    put(0x75868d,x,ridge,z,w+1.2,d*.064,d+1,'gable')
    put(navy,x,ridge-.85,z-d/2,w+.23,1.1,.21)
    for(let u=-w/2+7;u<=w/2-5;u+=12){
      put(iron,x+u,high+3.29,z-d/2-.12,7.65,7,.35)
      put(grey,x+u,high+3.18,z-d/2-.32,7,6.42,.16,'shutter')
    }
  }
}

// The entire ship, including its windows, ramp, lifeboats and ventilators,
// rises as one unit. A ship's plan view only needs a single static hull.
function vessel(site:Site){
  const {put,solid,beam}=site
  solid(0,0,31.1,182,stations.map(([z,w])=>[z,w,0]))
  put(0xffffff,0,0,0,1,1,1,'carrier')
  for(const side of [-1,1]){
    const x=side*15.81
    // Roll-up service doors and the line of louvres in the deck casing.
    for(const z of [-54,-41,-28,-15,26,39,52,65]){
      put(0x516167,x,25.67,z,.22,1.26,7.82)
      for(let k=0;k<4;k++)put(0xbfc5bf,x+side*.12,25.13+k*.346,z,.15,.108,7.87,'balcony')
    }
    for(const z of [-28,17,53]){
      put(0x1e3a44,x,7.66,z,.17,5.71,8.1)
      put(0x647477,x+side*.1,7.54,z,.09,5.2,7.5,'shutter')
      put(amber,x+side*.18,4.96,z,.093,.14,7.58,'balcony')
    }
    // Thin vertical seams in the pale upper hull.
    for(let j=0;j<=19;j++){
      const z=-46+j*6.21
      put(0xc5c6bc,x,19.52,z,.1,15.48,.067,'balcony')
    }
    for(const [z,w] of fairleads){
      put(rubber,w*side,9.5,z,.42,1.39,2.84,'balcony')
    }
    put(iron,side*15.19,29.73,9,.09,.087,145,'balcony')
    for(let i=0;i<48;i++)put(grey,side*15.19,29.19,-62+i*3.04,.082,1.1,.088,'balcony')
    // Hawse pockets follow the curved bow. The stock and flukes
    // project barely beyond the shell, with their own dark recess.
    const bow=(z:number,y:number):Point=>[side*(9.48+(z+81.61)*.63+(y-5.33)*.37),y,z]
    for(let i=0;i<15;i++){
      const lip=(k:number)=>bow(-81.61+.89*Math.cos(k*Math.PI*2/15),7.65+.61*Math.sin(k*Math.PI*2/15))
      beam(iron,lip(i),lip(i+1),.17,'balcony')
      beam(0x17232c,lip(i),bow(-81.61,7.65),.23,'balcony')
    }
    beam(grey,bow(-81.61,5.33),bow(-81.61,7.81),.62)
    for(const delta of [-1,1]){
      beam(iron,bow(-81.61,5.33),bow(-81.61+delta*1.24,5.93),.48)
      beam(iron,bow(-81.61+delta*1.24,5.93),bow(-81.61+delta*1.37,6.73),.42)
    }
    for(const z of [-53,49]){
      const x=side*(z<0?14.76:15.63)
      for(let i=0;i<9;i++)put(pale,x,.58+i*.34,z,i%3===0?.44:.23,.085,i%3===0?.8:.43,'balcony')
    }
    // Bridge wing, glazing with narrow mullions and a lookout rail.
    put(pale,side*13.4,32.93,-58,6.5,.62,9.55)
    put(iron,side*16.4,33.93,-58,.19,1.44,9.47)
    put(0xaab7bb,side*11.1,34.52,-58,.19,2.04,10.6,'pane')
    for(let k=0;k<=5;k++)put(enamel,side*11.24,34.5,-63.12+2.05*k,.14,2.15,.12,'balcony')
    // Enclosed lifeboat between the two davits.
    put(0xbe4b23,side*13.65,29.83,34,2.76,1.47,8.24)
    put(0xea6927,side*13.65,30.69,34,2.45,.76,6.43)
    put(0x384947,side*14.9,30.64,34,.11,.51,4.86,'balcony')
    for(const z of [31.7,36.4]){
      beam(grey,[side*11,28.52,z],[side*11.1,32.53,z],.49)
      beam(grey,[side*11,32.5,z],[side*14,32.18,z],.43)
      beam(iron,[side*13.7,32.18,z],[side*13.7,30.94,z],.061,'balcony')
    }
    for(const z of [-29,-22,-15,6,13,20,58,65]){
      put(pale,side*11,29.91,z,4.58,2.52,4.08)
      put(grey,side*11,31.18,z,4.74,.27,4.35)
    }
  }
  put(enamel,0,30.91,-56,20,4.66,16.6)
  put(pale,0,33.45,-58,22.13,2.31,10.5)
  put(0x90a1a9,0,34.5,-63.27,21.87,2.03,.3,'pane')
  for(let j=-6;j<=6;j++)put(enamel,j*1.76,34.51,-63.48,.16,2.15,.18,'balcony')
  put(enamel,0,35.71,-58,23.55,.32,11.96)
  put(iron,0,35.91,-58,23.58,.08,12.03)
  // Two radars and the forward post stand clear of the wheelhouse roof.
  for(const x of [-5,5]){
    put(pale,x,37.11,-58,.54,2.4,.56)
    put(enamel,x,38.46,-58,1.71,1.34,1.77)
  }
  put(grey,0,40.5,-58,.65,9.7,.62)
  for(const y of [39.6,42.4,44.8])put(grey,0,y,-58,6-.46*(y-39),.23,.36)
  put(pale,0,31.43,-81,.31,5.94,.29)
  put(pale,0,33.6,-81,3.2,.15,.22)
  // Exhaust casing and twin stacks. Folded aft ramp with steel ribs.
  put(red,0,32.46,49,10,8.7,11.65)
  put(enamel,0,33.36,49,10.02,.91,11.68)
  put(iron,0,36.63,49,10.16,1.71,11.86)
  for(const x of [-2.16,2.16])put(rubber,x,37.57,49,2.61,2.44,3.2)
  put(iron,0,15.45,91.13,17.3,22.31,.53)
  put(0x637479,0,15.45,91.43,16.81,21.68,.16)
  for(let j=-4;j<=4;j++)put(amber,j*1.87,15.42,91.64,.26,21.66,.3,'balcony')
  for(let j=0;j<5;j++)put(iron,0,5.8+4.9*j,91.78,17.32,.29,.25,'balcony')
}

export function buildBouzas(area:Area,height:Ground,port:T.Group){
  apron(area(terminal.x,terminal.z,terminal.angle),height)
  const ship=area(carrier.x,carrier.z,carrier.angle,true)
  vessel(ship)
  const leads=fairleads.map(([z,w,k])=>({hole:ship.at(-w-.19,z),post:bouzasPoint(k*terminal.length/bays,1.44)}))
  return moorings(port,leads)
}

type Mark={x:number,z:number}

// Visual sag between fixed and tidal ends, not a mooring-force solver.
// One indexed mesh. Only a change of tide rewrites the tube vertices.
function moorings(port:T.Group,leads:{hole:Mark,post:Mark}[]){
  const rings=13,sides=6
  const p=new T.BufferAttribute(new Float32Array(leads.length*rings*sides*3),3)
  const g=new T.BufferGeometry(),idx:number[]=[]
  g.setAttribute('position',p)
  for(let i=0;i<leads.length;i++)for(let j=0;j<rings-1;j++)for(let k=0;k<sides;k++){
    const o=(i*rings+j)*sides,a=o+k,b=o+(k+1)%sides
    idx.push(a,b,a+sides,b,b+sides,a+sides)
  }
  g.setIndex(idx)
  const lines=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb6b199,roughness:.91}))
  lines.name='Bouzas · largos y esprines'
  port.add(lines)
  let last=NaN
  return (x:number,z:number,zoom:boolean,level:number)=>{
    lines.visible=Math.hypot(x-carrier.x,z-carrier.z)<(zoom?1500:580)
    if(level===last)return
    last=level
    let k=0
    for(const {hole,post} of leads){
      const dx=post.x-hole.x,dz=post.z-hole.z,d=Math.hypot(dx,dz)
      const top=9.5+level,dy=terminal.top+.6-top
      for(let j=0;j<rings;j++){
        const t=j/(rings-1),sag=d*.062*t*(1-t),y=top+dy*t-sag
        for(let i=0;i<sides;i++){
          const a=2*Math.PI*i/sides,offset=.068*Math.cos(a)/d
          p.setXYZ(k++,hole.x+dx*t+dz*offset,y+.068*Math.sin(a),hole.z+dz*t-dx*offset)
        }
      }
    }
    p.needsUpdate=true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
}
