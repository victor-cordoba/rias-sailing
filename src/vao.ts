import {noise} from './noise.ts'
import {vaoEdge,vaoWidth} from './vao-site.ts'
import {districtFooting} from './district-footing.ts'

type Ground=(x:number,z:number)=>number
type Kind='box'|'pane'|'house'|'hip'|'ashlar'|'balcony'|'grass'|'tree'
type Point=[number,number,number]
type Area=(x:number,z:number,angle:number)=>{
  put:(tint:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(tint:number,a:Point,b:Point,width:number,kind?:Kind)=>void
  slope:(c:number,u:number,v:number,w:number,h:number,length:number,start:number,end:number)=>void
}
type Plot=ReturnType<Area>
const timber=0xbc9972,shade=0x7b644e,white=0xe9e3d0,blue=0x37788b
const back=(x:number)=>vaoEdge(x)+vaoWidth(x)

// Short raised paths through the dune openings. No steps on the water
// side. Each deck starts below sand and is supported by paired stakes.
function walk(area:Area,height:Ground,x:number){
  const z=back(x)
  const {put,beam,slope}=area(x,z,0)
  const stake=(v:number)=>height(x,z+v)+(v===-42||v===30?-.06:.29)
  const half=x===-5360?1.43:1.07
  for(let v=-42;v<30;v+=6){
    const a=stake(v),b=stake(v+6)
    slope(timber,0,v+3,half*2,.17,6.02,a,b)
    for(let i=0;i<6;i++){
      const t=(i+.5)/6
      put(shade,0,a+(b-a)*t+.083,v+t*6,half*2,.012,.03,'balcony')
    }
    for(const side of [-1,1]){
      const u=side*half
      slope(shade,u,v+3,.14,.22,6.02,a,b)
      if(v===-42||v===24)continue
      for(const k of [0,3]){
        const y=k===0?a:(a+b)/2
        put(timber,u,y+.19,v+k,.14,1.76,.14)
      }
      beam(shade,[u,a+.73,v],[u,b+.73,v+6],.041,'balcony')
      if(v===18)put(timber,u,b+.19,24,.14,1.76,.14)
    }
  }
}

// A seasonal beach hut with timber shutters, shade and a pair of
// inverted boards in the rack. Illustrative, not a real business.
function hut({put,beam}:Plot,y:number,tone:number){
  for(const x of [-4,0,4])for(const z of [-3.6,-.4,2.4]){
    put(shade,x,y-.69,z,.22,1.71,.22)
    if(z<0)put(white,x,y+1.46,z,.17,3,.17)
  }
  put(timber,0,y,-.59,9.36,.27,7.13)
  put(white,0,y+1.54,.92,8.53,2.97,3.77)
  put(tone,0,y+.77,-.98,8.61,1.18,.15)
  for(let i=-3;i<=3;i++){
    const x=i*1.14
    put(0x304c52,x,y+1.91,-1,1.03,.94,.17,'pane')
    put(shade,x,y+2.46,-1.17,1.04,.13,.53)
    for(const u of [-.39,-.13,.13,.39])put(white,x+u,y+.78,-1.063,.032,1.09,.027,'balcony')
  }
  put(timber,0,y+1.37,-1.18,8.71,.12,.73)
  put(tone,0,y+3.12,.89,9.34,.22,4.4)
  put(white,0,y+3.28,.89,9.47,.13,4.53)
  for(let i=-5;i<=5;i++)put(i%2?white:tone,i*.8,y+2.93,-2.63,.8,.13,3.2)
  for(const side of [-1,1]){
    const u=side*2.81
    beam(white,[u,y+.14,-3.4],[u,y+1.88,-3.4],.14,'balcony')
    for(let i=0;i<2;i++)put(shade,u,y+.81+i*.61,-3.4,.127,.112,1.14,'balcony')
  }
  for(let j=0;j<2;j++){
    const v=y+.95+.61*j
    put(j?0xcca954:white,0,v,-3.31,6.17,.17,.76)
    for(const side of [-1,1]){
      put(white,side*3.23,v+.032,-3.31,.33,.142,.52)
      put(tone,side*3.5,v+.077,-3.31,.22,.101,.34)
    }
    put(tone,0,v+.088,-3.31,5.8,.019,.107,'balcony')
    put(shade,2.39,v+.236,-3.31,.23,.29,.06,'balcony')
  }
}

// Approximate groves behind the light strip on tile 4-4. Keep paths
// open, omit houses on slopes and put grasses on the dry dune only.
const groves=[
  [-5460,5421,108,91],[-5561,5318,46,54],[-5276,5342,68,67],
  [-5178,5393,46,58],[-5196,5168,43,34],[-5004,5112,52,58],[-5018,5462,61,66]
]
export function buildVao(area:Area,height:Ground){
  for(const x of [-5494,-5360,-5226])walk(area,height,x)
  for(const x of [-5464,-5340,-5197]){
    const z=back(x)-34
    hut(area(x,z,x===-5464?.12:.28),height(x,z)+.54,x===-5197?0xaa503f:blue)
  }
  const sand=area(0,0,0)
  for(let i=0;i<136;i++){
    const x=-5548+i*3.51,z=back(x)-16+noise(i,22)*13
    if(Math.abs(Math.sin((x+5360)*Math.PI/134))<.14||noise(i*.47,17)<.17)continue
    const scale=.76+noise(x,z)*.58
    for(let j=0;j<4;j++){
      const u=x+noise(i,j)*2.63,v=z+noise(j,i)*7.13
      const h=height(u,v)
      if(h<3.6)continue
      sand.put(j%2?0xa59556:0x888447,u,h,v,scale*1.94,scale,scale*1.67,'grass')
    }
  }
  for(const [cx,cz,w,d] of groves){
    for(let i=0;i<w*d/77;i++){
      const a=i*2.39996,r=Math.sqrt(i*77/(w*d))
      const x=cx+w*Math.cos(a)*r,z=cz+d*Math.sin(a)*r
      if(z<back(x)+38)continue
      const h=height(x,z)
      if(h<2.65)continue
      const size=7.3+noise(x/7,z/8)*11,lean=size*.12
      const {put,beam}=area(x,z,noise(x,z)*2.7)
      beam(0x6d5847,[0,h-.8,0],[lean,h+size*.73,.53],.35)
      put(0x779478,lean,h+.72*size,0,size*.86,size*.56,size*.73,'tree')
      put(0x869275,lean-2,h+.6*size,.43,size*.64,size*.51,size*.68,'tree')
    }
  }
  // The sheltered side has low thickets and occasional gaps between
  // the taller trees. Leave the centre line of each access open.
  for(let j=0;j<80;j++){
    const x=-5560+6.52*j,z=back(x)+18+noise(j,11)*24
    if(Math.abs(Math.sin((x+5360)*Math.PI/134))<.19||noise(j*.4,1)<.33)continue
    const h=height(x,z)
    const r=3.24+noise(x,z)*6.94
    if(h>2.9)sand.put(0x989971,x,h+.28*r,z,1.38*r,r*.94,r*.91,'tree')
  }
  // Low posts and a sagging rope protect the openings in the dune.
  let last=-Infinity
  for(let x=-5530;x< -5130;x+=5){
    const a=Math.sin((x+5360)*Math.PI/134),b=Math.sin((x+5365)*Math.PI/134)
    if(Math.min(Math.abs(a),Math.abs(b))<.145||Math.sign(a)!==Math.sign(b))continue
    const left=back(x)-22,right=back(x+5)-22
    const h=height(x,left),next=height(x+5,right)
    if(h<2.85||next<2.85)continue
    if(last!==x)sand.put(shade,x,h+.29,left,.14,1.33,.14,'balcony')
    sand.put(shade,x+5,next+.29,right,.14,1.33,.14,'balcony')
    last=x+5
    const middle:Point=[x+2.5,(h+next)*.5+.52,(left+right)*.5]
    sand.beam(timber,[x,h+.86,left],middle,.049,'balcony')
    sand.beam(timber,middle,[x+5,next+.86,right],.049,'balcony')
  }
  for(let i=0;i<21;i++){
    const x=-5510+i*29,z=back(x)+84+noise(i,3)*116,h=height(x,z)
    if(noise(i,26)<.43)continue
    if(groves.some(([a,b,w,d])=>Math.hypot((x-a)/(w+9),(z-b)/(d+9))<1))continue
    const angle=.26+noise(i,15)*.34,w=11+noise(x,z)*9
    const floors=noise(i,32)<.34?1:2,top=floors*(3.17+.23*noise(x,z))
    const foot=districtFooting(height,x,z,angle,w,12,h,top)
    if(foot===undefined)continue
    const {put}=area(x,z,angle)
    put(0xb29d82,0,(foot+h)/2,0,w+.3,h-foot+.2,12.3,'ashlar')
    put(i%4?white:0xcebc91,0,h+top*.5,0,w,top,12,'house',floors)
    if(noise(i,19)<.24){
      put(0xd8d3c3,0,h+top,0,w+.6,.36,12.58)
      put(white,w*.22,h+top+.68,2.16,w*.38,1.27,5.86)
    }else{
      put(i%3?0x995d47:0x736a60,0,h+top-.13,0,w+.7,1.96,12.7,'hip')
      put(white,w*.23,h+top+.99,0,.91,2.84,.91)
    }
  }
}
