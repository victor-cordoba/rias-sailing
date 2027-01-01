import {dikeCangas} from './cangas.ts'
import type {Group} from 'three/webgpu'
import {espaldon} from './cangas-espaldon.ts'

// Working side of the harbour of Cangas, traced on the 2023 photograph of
// the Xunta (© Instituto de Estudos do Territorio. Xunta de Galicia): the
// quay behind the first arm of the dike with its row of fishermen's stores,
// and the three blue sheds at its landward end. Outlines and positions are
// measured; heights, doors and colours are a scenic reconstruction.
type Kind='box'|'pane'|'balcony'
type Site={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind)=>void
  quay:(x:number,z:number,w:number,d:number,top?:number)=>void
  slope:(color:number,x:number,z:number,width:number,thickness:number,run:number,h0:number,h1:number)=>void
}
type Area=(x:number,z:number,a:number)=>Site
type Height=(x:number,z:number)=>number

// Metres along the first arm from its shore end, and across it: negative
// towards the harbour. The stores stand on the crown of the dike.
export const dikeQuay={from:80,to:255,inner:-21,top:3.32}
export const stores={from:40,pitch:16,count:13,depth:7.6,eaves:3.9}
export const blueSheds={x:-4726.5,z:-1650,bays:3,width:12.3,length:26,eaves:5.6,ridge:7.4}

export function buildCangasQuay(area:Area,height:Height,tree:(x:number,y:number,z:number,index:number)=>void,port:Group){
  const [{a,b,length}]=dikeCangas
  const arm=area((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(a.z-b.z,b.x-a.x)),{put}=arm
  const along=(u:number)=>u-length/2
  const white=0xeeece3,concrete=0xb9b6ab,sheet=0xa9bccb,steel=0x56646a
  const doors=[0x2f5f86,0x2f5f86,0x3b7a6c,0x2f5f86,0x8a3b32,0x4d6f8f]

  // The quay fills the water between the crown and the harbour basin.
  const {from,to,inner,top}=dikeQuay
  arm.quay(along((from+to)/2),(inner-3)/2,to-from,-3-inner,top)
  for(let u=from+9;u<to;u+=22)put(steel,along(u),top+.42,inner+1.1,.5,.62,.5)

  // The continuous backing closes the light leaks between the bays. It
  // stays in the existing port batch when the seaward finish is culled.
  const {pitch,count,depth,eaves}=stores,base=top+.08
  const span=pitch*count,h=eaves+1.1
  put(0x99958b,along(stores.from+span/2),base+h/2,depth/2-.04,span,h,.32)
  port.add(espaldon(stores,base))
  for(let i=0;i<count;i++){
    const x=along(stores.from+(i+.5)*pitch),w=pitch-.5
    put(i%2?white:0xe6e3d8,x,base+eaves/2,0,w,eaves,depth)
    put(i%3?0xc9d3d6:0xbcc8cf,x,base+eaves+.14,-.25,w+.3,.22,depth+.7)
    put(0x8e979a,x,base+eaves+.02,-depth/2-.55,w+.3,.14,.2,'balcony')
    for(let j=0;j<4;j++){
      const v=x+(j-1.5)*w/4,colour=doors[(i*3+j*5+Math.floor(i/4))%doors.length]
      put(colour,v,base+1.4,-depth/2-.04,2.6,2.8,.1,'balcony')
      put(0xd8d6cb,v,base+2.92,-depth/2-.06,2.9,.2,.14,'balcony')
      if((i+j)%3===0)put(0x33454c,v+1.75,base+2.6,-depth/2-.05,.5,.5,.08,'pane')
    }
  }

  // Blue sheds: three equal bays with their ridges running north to south.
  const {x,z,bays,width,length:run,eaves:wall,ridge}=blueSheds
  const yard=area(x,z,Math.PI/2),ground=Math.max(2.4,height(x,z))
  for(let i=0;i<bays;i++){
    const v=(i-(bays-1)/2)*width
    yard.put(sheet,0,ground+wall/2-.3,v,run,wall+.6,width-.12)
    // Two leaning sheets per bay. The roof batch of the market stays as is.
    for(const side of [-1,1]){
      const low=ground+wall+.25,high=ground+ridge+.1
      yard.slope(0x8fb0cd,0,v+side*width/4,run+.5,.16,width/2+.1,side<0?low:high,side<0?high:low)
    }
    yard.put(concrete,0,ground+.45,v,run+.1,.9,width+.02)
    for(const end of [-1,1]){
      const u=end*(run/2+.05)
      // Gable in the wall colour under the roof, and one tall door.
      for(let j=0;j<4;j++)yard.put(sheet,u-end*.1,ground+wall+(ridge-wall)*(j+.5)/4,v,.2,(ridge-wall)/4+.05,width*(1-(j+.5)/4))
      yard.put([0x2f5f86,0xdcdcd2,0x2f5f86][i],u,ground+2.3,v,.14,4.4,5.2,'balcony')
      yard.put(white,u+end*.02,ground+4.62,v,.18,.22,5.6,'balcony')
    }
  }

  // Trees of the avenue between the sheds and the first houses.
  for(let i=0;i<9;i++){
    const tz=-1626-i*8.4,tx=-4755+.5*Math.sin(i*2.3),y=height(tx,tz)
    if(y>1.5)tree(tx,y,tz,i+31)
  }
}
