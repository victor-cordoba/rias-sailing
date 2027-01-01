import * as T from 'three/webgpu'
import {kit} from './formentera.ts'
import {coveKit} from './poniente.ts'
import {boathouses,grossa,serra} from './tramuntana-site.ts'

// What tells each cove of the north apart: the ring of boathouses of Es
// Portitxol and its neighbours, the concrete hotel never finished over Cala
// d’en Serra, and the ruined lighthouse of Punta Grossa. Doors, gaps in the
// walls and heights are scenery.
export function tramuntana(scene:T.Scene,height:(x:number,z:number)=>number,sky:T.Color){
  const cove=coveKit(scene,height,sky),{pads,skyline,plain,dark,rubble,site}=cove
  cove.rows(boathouses)
  {
    const k=kit(),bare=plain(0xa39c90,.95),stain=plain(0x857e73,1),storey=3.1
    for(const [n,{x,z,w,d,floors}] of serra.entries()){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>height(x+a*w/2,z+b*d/2)||0),g=Math.max(...corners)-.6,low=Math.min(...corners)-1.5
      const box=(m:T.Material,a:number,y0:number,y1:number,b:number,p:number,q:number)=>k.add(new T.BoxGeometry(p,y1-y0,q),m,x+a,(y0+y1)/2,z+b)
      const nx=Math.max(2,Math.round(w/5.2)),nz=Math.max(2,Math.round(d/5.2))
      box(stain,0,low,g+.1,0,w-.4,d-.4)
      for(let f=0;f<floors;f++){
        const y=g+f*storey
        box(bare,0,y,y+.28,0,w+.8,d+.8);box(bare,0,y+storey-.02,y+storey+.26,0,w+.8,d+.8)
        for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)if(i===0||j===0||i===nx||j===nz||(i+j)%2)box(bare,(i/nx-.5)*(w-.5),y+.2,y+storey,(j/nz-.5)*(d-.5),.38,.38)
        // Partitions behind the open fronts, and some bays already walled.
        const long=w>d
        box(stain,0,y+.2,y+storey,0,long?w-1:.25,long?.25:d-1)
        for(let i=1;i<(long?nx:nz);i++){const t=(i/(long?nx:nz)-.5)*((long?w:d)-.5);long?box(bare,t,y+.2,y+storey,0,.2,d-1.6):box(bare,0,y+.2,y+storey,t,w-1.6,.2)}
        for(let i=0;i<(long?nx:nz);i++)if((i*5+f*3+n)%4===0){
          const count=long?nx:nz,t=((i+.5)/count-.5)*((long?w:d)-.5),s=(i+f)%2?1:-1,size=(long?w:d)/count
          long?box(stain,t,y+.2,y+storey*.55,s*(d/2-.3),size,.2):box(stain,s*(w/2-.3),y+.2,y+storey*.55,t,.2,size)
        }
      }
      pads.push({x,z,r:Math.min(w,d)/2+3},...(w>d?[-1,1].map(s=>({x:x+s*w*.33,z,r:d/2+3})):[-1,1].map(s=>({x,z:z+s*d*.33,r:w/2+3}))))
      if(floors>1)skyline.push({x,z,top:g+floors*storey,radius:Math.min(w,d)/2,color:0xa39c90})
    }
    site(k.done('Hotel abandonado de Cala d’en Serra'),serra[0].x,serra[0].z,5000)
  }
  {
    const k=kit(),{x,z,turn,side:l,height:h}=grossa,c=Math.cos(turn),s=Math.sin(turn),ground=height(x,z)||0
    const wall=(u:number,v:number,w:number,d:number,top:number)=>{
      const px=x+c*u+s*v,pz=z-s*u+c*v
      k.add(new T.BoxGeometry(w,top+1.6,d),rubble,px,ground+top/2-.8,pz,turn)
    }
    // Each wall in pieces of uneven height, with the gaps of its windows.
    for(const e of [-1,1])for(let i=0;i<5;i++){
      const t=(i-2)*l/5,a=h*(.62+.38*Math.abs(Math.sin(i*2.3+e))),low=i===1||i===3
      wall(t,e*l/2,l/5+.02,.6,low?h*.28:a);wall(e*l/2,t,.6,l/5+.02,low?h*.3:a*.93)
    }
    for(const t of [-l/6,l/6])wall(t,0,.45,l-.6,h*.55)
    k.add(new T.CylinderGeometry(1.9,2.1,h*.8,20,1,true),rubble,x,ground+h*.4-.4,z)
    k.add(new T.CylinderGeometry(1.5,1.5,.1,20),dark,x,ground+h*.75,z)
    pads.push({x,z,r:l*.75});skyline.push({x,z,top:ground+h,radius:l/2,color:0xb9a079})
    site(k.done('Faro viejo de Punta Grossa'),x,z,5000)
  }
  return {pads,skyline,update:cove.update}
}
