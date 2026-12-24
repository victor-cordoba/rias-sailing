import {lagaresBank,lagaresBridge as bridge} from './lagares-site.ts'
import {noise} from './noise.ts'

// Road bridge, quay of the football ground and rock armour at the mouth
// of the Lagares, placed on the 2023 orthophoto of the Xunta (© Instituto
// de Estudos do Territorio). Piers, rails, lamps and cars are scenery.
type Kind='wall'|'box'|'balcony'|'car'|'rock'
type Point=[number,number,number]
type Site={
  put:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind)=>void
  beam:(colour:number,a:Point,b:Point,w:number,kind?:Kind)=>void
  solid:(x:number,z:number,w:number,d:number)=>void
}
type Area=(x:number,z:number,angle:number)=>Site
type Ground=(x:number,z:number)=>number
const concrete=0xb9b5a9,pale=0xd9d5c9,tarmac=0x6f716f,steel=0x7a8584,stone=0x9c978b

/** Circles that keep the houses of the 2009 flight off the bridge. */
export const lagaresPads=[-22,0,22].map(u=>({x:bridge.x+u,z:bridge.z,r:13}))

// The collision outline exists from the start, wherever the first frame is.
export function registerLagares(area:Area){
  const {solid}=area(bridge.x,bridge.z,0)
  solid(0,0,bridge.length,bridge.width)
  for(const u of bridge.piers)solid(u,0,1.2,bridge.width-1.2)
  return (height:Ground)=>{
    span(area(bridge.x,bridge.z,0),height)
    banks(area,height)
  }
}

function span({put,beam}:Site,height:Ground){
  const {length,width,deck,depth}=bridge,half=length/2,side=width/2
  put(concrete,0,deck-depth/2,0,length,depth,width)
  put(tarmac,0,deck+.03,0,length+.2,.08,width-4.2)
  for(const v of [-1,1]){
    put(pale,0,deck+.1,v*(side-1.05),length+.2,.2,2.1)
    put(pale,0,deck-depth/2,v*side,length,depth+.12,.16)
    // Rail with a post every two metres and three lamps on the sea side.
    for(let u=-half;u<=half+.1;u+=2)put(steel,u,deck+.72,v*(side-.12),.09,1.06,.09,'balcony')
    for(const y of [.62,1.2])put(steel,0,deck+y,v*(side-.12),length,.07,.07,'balcony')
  }
  for(const u of [-12,0,12]){
    put(steel,u,deck+3.6,-side+.5,.16,7,.16,'balcony')
    beam(steel,[u,deck+7,-side+.5],[u,deck+7.3,-side+2.3],.12,'balcony')
    put(0xe9e7dc,u,deck+7.25,-side+2.5,.42,.14,.8,'balcony')
  }
  // Two rows of piers and the abutments. Their position is assumed.
  for(const u of bridge.piers){
    put(0xa6a297,u,(deck-depth-3)/2,0,.95,deck-depth+3,width-1.6)
    put(concrete,u,deck-depth-.25,0,1.5,.5,width-.6)
  }
  for(const u of [-1,1]){
    put(stone,u*(half+.6),(deck-3)/2-.1,0,2.6,deck+3,width+2.4,'wall')
    // The road comes down to both banks on a short embankment.
    for(let k=0;k<3;k++){
      const x=u*(half+5.4+7*k),ground=height(bridge.x+x,bridge.z),top=deck-.05-.22*k
      if(ground>top-.3)break
      put(stone,x,(top-3)/2,0,7.1,top+3,width+1.6-.5*k,'wall')
      put(tarmac,x,top+.03,0,7.1,.08,width-4.2)
      for(const v of [-1,1])put(pale,x,top+.1,v*(side-1.05),7.1,.2,2.1)
    }
  }
  const tints=[0xd9dbda,0x25292d,0x7c2424,0x2c4a6b]
  ;[[-9,-1.9,0],[6,2,1],[14,-2.1,2]].forEach(([u,v,k])=>put(tints[k],u,deck+.1,v,1,1,1,'car'))
}

function banks(area:Area,height:Ground){
  // Wall of the football ground along the east bank, with rock at its foot.
  const x=-4151.6,{put}=area(0,0,0)
  for(let z=4496;z<4604;z+=12)put(stone,x,1.4,z+6,1.6,7.6,12.2,'wall')
  put(pale,x,5.3,4550,1.9,.22,108.4)
  const tints=[0x746f62,0x8c857b,0x59534c,0x6a665c,0x80796c]
  const rock=(px:number,pz:number,y:number,seed:number)=>{
    const r=noise(seed*1.31,pz*.37),t=noise(px*.53,seed*2.7),size=.8+1.1*r
    area(px,pz,Math.PI*2*t).put(tints[Math.floor(r*89)%5],0,y+.1+.25*t,0,size*(1.1+.5*t),size*.7,size,'rock')
  }
  for(let z=4494;z<4606;z+=1.5)for(let row=0;row<2;row++){
    rock(x-1.3-1.5*row-.8*noise(z,9.1+row),z+noise(row,z)-.5,.55-.5*row,z+row*7)
  }
  // Armour under the road of the west bank and on the point by the sea.
  for(const [x0,z0,x1,z1] of [[-4226,4528,-4190,4604],[-4262,4500,-4232,4524]]){
    const n=Math.round(Math.hypot(x1-x0,z1-z0)/1.5)
    for(let i=0;i<=n;i++)for(let row=0;row<3;row++){
      const t=i/n,pz=z0+(z1-z0)*t+noise(row,i)-.5
      let px=x0+(x1-x0)*t
      // Slide each stone to its row above the edge of the water.
      for(let k=0;k<40&&lagaresBank(px,pz)>.3+1.7*row;k++)px+=.5
      for(let k=0;k<40&&lagaresBank(px,pz)<-.2+1.7*row;k++)px-=.5
      px+=noise(i,row)-.5
      rock(px,pz,height(px,pz),i+row*31)
    }
  }
}
