import * as T from 'three/webgpu'
import {bar,belfries} from './campanarios.ts'
import {drum,frame,lancet} from './creus-frontera.ts'
import {kit} from './formentera.ts'
import {litoral,type Fleet,type Height} from './litoral.ts'
import {fishermen} from './quays.ts'
import {beaches,hauled} from './dauradasur-playas.ts'
import {castle,chimneys,churches,coasters,dauradasurPads,drops,fishing,hospital,light,mast,plant,port,reactor,sarcophagus,tanks,telegraph,towns,trains,watch} from './dauradasur-site.ts'
import type {Far} from './world.ts'
import type {People} from './beach-people.ts'

// What tells this coast apart from the sea: the red and white light of Salou,
// the roller coasters over the hotels, the old tower in the harbour of
// Cambrils, the dome and the green box of Vandellòs and the castle of Alfama.
export function costaDauradaSur(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet){
  const base=litoral(scene,far,height,sky,people,moored,{towns,beaches,hauled,trains,glassy:.12}),{place,ground,skyline,plain,built,stained,white,tile,trim,dark,low,windows,lamp}=base
  const stone=built(.55,.43,.30,.9),brick=built(.50,.27,.17,.6),cream=stained(.66,.60,.50),steel=plain(0x8d9497,.55,.35),iron=plain(0x4a4c4e,.6,.4),red=plain(0x9c2a26,.55)
  const tones={pale:stained(.62,.61,.57),buff:stained(.66,.56,.38),clay:stained(.58,.34,.19),mint:stained(.42,.55,.50),grey:stained(.42,.43,.42)}
  const battlements=(k:ReturnType<typeof kit>,m:T.Material,x:number,y:number,z:number,r:number)=>{for(let i=0;i<4;i++)for(const u of [-.8,0,.8]){const a=i*Math.PI/2;k.add(new T.BoxGeometry(r*.4,.9,.5),m,x+Math.sin(a)*(r-.25)+Math.cos(a)*u*r,y+.45,z+Math.cos(a)*(r-.25)-Math.sin(a)*u*r,a)}}
  { // Light of Salou: square white house with stone corners, drum, red band, gallery and lantern.
    const {x,z,focal,turn}=light,f=frame(x,z,turn),y=ground(x,z)
    f.box(white,19,6.4,19,0,y+2.2,0);f.box(trim,19.6,.45,19.6,0,y+5.5,0);f.box(cream,19.2,.5,19.2,0,y+5.9,0)
    for(let i=0;i<4;i++){const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a);f.box(trim,1,5.6,1,s*9.3+c*9.3,y+2.6,c*9.3-s*9.3);for(let j=0;j<6;j++){const u=-7.2+j*2.9;f.put(new T.BoxGeometry(1.5,2.9,.15),trim,s*9.5+c*u,y+2.7,c*9.5-s*u,a);f.put(new T.BoxGeometry(1,2.4,.2),dark,s*9.52+c*u,y+2.7,c*9.52-s*u,a)}}
    place(f.done('Casa del far de Salou'),x,z,9000)
    const k=kit(),t=focal-y
    k.lathe([[3.9,5.5],[3.7,8],[4.3,8.3],[4.3,8.7],[0,8.7]],white,x,y,z,32);k.lathe([[2.7,8.7],[2.7,t-.6]],red,x,y,z,32);place(k.done('Far de Salou'),x,z,14000)
    const q=kit();lamp(q,x,z,y+t-4,y+t+1.6,2.2);place(q.done('Llanterna del far de Salou'),x,z,14000);skyline.push({x,z,top:focal+2,radius:3,color:0xded8ce})
  }
  { // Tower of the harbour of Cambrils: eight sides of rubble and a brick gallery under tiles; the iron belfry behind.
    const {x,z,top}=port,k=kit(),y=ground(x,z)
    k.add(drum(5.5,5.8,top-4.6),stone,x,y-1,z);k.add(drum(5.6,5.6,4),brick,x,y+top-5.6,z);k.add(drum(6,6,.35),trim,x,y+top-5.7,z);k.add(drum(.5,6.2,1.9),tile,x,y+top-1.6,z);k.add(drum(.7,.8,1.5),brick,x,y+top,z);k.add(drum(0,1,.8),tile,x,y+top+1.5,z)
    for(let i=0;i<8;i++){const a=i*Math.PI/4;for(const u of [-1,1])k.add(lancet(1,2.2),dark,x+Math.sin(a)*5.2+Math.cos(a)*u,y+top-4.8,z+Math.cos(a)*5.2-Math.sin(a)*u,a);if(i%2)k.add(lancet(.8,1.5),dark,x+Math.sin(a)*5.2,y+7,z+Math.cos(a)*5.2,a)}
    place(k.done('Torre del Port de Cambrils'),x,z,7000);skyline.push({x,z,top:y+top,radius:5.5,color:0x96764f})
    const q=kit(),g=ground(mast.x,mast.z),h=mast.top
    for(const u of [-1.5,1.5])for(const v of [-1.5,1.5])bar(q,iron,[mast.x+u,g-1,mast.z+v],[mast.x+u,g+h,mast.z+v],.16);for(let i=1;i<12;i++){const e=g+h*i/12;q.add(new T.BoxGeometry(3.2,.14,3.2),iron,mast.x,e,mast.z);if(i>7)q.add(new T.BoxGeometry(3.6,.9,3.6),iron,mast.x,e+.8,mast.z)}
    bar(q,iron,[mast.x,g+h,mast.z],[mast.x,g+h+3,mast.z],.1);place(q.done('Campanar de ferro de Cambrils'),mast.x,mast.z,6000);skyline.push({x:mast.x,z:mast.z,top:g+h,radius:1.7,color:0x4a4c4e})
  }
  for(const [x,z,r,h,square] of watch){
    const k=kit(),y=ground(x,z)
    if(square){k.add(new T.BoxGeometry(r*2,h+3,r*2),stone,x,y+h/2-1.5,z);battlements(k,stone,x,y+h,z,r);for(let i=0;i<4;i++){const a=i*Math.PI/2;k.add(lancet(.9,1.6),dark,x+Math.sin(a)*(r+.02),y+h*.6,z+Math.cos(a)*(r+.02),a)}}
    else{k.lathe([[r*1.06,-3],[r,h],[r*.78,h],[r*.78,h-1],[0,h-1]],stone,x,y,z,22);for(const a of [.6,2.3,4])k.add(lancet(.8,1.5),dark,x+Math.sin(a)*r*.99,y+h*.6,z+Math.cos(a)*r*.99,a)}
    place(k.done('Torre de guaita'),x,z,6000);skyline.push({x,z,top:y+h,radius:r,color:0xa18460})
  }
  { // Alfama: low walls of a castle that was never finished, and the telegraph.
    const k=kit(),y=low(castle),top=y+6.4
    castle.forEach((p,i)=>{const q=castle[(i+1)%castle.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]),t=Math.atan2(q[0]-p[0],q[1]-p[1]),h=top-y+3-(i%3)*.5;k.add(new T.BoxGeometry(1.4,h,l+.8),stone,(p[0]+q[0])/2,y-3+h/2,(p[1]+q[1])/2,t)})
    k.prism([...castle].map(([x,z])=>[x,z] as [number,number]),y-3,y+1.5,stone);place(k.done('Castell de Sant Jordi d’Alfama'),castle[0][0],castle[0][1],6000);skyline.push({x:castle[0][0]+5,z:castle[0][1]+17,top,radius:11,color:0xa18460})
    const t=kit(),g=low(telegraph);t.prism([...telegraph].map(([x,z])=>[x,z] as [number,number]),g-2,g+5,stone);place(t.done('Telègraf de Sant Jordi'),telegraph[0][0],telegraph[0][1],3500)
  }
  { // Medieval hospital of L'Hospitalet: a square of walls with its corner tower.
    const {x,z,turn,side,height:h}=hospital,f=frame(x,z,turn),y=ground(x,z),s=side/2
    for(let i=0;i<4;i++){const a=i*Math.PI/2,q=h-(i%2)*2;f.box(stone,side,q+4,1.5,Math.sin(a)*s,y+q/2-2,Math.cos(a)*s,a)}
    for(const [u,v,t] of [[-1,1,18],[1,1,13],[1,-1,12]] as const){f.box(stone,7.5,t+4,7.5,u*s,y+t/2-2,v*s);for(let i=0;i<4;i++){const a=i*Math.PI/2;for(const e of [-2.9,0,2.9])f.box(stone,1.3,1,.6,u*s+Math.sin(a)*3.4+Math.cos(a)*e,y+t+.5,v*s+Math.cos(a)*3.4-Math.sin(a)*e,a)}}
    place(f.done('Hospital del Coll de Balaguer'),x,z,6000);skyline.push({x,z,top:y+h,radius:25,color:0xa18460})
  }
  { // Vandellòs II: concrete dome with its ribs, turbine hall and sheds.
    const k=kit(),{x,z,r,top}=reactor,y=23.3,wall=top-r*.98
    k.lathe([[r,-8],[r,wall],[r+.7,wall+.2],[r+.7,wall+1.6],[r*.985,wall+2],...Array.from({length:10},(_,i)=>{const a=(i+1)*Math.PI/20;return [r*.985*Math.cos(a),wall+2+(top-wall-2)*Math.sin(a)] as [number,number]})],cream,x,y,z,48)
    for(let i=0;i<3;i++){const a=.5+i*Math.PI*2/3;k.add(new T.BoxGeometry(4,wall+2,1.6),cream,x+Math.sin(a)*(r+.3),y+wall/2,z+Math.cos(a)*(r+.3),a)}
    bar(k,steel,[x+30,y+20,z-20],[x+30,y+62,z-20],.5);place(k.done('Reactor de Vandellòs II'),x,z,20000);skyline.push({x,z,top:y+top,radius:r,color:0xc9bfab})
    const q=kit();for(const {plan,h,tone} of plant){const g=low(plan),t=g+h;q.prism([...plan].map(([a,b])=>[a,b] as [number,number]),g-4,t,tones[tone]);if(h>12)windows(q,plan,[g+h*.72],9,5.5,1.6);const cx=plan.reduce((s,p)=>s+p[0],0)/plan.length,cz=plan.reduce((s,p)=>s+p[1],0)/plan.length;if(h>20)skyline.push({x:cx,z:cz,top:t,radius:22,color:0xb7b2a2})}
    place(q.done('Central de Vandellòs'),-9540,3000,15000)
  }
  { // Vandellòs I: the old reactor boxed in pale green sheet, six sides, with its seams.
    const k=kit(),{x,z,r,h}=sarcophagus,y=ground(x,z),sheet=new T.MeshStandardMaterial({color:0xb4cdc2,roughness:.45,metalness:.15}),seam=plain(0x7fa89d,.5,.2)
    k.add(drum(r,r,h+4,6),sheet,x,y-4,z);k.add(drum(r+.25,r+.25,1.2,6),white,x,y+h-.6,z);for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;k.add(new T.BoxGeometry(1,h,1),seam,x+Math.sin(a+Math.PI/6)*r*.99,y+h/2,z+Math.cos(a+Math.PI/6)*r*.99,a)}
    for(let j=1;j<7;j++)k.add(drum(r+.08,r+.08,.22,6),seam,x,y+h*j/7,z);bar(k,steel,[x-r,y+h-4,z],[x-r,y+h+5,z],.25)
    place(k.done('Vandellòs I'),x,z,20000);skyline.push({x,z,top:y+h,radius:r*.95,color:0x9cc4b8})
  }
  { // Chimneys and tanks.
    const k=kit();for(const [x,z,h,r] of chimneys){const y=ground(x,z);k.lathe([[r,-3],[r*.72,h],[r*.5,h],[r*.5,h-3]],cream,x,y,z,18);for(const e of [.86,.95])k.lathe([[r*.78,h*e-2.5],[r*.77,h*e+1]],red,x,y,z,18);skyline.push({x,z,top:y+h,radius:r,color:0xbdb6a8})}
    place(k.done('Xemeneies'),-9300,2400,18000)
    const t=kit();for(const [x,z,r,h] of tanks){const y=Math.max(1.5,ground(x,z));t.lathe([[r,-2],[r,h-1.5],[r*.5,h-.3],[0,h]],x<-9000?tones.buff:tones.pale,x,y,z,22);if(x>0)skyline.push({x,z,top:y+h,radius:r,color:0xdedfdb})}
    place(t.done('Dipòsits'),2000,-4000,26000)
  }
  { // PortAventura behind the hotels: the white hypercoaster, the red dragon, the launch of 112 m and the drop towers.
    const rails=[plain(0xe6eaec,.5,.2),plain(0xb5241f,.5,.2),plain(0xc4201c,.5,.2)],legs=[plain(0xcfd6da,.6,.2),plain(0x2f7f79,.6,.2),plain(0xb9bec1,.6,.2)],parts=[kit(),kit(),kit()]
    for(const [which,...p] of coasters){
      const k=parts[which],n=p.length/3
      for(let i=0;i<n;i++){
        const a=[p[3*i],p[3*i+2],p[3*i+1]],g=ground(a[0],a[2])
        if(i<n-1)bar(k,rails[which],a,[p[3*i+3],p[3*i+5],p[3*i+4]],which===2?.9:.6,5)
        if(i%2===0&&a[1]-g>5){const s=which===1?0:(a[1]-g)*.12;for(const q of s>2?[-1,1]:[0])bar(k,legs[which],[a[0]+q*s,g-1,a[2]-q*s*.5],[a[0],a[1],a[2]],.35,5)}
      }
    }
    ;['Shambhala','Dragon Khan','Red Force'].forEach((name,i)=>place(parts[i].done(name),i===2?14400:15180,-11900,9000))
    const k=kit();for(const [x,z,h] of drops){const y=ground(x,z);k.add(new T.CylinderGeometry(1.5,1.9,h,10),h>80?tones.buff:rails[2],x,y+h/2,z);k.add(drum(3.4,2,4,10),h>80?red:white,x,y+h-3,z);skyline.push({x,z,top:y+h,radius:1.8,color:0xb8a88c})}
    place(k.done('Torres de caiguda'),15000,-12100,11000);skyline.push({x:15205,z:-11950,top:110,radius:4,color:0xd5dadd})
  }
  belfries(base,churches,cream,0xc9b795)
  fishermen(moored,fishing,height)
  return {pads:[...base.pads,...dauradasurPads()],skyline,update:base.update}
}
