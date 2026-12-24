import {tower,span,nearSpan,torallaSand,islandRamp,shoreRamp,crossingDepth,crossingMid} from './toralla-site.ts'
import {districtFooting} from './district-footing.ts'
import {noise} from './noise.ts'

type Kind='wall'|'box'|'balcony'|'hip'|'tree'|'rock'|'house'|'gallery'|'pane'|'ashlar'
type Point=[number,number,number]
type Site={
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(c:number,a:Point,b:Point,w:number,kind?:Kind)=>void
  slope:(c:number,x:number,z:number,width:number,thickness:number,run:number,h0:number,h1:number)=>void
  solid:(u:number,v:number,w:number,d:number)=>void
  at:(u:number,v:number)=>{x:number,z:number}
}
type Area=(x:number,z:number,angle:number)=>Site
type Ground=(x:number,z:number)=>number
const pale=0xdddcd2,stone=0xb9b4a8,steel=0x808484,shade=0x536165

// Put the skyline and the complete collision outline into the world at
// construction, independently of where the first frame is rendered.
export function registerToralla(area:Area){
  const plot=area(tower.x,tower.z,tower.angle)
  const road=area(span.x,span.z,span.angle)
  road.solid(0,crossingMid,span.width,crossingDepth)
  towerBody(plot)
  jetty(area(pier.x,pier.z,0))
  return (height:Ground)=>{
    terraces(plot)
    viaduct(road,height)
    gardens(area,height)
  }
}

const podium=7.88,first=podium+3.55,levels=22,storey=2.87
const roof=first+levels*storey
function towerBody({put}:Site){
  put(stone,0,4.44,0,49,6.88,25)
  put(pale,0,podium,0,49.4,.28,25.4)
  put(shade,0,(first+podium)/2,0,28,first-podium,11)
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++)put(stone,i*8.86,podium+1.8,side*7.41,.63,3.63,1.06)
    // Two glazed wings with a recessed vertical joint. Separate concrete
    // returns interrupt the floor bands at either end of the slab.
    put(0xd6d5c9,side*10.82,(first+roof)/2,0,21.23,roof-first,14.87,'gallery',levels)
    put(0xbca58c,side*21.84,(first+roof)/2,0,.95,roof-first+.4,15.5)
    put(0xc9c7bc,side*22.32,(first+roof)/2,1.45,.16,roof-first+.4,8.86)
    put(0x736f69,side*22.37,(first+roof)/2,-3.41,.16,roof-first,.68)
    put(0xa4a49e,side*22.42,(first+roof)/2,-5.3,.21,roof-first,2.65)
  }
  put(0x666762,0,(first+roof)/2,.31,.44,roof-first,14.16)
  put(0xe6e0d6,0,roof+.14,0,44.87,.56,18.27)
  put(0xc4bfb2,0,roof+1.46,-1.24,16.37,2.4,8.69)
  put(pale,-2.6,roof+2.9,-.1,7.12,.86,6.16)
  put(steel,-4,roof+5.2,1,.19,4.2,.18)
  for(let j=0;j<=levels;j++)put(pale,0,first+storey*j,0,44.1,.285,18.02)
}

// Concrete jetty of the east shore with its landing across the end, where
// the 2023 orthophoto shows it. Level, piles and rail are scenery.
const pier={x:-5842,z:4667,length:86,head:24}
function jetty({put,solid}:Site){
  const top=3.3,half=pier.length/2
  solid(0,0,pier.length,3.2)
  solid(half-1.6,pier.head/2-1.6,3.2,pier.head)
  put(0xc3beb1,0,top-.25,0,pier.length,.5,3.2)
  put(0xc3beb1,half-1.6,top-.25,pier.head/2-1.6,3.2,.5,pier.head)
  for(let u=-half+4;u<half;u+=8)for(const v of [-1.1,1.1])put(0x8f8d84,u,top/2-1.6,v,.55,top+2.2,.55,'wall')
  for(let v=4;v<pier.head;v+=7)put(0x8f8d84,half-1.6,top/2-1.6,v,.55,top+2.2,.55,'wall')
  for(let u=-half;u<=half-3.2;u+=2.4)put(steel,u,top+.5,-1.5,.07,1,.07,'balcony')
  for(const y of [.55,1])put(steel,-1.6,top+y,-1.5,pier.length-3.2,.06,.06,'balcony')
  // Ladder and two bollards on the landing.
  for(const v of [3,pier.head-4])put(0x3c4144,half-.6,top+.22,v,.34,.44,.34,'balcony')
  for(const u of [-.25,.25])put(steel,half+.08,top-1.5,pier.head/2+u,.06,3.6,.06,'balcony')
}

