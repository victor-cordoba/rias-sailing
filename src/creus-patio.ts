import * as T from 'three/webgpu'
import {texture,uv,vec3} from 'three/tsl'
import {stoneMap} from './granite.ts'
import {frame} from './creus-frontera.ts'

// Sheds, offices and cranes of the yard of Portbou, and the goods hall beside
// the station. Plans from OpenStreetMap (ODbL); heights and colours read on
// photographs, windows and doors made up.
type Height=(x:number,z:number)=>number
/** Centre, bearing of the length as a rotation over Y, length and width. */
export const sheds={
  transfer:{x:-10755.3,z:-15451.9,turn:2.301,length:300,width:25},
  works:{x:-10573.7,z:-15558,turn:-.247,length:84,width:17.5},
  canteen:{x:-10554.4,z:-15534,turn:-.1,length:45,width:15.5},
  offices:{x:-10616.6,z:-15582.5,turn:-.72,length:50,width:11},
  goods:{x:-10402.8,z:-15368.4,turn:.2467,length:129.5,width:21}
}
export const cranes=[{x:-10684,z:-15550,turn:2.301},{x:-10667,z:-15617,turn:2.301}]
const spread=(s:{x:number,z:number,turn:number,length:number,width:number})=>{
  const n=Math.max(1,Math.round(s.length/s.width)),r=s.width*.62
  return Array.from({length:n},(_,i)=>{const v=((i+.5)/n-.5)*s.length;return {x:s.x+v*Math.sin(s.turn),z:s.z+v*Math.cos(s.turn),r}})
}
export const patioPads=Object.values(sheds).flatMap(spread)

