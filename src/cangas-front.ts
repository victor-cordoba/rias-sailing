import {noise} from './noise.ts'
import {alongDike,landing,promenadeOffset,promenadePoint,shed} from './cangas.ts'

type Height=(x:number,z:number)=>number
type Put=(colour:number,x:number,y:number,z:number,w:number,h:number,d:number,kind:'balcony'|'ashlar')=>void

// PNOA 4-3 has a narrow street between the front row and the harbour.
// Dress only the dry, uneven land below that row. The grade, granite
// facing and rail are scenery, not surveyed work or a new water mask.
export function streetSections(height:Height){
  const sections=[]
  const step=promenadeOffset(1)-promenadeOffset(0)
  const depth=6.2,face=27
  for(let i=12;i<34;i+=.5){
    let low=Infinity,high=-Infinity
    for(const u of [face-depth,face-depth*.5,face]){
      for(const shift of [-.25,0,.25]){
        const {x,z}=promenadePoint(i+shift,u)
        const y=height(x,z)
        low=Math.min(low,y)
        high=Math.max(high,y)
      }
    }
    if(!(low>1.6&&high-low<5.1))continue
    sections.push({x:face-depth*.5,z:promenadeOffset(i),base:low-.61,
      top:high+.24,span:step*.5,depth,rail:high-low>.85})
  }
  return sections
}

export function streetBase(put:Put,height:Height){
  for(const [index,{x,z,base,top,span,depth,rail}] of streetSections(height).entries()){
    const edge=x+depth/2
    put([0xece3ce,0xcfc6b6,0xd4d0c6][index%3],x,(base+top)/2,z,depth,top-base,span,'ashlar')
    put(0x635f54,edge,top-.14,z,.24,.26,span,'balcony')
    put(0xbab4a7,edge,top+.02,z,.63,.18,span,'balcony')
    // Las naves de Salgueirón ocupan el último tramo hasta el dique.
    if(!rail||z>=promenadeOffset(29))continue
    for(const y of [.63,1.11])put(0x555d59,edge,top+y,z,.094,.088,span,'balcony')
    for(const v of [-.48,0,.48])put(0x4d5351,edge,top+.59,z+v*span,.11,1.12,.11,'balcony')
  }
}

// Details use the existing close-up batch throughout. Nothing here
// contributes to the skyline approximation used by the water.
export function promenadeDetails(put:Put,i:number,z:number,top:number,first:number,covered:boolean){
  const side=i%2?1:-1
  const edge=z+side*6.78,metal=i%3?0x666664:0x475351
  put(0x837e72,8.09,top-.24,z,.28,.35,14.35,'balcony')
  put(metal,8.18,(top+first)/2,edge,.19,top-first,.18,'balcony')
  put(0x6f6759,8.16,first-.19,z,.35,.32,13.87,'balcony')
  if(covered){
    const ridge=top+.24+1.86+i%3*.49
    put(0x6f4d3b,0,ridge,z,9.12,.17,.25,'balcony')
  }else{
    put(0xddd8c6,8.07,top+.55,z,.33,.79,14.46,'balcony')
    put(metal,8.07,top+.95,z,.49,.098,14.49,'balcony')
    if(i%3!==1){
      put(0xbeb5a5,-.77,top+1.21,z-side*2.73,4.85,2.07,3.99,'balcony')
      put(0x786e62,-.77,top+2.31,z-side*2.73,5.26,.22,4.23,'balcony')
      put(0x394346,1.7,top+1.22,z-side*2.73,.12,.95,1.87,'balcony')
    }
  }
  if(i%4!==1)put(0x565b54,-3,top+(covered?2.96:1.35),z+3.1,1.53,.24,1.89,'balcony')
  if(i%5===3){
    put(metal,1.33,top+2.77,z-3.67,.105,5.17,.105,'balcony')
    for(const v of [-1,1])put(metal,1.33,top+4.89+v*.24,z-3.67+v*.44,.09,.095,1.18,'balcony')
  }
}

