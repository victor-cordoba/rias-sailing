import * as T from 'three/webgpu'
import {kit} from './formentera.ts'
import {coveKit} from './poniente.ts'
import {legsOf} from './far-works.ts'
import {dice,person,type People} from './beach-people.ts'
import {beaches,coves,idlers,quays,venues} from './levante-site.ts'

// The coves of the east and the south of Ibiza: boathouses, and the houses,
// awnings and terraces that tell each beach apart. Plans come from the
// photograph; heights, openings, posts and tables are scenery.
export function levanteMigjorn(scene:T.Scene,height:(x:number,z:number)=>number,sky:T.Color,people?:People){
  const cove=coveKit(scene,height,sky),{pads,skyline,plain,lime,worn,grey,dark,old,rubble,site}=cove
  const canvas=plain(0xf4efe2,.95),reed=plain(0xb39a68,1),sheet=plain(0x6fb3ad,.6),wood=plain(0x8f6b45,.9),blue=plain(0x3b7590,.8)
  cove.rows(coves)
  for(const {name,parts} of venues){
    const k=kit()
    parts.forEach(({is,x,z,w,d,turn,h},n)=>{
      const c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):[number,number]=>[x+c*u+s*v,z-s*u+c*v],ground=(u:number,v:number)=>height(...at(u,v))||0
      const box=(m:T.Material,u:number,y0:number,y1:number,v:number,a:number,e:number)=>{const [p,q]=at(u,v);k.add(new T.BoxGeometry(a,y1-y0,e),m,p,(y0+y1)/2,q,turn)}
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>ground(a*w/2,b*d/2)),steep=Math.max(...corners)-Math.min(...corners),g=steep>3?ground(0,0)-.3*(steep-3):Math.max(ground(0,0),(Math.max(...corners)+ground(0,0))/2),low=Math.min(...corners,g)-.8
      const tables=(y:number)=>{
        const m=Math.floor((w-1)/2.6),l=Math.floor((d-1)/2.6)
        for(let i=0;i<m;i++)for(let j=0;j<l;j++){
          const u=(i-(m-1)/2)*2.6,v=(j-(l-1)/2)*2.6
          box(wood,u,y+.7,y+.76,v,.9,.9);box(old,u,y,y+.7,v,.1,.1)
          for(const e of [-1,1]){box(canvas,u+e*.78,y+.42,y+.48,v,.44,.44);box(canvas,u+e*.98,y+.48,y+.92,v,.05,.44);box(wood,u+e*.78,y,y+.42,v,.36,.36)}
        }
      }
      if(is==='house'){
        box(lime,0,low,g+h,0,w,d);box(worn,0,g+h,g+h+.05,0,w-.5,d-.5)
        for(const e of [-1,1]){box(lime,0,g+h,g+h+.4,e*(d/2-.12),w,.24);box(lime,e*(w/2-.12),g+h,g+h+.4,0,.24,d)}
        // Openings on the four fronts, one of each wall a door.
        for(const [long,half,side] of [[w,d/2,0],[d,w/2,1]])for(const e of [-1,1])for(let i=0,m=Math.max(1,Math.floor(long/3.1));i<m;i++){
          const t=((i+.5)/m-.5)*long,door=(i+n)%3===0,y0=g+(door?.05:1),y1=g+(door?2.2:2.15),a=door?1.05:1.25,frame=(i+n)%2?blue:wood
          side?box(frame,e*(half+.01),y0-.08,y1+.08,t,.06,a+.16):box(frame,t,y0-.08,y1+.08,e*(half+.01),a+.16,.06)
          side?box(dark,e*(half+.03),y0,y1,t,.06,a):box(dark,t,y0,y1,e*(half+.03),a,.06)
        }
        if(w*d>90)box(lime,-w*.22,g+h,g+h+1.5,-d*.12,2.6,2)
      }else if(is==='deck'){
        box(grey,0,low,g+h,0,w,d);box(worn,0,g+h,g+h+.06,0,w-.2,d-.2)
        for(let i=0,m=Math.max(2,Math.round(w/2.2));i<=m;i++)box(old,(i/m-.5)*(w-.2),g+h,g+h+.95,d/2-.1,.08,.08)
        for(const y of [.5,.92])box(old,0,g+h+y,g+h+y+.05,d/2-.1,w,.05)
        if(!parts.some((q,i)=>i>n&&q.is!=='house'&&Math.hypot(q.x-x,q.z-z)<4))tables(g+h+.06)
      }else if(is==='sail'){
        const p=[[-w/2,-d*.2,h+.8],[w*.1,-d/2,h],[w/2,d/2,h+.5]] as const,y=Math.max(g,...p.map(([u,v])=>ground(u,v)))
        for(const [u,v,t] of p)box(grey,u,Math.min(ground(u,v),y)-.5,y+t+.15,v,.12,.12)
        // Hollow sides, as tight cloth hangs between its corners.
        const hub=[p.reduce((a,q)=>a+q[0],0)/3,p.reduce((a,q)=>a+q[1],0)/3,h-.05],pos:number[]=[],uv:number[]=[]
        for(let i=0;i<3;i++){
          const a=p[i],b=p[(i+1)%3],m=[(a[0]+b[0])/2*.8+hub[0]*.2,(a[1]+b[1])/2*.8+hub[1]*.2,(a[2]+b[2])/2-.2]
          for(const q of [hub,m,a,hub,b,m]){const [e,f]=at(q[0],q[1]);pos.push(e-x,q[2]+y,f-z);uv.push(q[0]/w,q[1]/d)}
        }
        const cloth=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        cloth.computeVertexNormals();k.add(cloth,canvas,x,0,z)
      }else{
        // A deck under the awning lifts it and its tables.
        const under=parts.find((q,i)=>i<n&&q.is==='deck'&&Math.hypot(q.x-x,q.z-z)<4),y=g+(under?.45:0),top=y+h,m=Math.max(1,Math.round(w/3.6)),l=Math.max(1,Math.round(d/3.6))
        const cover=is==='reed'?reed:is==='green'?sheet:is==='tin'?old:canvas,tin=is==='tin'
        for(let i=0;i<=m;i++)for(let j=0;j<=l;j++)if(!i||!j||i===m||j===l){
          const u=(i/m-.5)*(w-.3),v=(j/l-.5)*(d-.3)
          box(tin?rubble:is==='shade'?lime:old,u,Math.min(ground(u,v),y)-.5,top,v,tin?.42:.14,tin?.42:.14)
        }
        for(let j=0;j<=l;j++)box(is==='shade'?lime:old,0,top-.12,top+.04,(j/l-.5)*(d-.3),w,.1)
        if(is==='reed'&&w<5.5&&w===d){const [p,q]=at(0,0);k.add(new T.ConeGeometry(w*.72,1.3,12),reed,p,top+.6,q)}
        else for(let i=0;i<m;i++){box(cover,((i+.5)/m-.5)*w,top+.04,top+(tin?.3:is==='reed'?.2:.1),0,w/m-(is==='shade'?.12:.02),d+.3)
          if(is==='shade')for(const e of [-1,1])box(cover,((i+.5)/m-.5)*w,top-.22,top+.06,e*(d/2+.14),w/m-.12,.03)}
        tables(y+.02)
      }
      pads.push({x,z,r:Math.hypot(w,d)/2+.5})
      if(is==='house'&&w*d>110)skyline.push({x,z,top:g+h,radius:w/2,color:0xf4f1e9})
    })
    site(k.done(name+' · casas y terrazas'),parts[0].x,parts[0].z,3200)
  }
  for(const q of quays){
    const k=kit(),[x,z]=q.p,top=1.15
    if(q.a){
      const plan=q.p.reduce<[number,number][]>((a,v,i)=>{i%2?a[a.length-1][1]=v:a.push([v,0]);return a},[]).slice(0,-1)
      k.prism(plan,-2,top,grey);k.prism(plan,top,top+.05,worn)
    }
    for(const l of legsOf([q])){
      const turn=Math.atan2(l.dx,l.dz),put=(m:T.Material,u:number,y0:number,y1:number,v:number,a:number,e:number)=>
        k.add(new T.BoxGeometry(a,y1-y0,e),m,l.x+l.dx*v+l.dz*u,(y0+y1)/2,l.z+l.dz*v-l.dx*u,turn)
      // Courses of stone, a lighter crown and iron rings to make fast to.
      put(grey,0,-2,top-.22,0,l.width,l.length);put(worn,0,top-.22,top,0,l.width+.12,l.length+.1)
      for(let v=-l.length/2+1.2;v<l.length/2;v+=6)for(const e of [-1,1])put(old,e*(l.width/2-.25),top,top+.3,v,.13,.13)
    }
    site(k.done('Muelle de piedra'),x,z,3200)
  }
  if(people){
    for(const b of beaches)people.beach(b)
    for(const [x,z,turn] of idlers){
      const roll=dice(Math.round(x*7+z*13)),g=height(x,z)||0
      people.add(person(roll()<.5?'de-pie':'en-jarras',x,z,turn,roll,Math.max(0,1.15-Math.max(0,g))))
    }
  }
  return {pads,skyline,update:cove.update}
}