export const patio={
  /** Wagons do not stand inside the buildings. */
  clear:(x:number,z:number)=>!Object.values(sheds).some(s=>{
    const a=x-s.x,b=z-s.z,c=Math.cos(s.turn),q=Math.sin(s.turn)
    return Math.abs(a*q+b*c)<s.length/2+8&&Math.abs(a*c-b*q)<s.width/2+1.5
  }),
  build(height:Height){
    const out:{mesh:T.Object3D,x:number,z:number,reach:number}[]=[]
    const plain=(color:number,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
    const worn=(r:number,g:number,b:number)=>{const m=new T.MeshStandardNodeMaterial({roughness:.92,side:T.DoubleSide});m.colorNode=vec3(r,g,b).mul(texture(stoneMap(),uv().mul(.35)).r.mul(.4).add(.78));return m}
    const red=worn(.24,.088,.06),brick=worn(.31,.115,.07),cream=worn(.58,.48,.32),blue=plain(0x5f8fb4,.55,.2),sheet=plain(0xb9bcb8,.55,.2),white=worn(.70,.69,.65)
    const dark=plain(0x22272a,.4),trim=plain(0xd9ccab),glass=plain(0x77787a,.75),crane=plain(0xc9b27a,.7)
    const base=(s:{x:number,z:number})=>(height(s.x,s.z)||29)-.2
    const put=(f:ReturnType<typeof frame>,name:string,s:{x:number,z:number},reach:number)=>out.push({mesh:f.done(name),x:s.x,z:s.z,reach})
    { // Long hall where the goods change from one gauge to the other.
      const s=sheds.transfer,f=frame(s.x,s.z,s.turn),b=base(s),l=s.length,w=s.width
      f.gable(w,l,b+4.2,b+9,b+11.2,blue,blue,0,.7)
      for(let v=-l/2+5;v<l/2;v+=11){
        for(const q of [-1,1])f.box(sheet,.45,9,.45,q*w/2,b+4.5,v)
        for(const q of [-1,1]){const g=new T.BoxGeometry(w/2-.6,.1,1.3).rotateZ(-q*Math.atan2(2.2,w/2));f.put(g,v%33<11?white:trim,q*w/4,b+10.55,v)}
      }
      put(f,'Portbou · cambio de ancho',s,6000)
    }
    { // Workshop, red below and pale above, with skylights.
      const s=sheds.works,f=frame(s.x,s.z,s.turn),b=base(s),l=s.length,w=s.width
      f.gable(w,l,b-1,b+7,b+9.2,red,sheet)
      for(const q of [-1,1])for(let v=-l/2+4;v<l/2;v+=8){f.box(white,.14,2.4,3.6,q*(w/2+.05),b+5.2,v);if(Math.round(v)%3)f.box(dark,.16,3.6,3.2,q*(w/2+.06),b+1.8,v)}
      for(const q of [-1,1]){const g=new T.BoxGeometry(1.2,.1,l-6).rotateZ(-q*Math.atan2(2.2,w/2));f.put(g,white,q*w/4,b+8.55,0)}
      put(f,'Portbou · talleres',s,5000)
      const c=sheds.canteen,k=frame(c.x,c.z,c.turn),y=base(c)
      k.gable(c.width,c.length,y-1,y+4,y+6,white,red)
      for(const q of [-1,1])for(let v=-c.length/2+3;v<c.length/2;v+=4)k.box(dark,.12,1.4,1.3,q*(c.width/2+.04),y+2.2,v)
      put(k,'Portbou · almacén',c,4000)
    }
    { // Brick offices: three storeys of even windows between flat bays.
      const s=sheds.offices,f=frame(s.x,s.z,s.turn),b=base(s),l=s.length,w=s.width
      f.box(brick,w,12,l,0,b+5,0);f.box(brick,w+2.6,13,8,0,b+5.4,-l*.12);f.box(trim,w+.3,.35,l+.3,0,b+11.1,0)
      for(const q of [-1,1])for(let v=-l/2+2;v<l/2;v+=3.1)for(const y of [1.9,5.3,8.7])f.box(dark,.16,1.7,1.7,q*(w/2+(Math.abs(v+l*.12)<4?1.32:.03)),b+y,v)
      put(f,'Portbou · oficinas',s,5000)
    }
    { // Goods hall: two storeys of stone pilasters, flat red roof, and a
      // saw of skylights along its middle.
      const s=sheds.goods,f=frame(s.x,s.z,s.turn),b=base(s),l=s.length,w=s.width,top=12
      f.box(cream,w,top+1,l,0,b+top/2-.5,0);f.box(red,w-1,.1,l-1,0,b+top+.06,0)
      f.box(trim,w+.5,.5,l+.5,0,b+5.9,0);f.box(trim,w+.9,.55,l+.9,0,b+top-.5,0);f.box(cream,w+.1,.8,.4,0,b+top+.3,l/2);f.box(cream,w+.1,.8,.4,0,b+top+.3,-l/2)
      for(const q of [-1,1]){
        f.box(cream,.4,.8,l,q*(w/2-.2),b+top+.3,0)
        for(let v=-l/2+2.7;v<l/2;v+=5.4){
          f.box(trim,.35,top,.7,q*(w/2+.1),b+top/2,v-2.7);f.box(dark,.14,3.9,3,q*(w/2+.04),b+2.4,v)
          for(const e of [-1,0,1])f.box(dark,.14,2.3,.95,q*(w/2+.04),b+8.7,v+e*1.3)
        }
      }
      for(const v of [-l/2,l/2])for(const u of [-6.6,0,6.6]){for(const e of [-1.2,0,1.2])f.box(dark,.95,2.3,.14,u+e,b+8.7,v+Math.sign(v)*.04);f.box(dark,4,3.7,.14,u,b+2.4,v+Math.sign(v)*.04);f.box(trim,.7,top,.3,u-3.3,b+top/2,v+Math.sign(v)*.1)}
      for(let v=-l/2+6;v<l/2-6;v+=8.6){
        const g=new T.BoxGeometry(4.6,.16,7.2).rotateX(.24);f.put(g,glass,0,b+top+1.1,v);f.box(cream,4.6,1.7,.14,0,b+top+.9,v-3.5)
      }
      put(f,'Portbou · almacén de la estación',s,8000)
    }
    for(const s of cranes){ // Portal cranes astride the tracks.
      const f=frame(s.x,s.z,s.turn),b=base(s)
      for(const u of [-11,11]){for(const v of [-5,5])f.box(crane,.8,12,.8,u,b+6,v);f.box(crane,.9,1,11.5,u,b+.9,0);f.box(crane,.7,.8,11,u,b+11.6,0)}
      for(const v of [-3,3])f.box(crane,34,1.7,1,0,b+12.8,v)
      f.box(crane,5,2.4,6.4,-4,b+14.6,0);f.box(white,2.2,2.4,2.4,7,b+10.4,0)
      put(f,'Portbou · pórtico',s,4500)
    }
    return out
  }
}
