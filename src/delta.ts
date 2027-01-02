import * as T from 'three/webgpu'
import {bar,belfries} from './campanarios.ts'
import {drum,frame,lancet} from './creus-frontera.ts'
import {kit} from './formentera.ts'
import {litoral,type Fleet,type Height} from './litoral.ts'
import {fishermen} from './quays.ts'
import {beaches,hauled} from './delta-playas.ts'
import {banya,border,bulker,churches,coal,deltaPads,fangar,farms,fishing,garxal,lookout,preheater,rapita,santPere,sheds,silos,stack,towers,towns,trains} from './delta-site.ts'
import type {Far} from './world.ts'
import type {People} from './beach-people.ts'

// What rises over the flattest coast of the country: the mussel farms on their
// stilts, the lights of El Fangar and La Banya alone on the sand, the lookout
// at the mouth of the Ebro, the harbours and the cement works of Alcanar.
/** Posts of the farms for the hull: a chain of discs along each one. */
export const farmObstacles=()=>farms.flatMap(([x,z,turn,l,w])=>{const n=Math.ceil(l/(w*.9)),s=Math.sin(turn),c=Math.cos(turn);return Array.from({length:n},(_,i)=>{const t=((i+.5)/n-.5)*(l-w*.6);return {x:x+s*t,z:z+c*t,radius:w*.55,top:1.2}})})
export function deltaEbre(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet){
  const base=litoral(scene,far,height,sky,people,moored,{towns,beaches,hauled,trains,glassy:.1,reach:6000,detail:2400}),{place,ground,skyline,plain,built,stained,white,tile,trim,dark,low,windows,lamp,hipped}=base
  const stone=built(.55,.45,.33,.9),concrete=stained(.56,.55,.51),grey=stained(.44,.43,.40),steel=plain(0x8d9497,.55,.35),red=plain(0xa83028,.55),beam=plain(0x6f5f4e,.95),post=plain(0x8b877d,.95),blue=plain(0x2456a0,.7),rust=plain(0x7a4630,.85)
  // Mussel farms in squares of 1,2 km: long beams from afar, the whole lattice near by.
  const cells=new Map<string,(readonly [number,number,number,number,number])[]>()
  for(const f of farms){const k=Math.floor(f[0]/1200)+','+Math.floor(f[1]/1200);cells.has(k)?cells.get(k)!.push(f):cells.set(k,[f])}
  const plank=(k:ReturnType<typeof kit>,m:T.Material,w:number,h:number,l:number,x:number,y:number,z:number,turn:number)=>k.add(new T.BoxGeometry(w,h,l),m,x,y,z,turn)
  for(const list of cells.values()){
    const wide=kit(),fine=kit(),cx=list.reduce((s,f)=>s+f[0],0)/list.length,cz=list.reduce((s,f)=>s+f[1],0)/list.length
    list.forEach(([x,z,turn,l,w],n)=>{
      const s=Math.sin(turn),c=Math.cos(turn),at=(u:number,v:number):[number,number]=>[x+s*v+c*u,z+c*v-s*u]
      for(const q of [-.5,-.17,.17,.5]){const [a,b]=at(q*w,0);plank(wide,beam,.28,.3,l,a,1.25,b,turn)}
      const m=Math.round(l/5);for(let i=0;i<=m;i++){const v=(i/m-.5)*l,[a,b]=at(0,v);plank(fine,beam,w+1,.2,.2,a,1.48,b,turn);if(i%2===0)for(const q of [-.5,0,.5]){const [e,f]=at(q*w,v);plank(wide,post,.34,3.4,.34,e,-.35,f,turn)}}
      // Ropes of mussels hang in wet bunches under the lattice.
      for(let i=0;i<m;i++){const v=((i+.5)/m-.5)*l,[a,b]=at((i%3-1)*w*.3,v);plank(fine,dark,w*.3,.5,.12,a,.85,b,turn)}
      // One in three has its hut on a deck.
      if((n*5+Math.round(x))%3===0){const v=((n*37%70)/100-.35)*l,[a,b]=at(0,v),h=(n%2?white:concrete);plank(wide,beam,w+2,.25,12,a,1.65,b,turn);plank(wide,h,w*.55,2.7,7,a,3.1,b,turn);plank(wide,n%3?rust:tile,w*.62,.22,7.8,a,4.55,b,turn);const [e,f]=at(w*.28,v);plank(wide,dark,.1,1.7,1.2,e,2.7,f,turn);if(n%2){const [p,q]=at(w/2+3.4,v);moored.add(n%4===1?'bateeiro':'barca',p,q,turn,n%4===1?11:6.5,n*3)}}
    })
    place(wide.done('Muscleres'),cx,cz,5200);place(fine.done('Entramat de les muscleres'),cx,cz,1700)
  }
  { // El Fangar and La Banya: slim towers of concrete on the sand.
    for(const [q,name,r,band] of [[fangar,'Far del Fangar',1.45,true],[banya,'Far de la Banya',1.9,false]] as const){
      const k=kit(),{x,z,focal,top}=q,y=ground(x,z),h=focal-y
      k.lathe([[r*2,-2],[r*2,.9],[r*1.2,1],[r,2.5],[r,h-2.4],[r*1.6,h-1.9],[r*1.6,h-1.4],[0,h-1.4]],white,x,y,z,28)
      // El Fangar: round house at the foot, red band under the gallery and a flight of steps.
      if(band){k.lathe([[3,-1],[3,4.8],[3.2,4.9],[3.2,5.2],[0,5.2]],white,x,y,z,30);k.lathe([[r*1.03,h-5.6],[r*1.03,h-4.1]],red,x,y,z,28);for(let i=0;i<8;i++)k.add(new T.BoxGeometry(.5,.25,1.3),concrete,x+3.1+i*.4,y+3-i*.4,z);k.lathe([[4,-.5],[4,.35],[0,.35]],concrete,x,y,z,30);for(let i=0;i<8;i++){const a=i*Math.PI/4;k.add(new T.BoxGeometry(.9,.45,.2),dark,x+Math.sin(a)*2.95,y+4.2,z+Math.cos(a)*2.95,a)}k.lathe([[r*1.02,h-4.2],[r*1.75,h-3.9],[r*1.75,h-3.5],[r,h-3.5]],white,x,y,z,28);for(const e of [-3,-2.5])k.add(new T.TorusGeometry(r*1.7,.035,5,28).rotateX(Math.PI/2),steel,x,y+h+e,z)}else for(let i=0;i<4;i++){const a=i*Math.PI/2;k.add(new T.BoxGeometry(.6,h-4,.7),concrete,x+Math.sin(a)*r,y+h/2-1,z+Math.cos(a)*r,a)}
      for(let i=0;i<3;i++)k.add(lancet(.6,1.3),dark,x+r*.96,y+h*(.16+i*.27),z,Math.PI/2);k.add(lancet(.9,2.1),dark,x,y+1,z+r*1.1)
      for(const e of [-.9,-.4])k.add(new T.TorusGeometry(r*1.5,.035,5,28).rotateX(Math.PI/2),steel,x,y+h+e,z);lamp(k,x,z,y+h-3.6,y+h+.6,r*.62);place(k.done(name),x,z,14000);skyline.push({x,z,top,radius:r,color:0xe4e2da})
    }
    const k=kit(),{x,z,focal}=rapita,y=ground(x,z);k.lathe([[4,-2],[3.8,focal-y-3],[4.3,focal-y-2.7],[4.3,focal-y-2.3],[0,focal-y-2.3]],white,x,y,z,26);for(let i=0;i<6;i++){const a=i*Math.PI/3;k.add(lancet(1,2),dark,x+Math.sin(a)*3.85,y+1,z+Math.cos(a)*3.85,a)}lamp(k,x,z,y+focal-y-4.4,focal+.5,1.3);place(k.done('Far de la Ràpita'),x,z,8000);skyline.push({x,z,top:focal+1,radius:3.8,color:0xe4e2da})
  }
  { // Mouth of the Ebro: lattice light of El Garxal and the stepped lookout.
    const k=kit(),{x,z,top}=garxal,y=ground(x,z),h=top-y;for(const u of [-1,1])for(const v of [-1,1])bar(k,steel,[x+u*1.3,y-1,z+v*1.3],[x+u*.7,y+h,z+v*.7],.09);for(let i=1;i<6;i++)k.add(new T.BoxGeometry(2.6-i*.18,.1,2.6-i*.18),steel,x,y+h*i/6,z);k.add(new T.BoxGeometry(1.9,1.2,1.9),plain(0xe0b21c,.6),x,y+h,z);place(k.done('Balisa del Garxal'),x,z,4500)
    const f=frame(lookout.x,lookout.z,.95),g=ground(lookout.x,lookout.z),t=lookout.top;for(let i=0;i<4;i++){const w=11-i*2.5,e=g+t*i/4;f.box(i%2?concrete:white,w,t/4+.4,w,0,e+t/8-.2,0);f.box(beam,w+.5,.18,w+.5,0,e+t/4,0);for(let j=0;j<4;j++){const a=j*Math.PI/2;f.box(steel,w,.06,.06,Math.sin(a)*w/2,e+t/4+1,Math.cos(a)*w/2,a)}f.box(trim,1.4,t/4,2.4,w/2+.6,e+t/8,0)}
    place(f.done('Mirador del Zigurat'),lookout.x,lookout.z,5500);skyline.push({x:lookout.x,z:lookout.z,top:g+t,radius:4,color:0xc9c5ba})
  }
  for(const [x,z,r,h,square] of towers){const k=kit(),y=ground(x,z);if(square)k.add(new T.BoxGeometry(r*2,h+3,r*2),stone,x,y+h/2-1.5,z,-.25);else k.lathe([[r*1.05,-3],[r,h],[r*.8,h],[r*.8,h-1],[0,h-1]],stone,x,y,z,24);for(const a of [.3,1.9,3.5])k.add(lancet(.9,1.7),dark,x+Math.sin(square?-.25:a)*(r+.03),y+h*.55,z+Math.cos(square?-.25:a)*(r+.03),square?-.25:a);place(k.done('Torre'),x,z,6500);skyline.push({x,z,top:y+h,radius:r,color:0xa18a66})}
  { // Sòl de Riu: the last tower of Catalonia, round, with its farmhouse.
    const k=kit(),y=low(border),plan=[...border].map(([a,b])=>[a,b] as [number,number]);k.prism(plan,y-3,y+6.5,white);windows(k,border,[y+2,y+4.9],4.2,1,1.5);hipped(k,plan,y+6.5,1.6);const [x,z]=[-15997,17466];k.lathe([[4.6,-3],[4.3,17],[3.4,17],[3.4,16],[0,16]],stone,x,y,z,24);for(const a of [.9,2.4])k.add(lancet(.9,1.7),dark,x+Math.sin(a)*4.35,y+10,z+Math.cos(a)*4.35,a)
    place(k.done('Torre de Sòl de Riu'),x,z,6500);skyline.push({x,z,top:y+17,radius:4.4,color:0xa18a66})
  }
  { // Sant Pere of Les Cases d'Alcanar: whitewash and blue, with its little bell gable.
    const {x,z,turn,length:l,width:w}=santPere,f=frame(x,z,turn),y=low([[x-8,z],[x+8,z],[x,z]])
    f.gable(w,l,y-2,y+8.4,y+10.4,white,tile);const v=l/2+.08
    for(const s of [-1,1])f.put(new T.BoxGeometry(w/2+.7,.45,.5).rotateZ(-s*.35),blue,s*w/4,y+9.55,v);f.box(blue,2.1,3.6,.2,0,y+1.6,v);f.put(new T.CylinderGeometry(.75,.75,.2,20).rotateX(Math.PI/2),blue,0,y+7.9,v);f.put(lancet(1.8,2.6),blue,0,y+4.6,v);f.put(lancet(1.2,2),white,0,y+4.8,v+.06)
    f.box(white,2.9,3.2,1.1,0,y+12,l/2-.6);f.put(lancet(1.3,2.2),dark,0,y+11,v-.1);f.put(new T.CylinderGeometry(1.6,1.6,.7,18,1,false,0,Math.PI).rotateX(Math.PI/2),blue,0,y+13.5,l/2-.6);place(f.done('Sant Pere de les Cases'),x,z,5000);skyline.push({x,z,top:y+13,radius:3,color:0xe4e2da})
  }
  { // Cement works of Alcanar: silos, preheater tower, chimney, coal dome, and the bulk carrier at its quay.
    const k=kit();for(const [x,z,r,h] of silos){const y=ground(x,z);k.lathe([[r,-3],[r,h-1],[r*.96,h],[0,h+.6]],concrete,x,y,z,24);k.add(new T.BoxGeometry(r*1.1,4,r*.9),grey,x,y+h+2,z,-.61);skyline.push({x,z,top:y+h,radius:r,color:0xb9b5a9})}
    for(const {plan,h} of sheds){const y=low(plan);k.prism([...plan].map(([a,b])=>[a,b] as [number,number]),y-3,y+h,grey)}
    const {x,z,side,h,turn}=preheater,f=frame(x,z,turn),y=ground(x,z)
    for(const u of [-1,1])for(const v of [-1,1])f.box(concrete,1.6,h,1.6,u*side/2,y+h/2,v*side/2);for(let i=1;i<=7;i++)f.box(concrete,side+2,.8,side+2,0,y+h*i/7,0);for(let i=0;i<6;i++)for(const u of [-1,1])f.put(new T.CylinderGeometry(3,1.2,9,16),grey,u*4,y+h*(i+.5)/7+2,(i%2?1:-1)*3);f.box(grey,4,h+4,4,side/2+2,y+h/2+1,0);place(f.done('Torre de cicló de la cimentera'),x,z,16000);skyline.push({x,z,top:y+h,radius:side/2,color:0xaaa69b})
    const g=ground(stack.x,stack.z);k.lathe([[stack.r,-3],[stack.r*.75,stack.h],[stack.r*.5,stack.h],[stack.r*.5,stack.h-3]],concrete,stack.x,g,stack.z,18);skyline.push({x:stack.x,z:stack.z,top:g+stack.h,radius:3,color:0xb9b5a9})
    const d=ground(coal.x,coal.z);k.lathe(Array.from({length:9},(_,i)=>{const a=i*Math.PI/16;return [coal.r*Math.cos(a),coal.h*Math.sin(a)] as [number,number]}),grey,coal.x,d,coal.z,36)
    // Conveyor from the works to the harbour.
    bar(k,grey,[-13120,y+24,11560],[-12960,ground(-12960,11690)+9,11690],1.6,4)
    place(k.done('Cimentera d’Alcanar'),-13220,11500,16000);moored.add('mercante',bulker.x,bulker.z,bulker.turn,bulker.length,1)
  }
  belfries(base,churches,stained(.66,.58,.45),0xc9b795)
  fishermen(moored,fishing,height)
  return {pads:[...base.pads,...deltaPads()],skyline,update:base.update}
}
