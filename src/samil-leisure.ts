import {beachWidth,sandEdge} from './samil-site.ts'
import {noise} from './noise.ts'

// Pools, car parks and courts behind the promenade, read from the 2023
// orthophoto of the Xunta (© Instituto de Estudos do Territorio). Each one
// keeps its distance to the promenade of the game, which lies a little
// east of the real one. Depths, fences, masts and cars are scenery.
type Kind='tree'|'wall'|'box'|'balcony'|'pane'|'hip'|'car'|'grass'
type Point=[number,number,number]
type Site={
  put:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(colour:number,a:Point,b:Point,w:number,kind?:Kind)=>void
}
type Area=(x:number,z:number,angle:number)=>Site
type Ground=(x:number,z:number)=>number

const walk=(z:number)=>sandEdge(z)+beachWidth(z)+3.5
const turn=(z:number)=>Math.atan2(12,walk(z-6)-walk(z+6))
const paving=0xd8d2c4,water=0x58a9c9,rim=0xf2efe6,steel=0x7a8584,tarmac=0x8d8e8a

// North to south: [from, to, nearest and furthest metres from the promenade].
const pools:[number,number,number,number][]=[[3182,3290,11,36],[3406,3440,12,30],[4102,4150,15,44]]
const lots:[number,number,number,number][]=[[3600,3780,9,36],[3900,4020,9,40],[4196,4262,10,48]]
const court:[number,number,number,number]=[3795,3822,10,26]
// Tennis club and football ground beside the mouth of the Lagares.
const club={west:-4145,east:-4055,north:4365,south:4480}
const pitch={west:-4150,east:-4088,north:4492,south:4600}

/** Circles over the pools, so that no house of the 2009 flight stands in the water. */
export const samilPads=pools.flatMap(([a,b,near,far])=>{
  const n=Math.ceil((b-a)/20)
  return Array.from({length:n},(_,i)=>{const z=a+(i+.5)*(b-a)/n;return {x:walk(z)+(near+far)/2,z,r:16}})
})

/** Trees give way to water, tarmac and courts. */
export function samilOpen(x:number,z:number){
  const off=x-walk(z)
  if([...pools,...lots,court].some(([a,b,near,far])=>z>a-5&&z<b+5&&off>near-5&&off<far+4))return true
  return x>club.west-6&&x<club.east+6&&z>club.north-6&&z<pitch.south+6
}

export function samilLeisure(area:Area,height:Ground){
  for(const [from,to,near,far] of pools){
    // Follow the bend of the bay in short lengths. The long pool narrows
    // into rounded ends. The middle one is pinched at the waist.
    const count=Math.ceil((to-from)/9),step=(to-from)/count,mid=(near+far)/2
    for(let j=0;j<count;j++){
      const z=from+(j+.5)*step,{put}=area(walk(z),z,turn(z)),y=height(walk(z)+mid,z)
      const t=(j+.5)/count,round=Math.sqrt(Math.max(.2,1-(2*t-1)**4))
      const waist=to-from<40?1-.34*Math.exp(-(((t-.5)*5)**2)):1
      const wide=(far-near-5)*round*waist
      put(paving,0,y-.4,mid,step+.3,1.3,far-near+3)
      put(rim,0,y+.3,mid,step+.2,.14,wide+1.1)
      put(water,0,y+.34,mid,step+.2,.12,wide)
    }
  }
  const tints=[0xd9dbda,0x25292d,0x8e9497,0x7c2424,0x2c4a6b,0xc9c5ba,0xe9e9e4,0x4b5054]
  for(const [from,to,near,far] of lots){
    for(let z=from;z<to;z+=12){
      const {put}=area(walk(z+6),z+6,turn(z+6))
      put(tarmac,0,height(walk(z+6)+(near+far)/2,z+6)-.42,(near+far)/2,12.4,1,far-near)
    }
    for(let z=from+2;z<to-2;z+=2.7)for(let v=near+3;v<far-2;v+=11){
      const r=noise(z*1.7,v*3.1)
      if(r<.42)continue
      const x=walk(z)+v,y=height(x,z)
      area(x,z,turn(z)+Math.PI/2).put(tints[Math.floor(r*977)%tints.length],0,y+.03,0,1,1,1,'car')
    }
  }
  {
    const [from,to,near,far]=court,z=(from+to)/2,{put}=area(walk(z),z,turn(z)),y=height(walk(z)+18,z)
    put(0x5d8fc2,0,y-.35,(near+far)/2,to-from,.9,far-near)
    for(const u of [-1,1]){
      put(steel,u*(to-from)/2,y+1.9,(near+far)/2,.12,3.1,.12,'balcony')
      put(rim,u*(to-from)/2,y+3.2,(near+far)/2-.5,.1,1.05,1.8,'balcony')
    }
  }
  sports(area,height)
}

function sports(area:Area,height:Ground){
  const {put,beam}=area(0,0,0)
  const mast=(x:number,z:number,tall:number)=>{
    const y=height(x,z)
    if(y<2)return
    put(steel,x,y+tall/2,z,.3,tall,.3,'balcony')
    put(0xe6e6e0,x,y+tall+.4,z,2.4,1.1,.3,'balcony')
  }
  const level=(a:{west:number,east:number,north:number,south:number})=>
    Math.max(3,height((a.west+a.east)/2,(a.north+a.south)/2))
  const green=0x5f9a78,clay=0xb86a4c
  let y=level(club)
  // Six pairs of courts between hedges; the two by the road are clay.
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const x=club.west+15+30*i,z=club.north+18+37*j
    if(height(x,z)<2.4)continue
    put(j===2&&i<2?green:i===2?clay:green,x,y-.4,z,27,1,33)
    put(0x2f5e47,x,y+.35,z,27.6,.5,.12,'balcony')
    for(const u of [-1,1])for(const v of [-1,1]){
      put(steel,x+u*13.8,y+1.6,z+v*16.6,.1,3.2,.1,'balcony')
    }
    for(const u of [-1,1])beam(0x49705e,[x+u*13.8,y+2.1,z-16.6],[x+u*13.8,y+2.1,z+16.6],.09,'balcony')
  }
  // Long white roof of the club house on the south side of the courts.
  put(0xe7e3d8,club.east-21,y+1.7,club.south-22,42,3.4,12,'wall')
  put(0xf3f1ea,club.east-21,y+3.6,club.south-22,43.4,.5,13.4)
  for(const [x,z] of [[club.west,club.north],[club.east,club.north],[club.west+45,club.north+56],[club.west,club.south],[club.east,club.south-36]])mast(x,z,13)
  y=level(pitch)
  if(height(pitch.west+20,pitch.north+50)<2.4)return
  put(0x4f9467,(pitch.west+pitch.east)/2,y-.4,(pitch.north+pitch.south)/2,pitch.east-pitch.west,1,pitch.south-pitch.north)
  // Covered stand along the east touchline.
  const x=pitch.east+14,z=(pitch.north+pitch.south)/2,long=pitch.south-pitch.north-12
  put(0xcfc9bb,x,y+1.6,z,11,3.2,long,'wall')
  for(let k=0;k<4;k++)put(0x9c9a94,x-2.2*k+3.3,y+3.5-.75*k,z,2.2,.5,long)
  put(0xa9584a,x+1,y+7.4,z,14,.4,long+2)
  for(let v=-long/2;v<=long/2;v+=long/6)put(steel,x+7,y+3.7,z+v,.28,7.4,.28,'balcony')
  for(const u of [pitch.west,pitch.east])for(const v of [pitch.north+8,pitch.south-8])mast(u,v,18)
}