// Pines stand in one grove between the tower and the bridge. West of it
// lie the lawn, the road and the gardens of the houses.
const pines:[number,number][]=[[-5905,4640],[-5888,4740],[-5898,4832],[-5968,4842],[-6032,4812],[-6022,4742],[-5962,4662]]
function inGrove(x:number,z:number){
  let inside=false
  for(let i=0,j=pines.length-1;i<pines.length;j=i++){
    const [ax,az]=pines[i],[bx,bz]=pines[j]
    if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside
  }
  return inside
}

function terraces({put}:Site){
  for(const side of [-1,1]){
    for(let j=0;j<levels;j++){
      const y=first+storey*j
      put(0x7f817a,0,y-.21,side*8.04,44.11,.17,1.7,'balcony')
      put(0x8b9798,0,y+.55,side*8.85,44,.67,.078,'pane')
      put(pale,0,y+1.03,side*8.86,44.1,.092,.122,'balcony')
      for(let i=-3;i<=3;i++){
        const u=i*6.24
        put(0xe0ded3,u,y+1.41,side*8.08,.168,2.66,1.19,'balcony')
        const fabric=noise(i*3.1+7,j*.8+side)
        if(fabric<.72||i===0)continue
        put(fabric>.91?0x986245:0xb9afa0,u-2.72,y+2.39,side*8.28,4.85,.21,1.45,'balcony')
      }
    }
    // The exposed service ends have recessed vents and floor joints.
    for(let j=0;j<levels;j++){
      const y=first+storey*j
      put(0x776e64,side*22.41,y,-1.02,.08,.056,13.04,'balcony')
      put(0x4f5b5a,side*22.47,y+1.52,-3.47,.088,1.54,.565,'balcony')
      put(stone,side*22.5,y+.71,-3.47,.17,.092,.73,'balcony')
    }
    put(stone,0,podium+.41,side*12.42,49,.73,.39)
  }
}

