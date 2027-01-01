import * as T from 'three/webgpu'
import {kit} from './formentera.ts'
import {coveKit} from './poniente.ts'
import {beaches,boathouses,grossa,loose,serra,slips} from './tramuntana-site.ts'
import {slipOf} from './poniente.ts'
import {flats,terraced} from './tramuntana-hotels.ts'
import {resortGeometry,type Plan} from './antoni.ts'
import {homesMaterial} from './homes.ts'
import {fleetGeometry} from './hull.ts'
import {dice,person,type People} from './beach-people.ts'

// What tells each cove of the north apart: the ring of boathouses of Es
// Portitxol and its neighbours, the concrete hotel never finished over Cala
// d’en Serra, the hotels in terraces of Port de Sant Miquel, the boats on
// their rails and the ruined lighthouse of Punta Grossa. Doors, gaps in the
// walls and balconies are scenery.
export function tramuntana(scene:T.Scene,height:(x:number,z:number)=>number,sky:T.Color,people:People){
  const cove=coveKit(scene,height,sky),{pads,skyline,plain,lime,worn,grey,old,clay,dark,rubble,site}=cove
  cove.rows(boathouses)
  for(const b of beaches)people.beach(b)
  const roll=dice(61)
  for(const p of loose)people.add(person(p.posture,p.x,p.z,p.turn,roll,'top' in p?p.top:0,'top' in p))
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
  {
    // Each floor steps back over the one below: glass, party walls, parapet.
    const glass=plain(0x46565a,.35),k=kit(),storey=3
    for(const {name,y,step,floors} of terraced){
      const tiled=name==='Galeón'
      floors.forEach(({p,f},n)=>{
        const low=y+n*storey
        k.prism(p,n?low:low-17,low+storey,lime);k.prism(p,low+storey,low+storey+.06,tiled?clay:worn)
        for(const [ax,az,ex,ez,terrace] of f){
          // A front that is the wall itself has balconies proud of it.
          const deep=terrace?step:1.7,l=Math.hypot(ex-ax,ez-az),mx=(ax+ex)/2,mz=(az+ez)/2,ux=(ex-ax)/l,uz=(ez-az)/l,turn=Math.atan2(uz,-ux),ox=uz,oz=-ux
          const put=(m:T.Material,u:number,out:number,y0:number,w:number,h:number,d:number)=>k.add(new T.BoxGeometry(w,h,d),m,mx+ux*u+ox*out,low+y0+h/2,mz+uz*u+oz*out,turn)
          put(glass,0,.05,.1,l-.5,2.2,.14);put(lime,0,.1,2.3,l,.7,.3)
          if(!terrace)put(lime,0,deep/2,-.2,l,.22,deep)
          put(lime,0,deep-.1,0,l,.95,.16)
          const bays=Math.max(1,Math.round(l/3.7))
          for(let i=0;i<=bays;i++){const u=(i/bays-.5)*(l-.2);put(lime,u,deep/2,0,.2,2.75,deep-.1);if(i<bays)put(lime,u+l/bays/2,.13,.1,.3,2.2,.12)}
        }
      })
      const {p}=floors.at(-1)!,cx=p.reduce((a,q)=>a+q[0],0)/p.length,cz=p.reduce((a,q)=>a+q[1],0)/p.length,r=Math.sqrt(floors[0].p.length)*6
      skyline.push({x:cx,z:cz,top:y+floors.length*storey,radius:r,color:0xf1eee6})
    }
    site(k.done('Hoteles de Port de Sant Miquel'),2728,-17900,7000)
  }
  {
    const k=kit(),hull=fleetGeometry().clone(),paints=[plain(0xf1efe8,.5),plain(0x2f6d8f,.5),plain(0xe8e4d8,.5)]
    hull.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*hull.getAttribute('position').count),2))
    for(const [n,[x,z,turn]] of slips.entries()){
      const c=Math.cos(turn),s=Math.sin(turn),y=Math.max(.9,height(x,z)||0),run=slipOf(height,x,z,turn)||12,long=Math.hypot(run+1,y+.2),fall=Math.atan2(y+.2,run+1)
      const put=(g:T.BufferGeometry,m:T.Material,u:number,t:number,up:number)=>{const v=t*(run+1);k.add(g.rotateX(fall),m,x+c*u+s*v,y+.25-t*(y+.2)+up,z-s*u+c*v,turn)}
      for(const u of [-.55,.55])put(new T.BoxGeometry(.13,.15,long),old,u,.5,0)
      for(let i=0,q=Math.round(long/.8);i<q;i++)put(new T.BoxGeometry(1.8,.1,.16),i%3?old:grey,0,(i+.5)/q,-.02)
      put(hull.clone().scale(1.8,.85,4.2),paints[n%3],0,.22,.35)
    }
    site(k.done('Barcas en raíles de Port de Sant Miquel'),2678,-17920,2500)
  }
  // The other hotels, on their plan and with the storeys the laser measured.
  // Whole near by; from afar only the white bands of their balconies.
  const blocks=new Map<string,Plan[]>(),grounds=new Map<Plan,number>()
  for(const [to,p] of flats){
    const plan:Plan={hotel:true,from:-4,to,p:p.map(([x,z])=>[x,z])},levels=p.map(([x,z])=>height(x,z)||0).sort((a,b)=>a-b),key=Math.round(p[0][0]/500)+','+Math.round(p[0][1]/500)
    grounds.set(plan,levels[levels.length>>2]+.3)
    blocks.has(key)?blocks.get(key)!.push(plan):blocks.set(key,[plan])
  }
  let skin:T.Material|undefined
  const resorts=[...blocks.values()].map(list=>({list,x:list[0].p[0][0],z:list[0].p[0][1],shown:-1,meshes:[] as T.Object3D[]}))
  function hotels(x:number,z:number,magnified:boolean){
    for(const b of resorts){
      const away=Math.hypot(b.x-x,b.z-z)/(magnified?3:1),d=away<480?0:away<1700?1:away<7000?2:-1
      if(d===b.shown)continue
      if(d>=0&&!b.meshes[d]){
        const group=new T.Group();skin??=homesMaterial(sky)
        group.name='Hoteles del norte de Ibiza'
        for(const plan of b.list)group.add(new T.Mesh(resortGeometry([plan],()=>grounds.get(plan)!,d),skin))
        scene.add(group);b.meshes[d]=group
      }
      b.meshes.forEach((mesh,i)=>{mesh.visible=i===d});b.shown=d
    }
  }
  return {pads,skyline,update(x:number,z:number,magnified:boolean){cove.update(x,z,magnified);hotels(x,z,magnified)}}
}