// Two-block shed. Vent cowls fit below the existing roof ridge. The
// loading aprons occupy only the dry space between doors and bollards.
export function marketDetails(put:Put){
  const front=shed.centre+shed.width/2
  const apron=landing.top+.18
  const zinc=0x949d9c,steel=0x50595b,grey=0x7d8483,ivory=0xd0cec1
  const pitch=(shed.ridge-shed.eaves)/(shed.width/2+.575)
  for(const n of [-4,-1,1,4]){
    const v=n*shed.pitch
    const roof=shed.ridge-9.27*pitch
    put(steel,shed.centre+9.27,roof,v,1.97,.68,2.8,'balcony')
    put(zinc,shed.centre+9.27,roof+.44,v,2.39,.25,3.13,'balcony')
    put(ivory,shed.centre+9.27,roof+.59,v,2.44,.121,3.21,'balcony')
  }
  for(let n=-5;n<=5;n++){
    const v=n*shed.pitch
    // Light over each bay and a dark reveal under the high glazing.
    put(steel,front+.44,11.58,v,.46,.28,5.77,'balcony')
    put(grey,front+.4,9.38,v,.52,.23,5.91,'balcony')
    put(steel,front+1.68,8.87,v,.76,.28,1.48,'balcony')
    put(0xd8d7b8,front+1.72,8.72,v,.63,.12,1.33,'balcony')
    for(const side of [-1,1]){
      put(steel,front+.75,6.39,v+side*2.62,.57,5.42,.17,'balcony')
    }
    if(n%2===0){
      const u=front+1.34,drain=v-3.65
      put(grey,u,8.08,drain,.26,8.72,.26,'balcony')
      put(steel,u,4.4,drain,.35,1.41,.34,'balcony')
      put(steel,u,11.71,drain,.38,.16,.39,'balcony')
    }
    // Horizontal push bars and rubber skirts on the closed shutters.
    if(n===-2||n===3)continue
    put(0x313a3a,front+.68,3.94,v,.19,.27,5.03,'balcony')
    if(n%3!==1){
      put(steel,front+.71,5.03,v,.16,.14,2.34,'balcony')
      for(const side of [-1,1])put(0x364d53,front+.69,7.52,v+side*1.05,.14,.52,1.62,'balcony')
    }
  }
  // Original stacks of reusable fish boxes on skids. Vary both height
  // and gaps. Keep the existing open doors and their clearances.
  for(const [n,vOffset,x,columns] of [[-5,1,34,3],[-2,-2.54,32,2],[1,2.16,36,4],[4,-1.86,32,3]]){
    for(let j=0;j<columns;j++){
      const v=n*shed.pitch+vOffset+1.19*j
      const row=x+j%2*.35
      const palette=[[0xb18e5c,0xcfb282],[0x397075,0x65979a],[0x8d5745,0xa8715c],[0x87918d,0xb8bdb0]]
      const [body,rim]=palette[(n+5+j*3)%palette.length]
      put(0x534534,row,apron+.14,v,1.24,.28,1.11,'balcony')
      for(let k=0;k<2+((5+n*2+j*3)%4+4)%4;k++){
        const y=apron+.47+k*.38
        put(body,row,y,v,1.07,.36,1.04,'balcony')
        put(rim,row,y+.14,v,1.17,.094,1.11,'balcony')
        put(0x3a4645,row+.55,y+.04,v,.047,.075,.36,'balcony')
      }
    }
  }
}

// The first 48 metres of the arm sit inside an 8 m terrain ramp at the
// shore tie-in. Keep the actual ground and its collision heights intact.
// Stone centres follow the dry surface; they never form a second wall.
export function abutment(height:Height){
  const stones=[]
  for(let u=-4;u<49;u+=1.52)for(let d=3.7;d<27;d+=1.35){
    const a=noise(u*3.16,d*2.8),b=noise(d*4.87,u*.89)
    const {x,z}=alongDike(0,u+.81*a,d+.97*b),y=height(x,z)
    if(y<.27||y>3.33||Math.min(height(x+1,z),height(x,z+1))<=0)continue
    stones.push({x,z,y:y-.27,a,b})
  }
  return stones
}
