import {crossing,passageWidth,passageLength,sanSimon,sanAnton} from './simon-site.ts'
import {openings,radius,spring,rise,deckTop} from './simon-bridge.ts'

type Kind='arcade'|'wall'|'box'|'hip'|'balcony'|'tree'|'rock'|'facade'|'pane'|'ashlar'
type Point=[number,number,number]
type Site={
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(c:number,a:Point,b:Point,w:number,kind?:Kind)=>void
  solid:(u:number,v:number,w:number,d:number)=>void
  at:(u:number,v:number)=>{x:number,z:number}
}
type Area=(x:number,z:number,angle:number)=>Site
type Ground=(x:number,z:number)=>number

// The western landing and the bridge are scenic approximations. Register
// both before the chart, spatial index and first physics frame are built.
const landing={x:8079,z:-7024,width:34,depth:4.8}
const iron=0x374343,coping=0xc5beb0,granite=0xe7e2d7,slate=0x545753
export function registerSimon(area:Area){
  const bridge=area(crossing.x,crossing.z,crossing.angle-Math.PI/2)
  bridge.solid(0,0,passageLength,passageWidth)
  const pier=area(landing.x,landing.z,0)
  pier.solid(0,0,landing.width,landing.depth)

  return (height:Ground)=>{
    buildArcade(bridge)
    const {width,depth}=landing
    pier.put(granite,0,.11,0,width,3.8,depth,'wall')
    pier.put(coping,0,2.08,0,width+.1,.18,depth+.1)
    for(const side of [-1,1])for(let u=-15;u<=12;u+=9){
      pier.put(iron,u,2.39,side*1.76,.31,.56,.37,'balcony')
      pier.put(iron,u,2.7,side*1.76,.56,.12,.42,'balcony')
    }
    // Link the quay to the front door. Intermediate landings follow the
    // rise to the terrace, with a continuous coping on either side.
    const edge=landing.width/2,upper=gardens(area,height)
    if(upper>2.17)for(let i=0;i<28;i++){
      const u=edge+(i+.5)*1.305
      const top=2.17+(upper-2.17)*Math.floor(i/2)/13
      const foot=height(landing.x+u,landing.z)-.74
      pier.put(i%4<2?0xb7ab97:0xc6baa9,u,(foot+top)/2,0,1.31,top-foot,4.24)
      for(const sign of [-1,1]){
        pier.put(0x958d7e,u,top+.19,sign*2.07,1.31,.46,.38)
        pier.put(coping,u,top+.44,sign*2.07,1.31,.076,.44,'balcony')
      }
    }
  }
}

function buildArcade({put,beam}:Site){
  const top=deckTop+.16
  put(granite,0,0,0,1,1,1,'arcade')
  put(coping,0,deckTop+.08,0,passageLength+.15,.16,passageWidth+.22)
  for(const end of [-1,1]){
    // Short returns retain the low banks on each end of the bridge.
    for(const side of [-1,1]){
      put(granite,end*22,1.04,side*12,2.7,2.57,19.6,'wall')
      put(coping,end*22,2.38,side*12,3,.21,19.8)
      for(const z of [4.6,11.8,19.8]){
        put(slate,end*20.61,1.57,side*z,.16,.37,.36,'balcony')
      }
    }
    // Shallow stair flights bedded in the rising ground beyond the piers.
    for(let i=0;i<14;i++){
      const h=top-i*.184
      put(i%2?0xbdb7a9:coping,end*(21.3+i*.59),(h-.2)/2,0,.61,h+.2,4.4)
    }
  }
  for(const side of [-1,1]){
    const v=side*passageWidth/2
    for(const u of openings){
      // Voussoirs follow the ellipse, with a slightly deeper key stone.
      const edge=(i:number):Point=>{
        const a=Math.PI*i/19
        return [u+(radius+.124)*Math.cos(a),spring+(rise+.13)*Math.sin(a),v]
      }
      for(let k=0;k<19;k++){
        beam(k===9?0xe1d7bf:k%3?0xada794:0x948c7c,edge(k),edge(k+1),k===9?.37:.29,'balcony')
      }
    }
    for(const u of [-18,-5,5,18]){
      put(granite,u,1.92,v,1.08,4.08,.33,'wall')
      put(coping,u,.92,v,1.29,.29,.6)
      put(coping,u,top+.55,v,.57,1.12,.54)
      put(0xdeceb0,u,top+1.16,v,.73,.17,.71)
    }
    for(const y of [.21,.91,1.01])put(iron,0,top+y,v,passageLength,.067,.075,'balcony')
    for(let k=-30;k<=30;k++)put(iron,k*.69,top+.5,v,.052,1.02,.064,'balcony')
  }
}