// A continuous low viaduct. Keep the thinner rail, lamp and joint pieces
// in the close-detail group. All measurements below are illustrative.
function viaduct({put,beam,at,slope}:Site,height:Ground){
  const half=span.length/2,count=20,bay=span.length/count
  const level=5.93
  put(stone,0,level-.41,0,span.width,.81,span.length,'wall')
  put(0x5b6161,0,level+.038,0,6.35,.077,span.length)
  for(const s of [-1,1]){
    put(0xc8c4b9,s*3.86,level+.092,0,1.38,.18,span.length)
    put(pale,s*4.43,level+.27,0,.26,.38,span.length)
    for(const y of [.7,1.13])put(steel,s*4.42,level+y,0,.097,.087,span.length)
    for(const u of [1.09,3.18])put(0x777971,s*u,level-1.17,0,.75,.77,span.length,'wall')
    for(let i=0;i<=count*5;i++){
      const v=-half+i*bay/5
      put(steel,s*4.42,level+.758,v,.088,.846,.112,'balcony')
      if(s<0||i%10!==5)continue
      put(steel,3.68,level+2.48,v,.129,4.89,.129,'balcony')
      beam(steel,[3.68,level+4.82,v],[2.86,level+5.08,v],.113,'balcony')
      put(shade,2.71,level+5.05,v,.54,.17,.35,'balcony')
    }
  }
  for(let i=1;i<count;i++){
    const v=-half+bay*i
    put(0x5d6161,0,level-.35,v,span.width+.016,.733,.093,'balcony')
    put(stone,0,level-1.79,v,8.01,.64,1.64,'wall')
    for(const s of [-1,1]){
      const x=s*2.43
      put(0xc2bcae,x,.67,v,1.21,6.47,1.47,'wall')
      put(0x8f9187,x,-.6,v,1.98,3.32,2.25,'wall')
      beam(stone,[x,level-3.54,v],[s*3.49,level-2.03,v],.68)
    }
  }
  for(const end of [-1,1]){
    put(0xc3bfb3,0,1.17,(half-3.5)*end,span.width,7.93,7.01,'wall')
    // The mainland is lower. Use a longer sloped slab with retaining
    // walls and a small overlap at the estimated centre of the landing.
    const run=end<0?islandRamp:shoreRamp,z=end*(half+run/2)
    const p=at(0,end*(half+run)),land=height(p.x,p.z)-.19
    const ramp=(c:number,x:number,w:number,t:number,rise:number)=>{
      const start=level+rise,finish=land+rise
      slope(c,x,z,w,t,run+.22,end>0?start:finish,end>0?finish:start)
    }
    ramp(stone,0,span.width,.67,-.35)
    ramp(0x5b6161,0,6.35,.08,.038)
    for(const s of [-1,1]){
      ramp(pale,s*4.42,.24,.42,.21)
      ramp(steel,s*4.42,.1,.084,1.12)
      for(let j=0;j<run;j+=3){
        const y=level+(land-level)*j/run,v=end*(half+j)
        put(steel,s*4.42,y+.738,v,.089,.81,.11,'balcony')
        const wall=y-.47
        put(stone,s*4.06,(wall-1)/2,v+end*1.5,.64,wall+1,3.01,'wall')
      }
    }
  }
}

function gardens(area:Area,height:Ground){
  const land=area(0,0,0)
  const houses:{x:number,z:number}[]=[]
  for(let x=-6344;x< -5844;x+=13)for(let z=4450;z<5000;z+=13){
    const a=x+8*noise(x/3,z),b=z+7*noise(x,z/3),h=height(a,b)
    if(h<.35||torallaSand(a,b,h)>.04||nearSpan({x:a,z:b},14))continue
    if(h<1.87){
      const r=2.13+5.7*noise(a,b)
      land.put(0xb8afa0,a,h-.21,b,r,r*.45,r*.87,'rock')
      if(r<5||b>4890)continue
      const u=a-4*noise(a,b),v=b+5*noise(b,a),root=height(u,v)
      if(root>.27&&root<1.62)land.put(0x918a7d,u,root-.11,v,r*.65,r*.29,r*.96,'rock')
      continue
    }
    if(Math.abs(a-tower.x)<31&&Math.abs(b-tower.z)<24||
      houses.some(p=>Math.abs(p.x-a)<12&&Math.abs(p.z-b)<10))continue
    if(!inGrove(a,b))continue
    const tall=5.8+10.9*noise(z*.15,x*.17)
    const grove=noise(a/29,b/29)
    if(grove<.16)continue
    // High, wind-pruned crowns at the edge of the grove. The trunk and
    // fork take their root from the same triangle as the foliage.
    if(grove>.67&&h>2.2){
      const base=tall*.54,lean=tall*.108
      const {beam,put}=area(a,b,noise(b,a)*1.1)
      beam(0x705d4b,[0,h-.7,0],[lean,h+base+.75,-.67],.45)
      for(const s of [-1,1]){
        beam(0x695849,[lean*.62,h+base*.68,-.41],[lean+s*2,h+base+.7,s],.25)
        put(s===1?0x8a9c82:0x758a75,lean+s*2,h+base+tall*(.1+s*.063),s,
          tall*.94,tall*.58,tall*.96,'tree')
      }
      continue
    }
    for(let k=0;k<2;k++){
      const u=a+noise(k,x)*5,v=b+noise(z,k)*6,root=height(u,v)
      if(root<1.7||torallaSand(u,v,root)>.07)continue
      const y=tall*(.45+.64*noise(u,v))
      land.put(k===1?0xd1cba5:0xa8b7a6,u,root+.37*y,v,y*.92,y,y*.94,'tree')
    }
  }
}