// Bright clearings in PNOA give approximate centres. Façades, cornices,
// the bell gable and vegetation are original, unmeasured interpretations.
function gardens(area:Area,height:Ground){
  const houses=[
    [sanAnton.x+8,sanAnton.z-6,27,12,-.12,1],
    [8094,-7263,17,10,-1.26,1],
    [8147,-7153,22,10,-1.29,1],
    [8204,-7116,29,13,-1.66,2],
    [8140,-7081,21,9,-1.49,1],
    [8187,-7051,16,10,-.04,1],
    [sanSimon.x+4,sanSimon.z,34,15,-1.5,2],
    [8194,-7008,27,10,-1.38,1],
    [8143,-6961,19,10,-1.36,1]
  ]
  let terrace=0
  houses.forEach(([x,z,w,d,a,n],i)=>{
    const plot=area(x,z,a),{put}=plot
    let low=Infinity,high=0
    for(let j=-4;j<=4;j++)for(let k=-2;k<=2;k++){
      const p=plot.at(j*w/8,k*d/4),ground=height(p.x,p.z)
      low=Math.min(low,ground)
      high=Math.max(high,ground)
    }
    if(low<.3)return
    const base=high+.24,foot=low-1.4,h=n*3.26,top=base+h
    if(i===6)terrace=base
    put(granite,0,(base+foot)/2,0,w+.21,base-foot,d+.21,'wall')
    put(i%3===0?0xe5deca:0xd8d6ca,0,base+h/2,0,w,h,d,'facade',n)
    put(slate,0,top-.18,0,w+.58,.24,d+.55)
    put(coping,0,top-.03,0,w+.78,.18,d+.79)
    put([0x884d38,0x975d48,0xa16c4d][i%3],0,top+.05,0,w+1,d*.24,d+1,'hip')
    for(const side of [-1,1]){
      put(coping,0,base+.16,side*d/2,w+.4,.33,.41)
      for(const end of [-1,1]){
        put(0xbeb7a6,end*(w/2-.17),base+h/2,side*d/2,.54,h,.26,'balcony')
      }
      put(0x465451,0,base+1.18,side*(d/2+.03),1.69,2.36,.18)
      put(granite,0,base+2.5,side*(d/2+.15),2.5,.31,.48,'balcony')
    }
    if(i===5){
      // Chapel ridge with a recessed bell and slender cross.
      const u=-w/2+.2
      for(const side of [-1,1])put(coping,u,top+1.9,side*1.14,.61,4.1,.58)
      put(coping,u,top+3.91,0,.72,.52,3.12)
      put(0x70563c,u,top+3.19,0,.75,.82,.87)
      put(iron,u,top+4.85,0,.14,1.45,.14)
      put(iron,u,top+5.03,0,.17,.14,1.14)
    }else if(i%2===0){
      put(0xbcb7a8,w*.22,top+d*.2,-.74,1.1,d*.24,.75)
      put(slate,w*.22,top+d*.324,-.74,1.23,.19,.92)
    }
  })

  const {put}=area(0,0,0)
  let seed=5087
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const colour=[0xc2ccb5,0xa2baa9,0xf1e6bd,0xb0bda6,0xd6d9b4]
  function clear(x:number,z:number){
    if(Math.abs(z+7024)<6&&x<8135)return false
    if(Math.abs(x-crossing.x)<39&&Math.abs(z-crossing.z)<44)return false
    return !houses.some(([u,v,w,d,a])=>{
      const dx=x-u,dz=z-v,c=Math.cos(a),s=Math.sin(a)
      return Math.abs(dx*c-dz*s)<w/2+3&&Math.abs(dx*s+dz*c)<d/2+3
    })
  }
  // Leave open lawns between the two principal lines of trees.
  for(let j=0;j<67;j++)for(let i=0;i<31;i++){
    const x=8040+(i+random())*7.6,z=-7380+(j+random())*7.6
    const ground=height(x,z)
    if(ground<1.54||!clear(x,z))continue
    const lawn=x>8131&&x<8197&&z> -7160&&z< -6940
    if(random()<(lawn?.84:.27))continue
    const tall=random()<.14,h=(tall?14:6)+random()*8,w=tall?4.4:6+random()*7
    put(0x574d3f,x,ground+h*.19,z,.39,h*.51,.4,'balcony')
    put(colour[(i+3*j)%colour.length],x,ground+h*.61,z,w,h*.81,w,'tree')
    if(!tall){
      const side=i%2?1:-1
      put(colour[(j+1)%colour.length],x+w*.29*side,ground+h*.48,z-w*.16,w*.76,h*.6,w*.88,'tree')
    }
  }
  // Dark understorey and windswept low scrub along the western edge.
  // Keep both landings and the sightline through the arches free.
  for(let j=0;j<114;j++)for(let i=0;i<50;i++){
    const x=8040+(i+random())*4.65,z=-7380+(j+random())*4.3
    const y=height(x,z)
    if(y<.69||y>4.9||!clear(x,z))continue
    const h=1.1+random()*2.7,w=h*1.21+random()*4
    put(colour[(i+2*j)%colour.length],x,y+h*.27,z,w,h,w*.86,'tree')
  }
  // Thin outcrops landward of the shared coast. Wave contact remains on
  // the existing terrain, without a second invisible belt in the water.
  for(let j=0;j<128;j++)for(let i=0;i<62;i++){
    const x=8040+(i+random())*3.8,z=-7380+(j+random())*3.8
    const ground=height(x,z)
    if(ground<.59||ground>1.52||!clear(x,z)||random()<.53)continue
    const span=1.24+random()*1.7
    put(random()<.4?0x746e60:0x615d53,x,ground-.19,z,span,.68+random(),span*.7,'rock')
  }
  return terrace
}
