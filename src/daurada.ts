import * as T from 'three/webgpu'
import {bar,belfries} from './campanarios.ts'
import {drum,frame,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {litoral,type Fleet,type Height,type P} from './litoral.ts'
import {beaches,hauled} from './daurada-playas.ts'
import {altafulla,arena,banya,bera,calafell,cathedral,churches,clock,cranes,creu,dauradaPads,light,pretori,tamarit,tamaritTowers,tanks,tiers,towns,trains,watch} from './daurada-site.ts'
import type {Far} from './world.ts'
import type {People} from './beach-people.ts'

// What tells the Costa Daurada apart from the sea: the Roman amphitheatre and
// the cathedral of Tarragona, its harbour, the castle of Tamarit on the rock,
// the white light of Torredembarra and the castles of Altafulla and Calafell.
export function costaDaurada(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet){
  const base=litoral(scene,far,height,sky,people,moored,{towns,beaches,hauled,trains,glassy:.12}),{place,ground,skyline,plain,built,stained,white,tile,trim,dark,low,high,open,windows,lamp,hipped}=base
  const stone=built(.62,.48,.32,.8),gold=built(.74,.56,.36,.6),roman=stained(.60,.51,.38),sand=stained(.64,.52,.36),concrete=stained(.50,.48,.44),pale=plain(0xe9e9e5,.6),steel=plain(0x8d9497,.55,.35),red=plain(0xa83a2c,.55),navy=plain(0x3c5a78,.6)
  /** Curtain wall with battlements between two points, and its foot under the lower one. */
  const wall=(k:ReturnType<typeof kit>,m:T.Material,a:P,b:P,h:number,thick=1.3,level?:number)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),foot=Math.min(ground(...a),ground(...b))-3,top=level??Math.max(ground(...a),ground(...b))+h,turn=Math.atan2(b[0]-a[0],b[1]-a[1]),g=new T.BoxGeometry(thick,top-foot,l+thick*.6),st=g.getAttribute('uv')
    for(let i=0;i<st.count;i++)st.setXY(i,st.getX(i)*l/3.2,st.getY(i)*(top-foot)/3.2)
    k.add(g,m,(a[0]+b[0])/2,(top+foot)/2,(a[1]+b[1])/2,turn)
    const n=Math.max(1,Math.floor(l/2.2));for(let i=0;i<n;i++){const t=(i+.5)/n;k.add(new T.BoxGeometry(thick*.8,1,1.15),m,a[0]+(b[0]-a[0])*t,top+.5,a[1]+(b[1]-a[1])*t,turn)}
    return top
  }
  const merlons=(k:ReturnType<typeof kit>,m:T.Material,x:number,y:number,z:number,r:number,square:boolean,turn=0)=>{
    if(square)for(let i=0;i<4;i++)for(const u of [-.8,0,.8]){const a=turn+i*Math.PI/2;k.add(new T.BoxGeometry(r*.45,1.1,.6),m,x+Math.sin(a)*(r-.3)+Math.cos(a)*u*r,y+.5,z+Math.cos(a)*(r-.3)-Math.sin(a)*u*r,a)}
    else for(let i=0;i<9;i++){const a=i*Math.PI*2/9;k.add(new T.BoxGeometry(r*.38,1.1,.5),m,x+Math.sin(a)*(r-.1),y+.5,z+Math.cos(a)*(r-.1),a)}
  }
  { // Amphitheatre: wall of the arena, tiers built up towards the sea, seats cut in the slope and the church inside.
    const k=kit(),{x,z,turn,a,b}=arena,s=Math.sin(turn),c=Math.cos(turn),n=64,floor=ground(x,z)
    // t in turns; out, metres beyond the arena.
    const at=(t:number,out:number):[number,number]=>{const q=t*Math.PI*2,u=(a+out)*Math.cos(q),v=(b+out)*Math.sin(q);return [x+u*s+v*c,z+u*c-v*s]}
    const ring=(t:number,u:number,o:number,w:number,foot:number,top:number,m:T.Material)=>k.prism([at(t,o),at(u,o),at(u,o+w),at(t,o+w)],foot,top,m)
    const side=(t:number)=>{const [p,q]=at(t,20);return ground(p,q)-floor}
    const sea=side(.25)<side(.75)?0:.5
    for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n,half=(t+.5/n-sea+2)%1,stood=half>tiers.from&&half<tiers.to
      if(!(half>.9&&half<.99))ring(t,u,0,1.1,floor-2,floor+2.9+(i*7%3)*.15,roman)
      for(let j=0;j<11;j++){
        const o=1.1+j*1.9,lift=floor+2.4+j*(stood?1.12:.72),[p,q]=at((t+u)/2,o+1),g=ground(p,q)
        // Towards the sea whole up to the sixth step, with gaps above; on the hill, the living rock.
        if(stood?j<7||j<10&&half>.12&&half<.44&&i%9!==4:lift<g+1.6&&(i*j)%7!==3)ring(t,u,o,1.95,Math.min(g,floor)-1,stood?lift:Math.max(lift,g+.25),j%3===2?roman:sand)
      }
      if(stood&&half>.1&&half<.46&&i%2===0){const [p,q]=at((t+u)/2,20.4),g=ground(p,q),top=floor+2.4+7*1.12;if(top-g>2)k.add(lancet(2.2,Math.min(3.4,top-g-.6)),dark,p,g,q,Math.atan2(p-x,q-z))}
    }
    const put=(w:number,h:number,l:number,u:number,v:number)=>k.add(new T.BoxGeometry(w,h,l),roman,x+u*s+v*c,floor+h/2-.3,z+u*c-v*s,turn)
    put(.9,1.9,44,-4,-5.5);put(.9,1.6,40,-2,5.5);put(12,2.1,.9,18,0);put(20,2.6,.9,12,0);put(.9,2.3,11,17,-9.6);put(.9,2.3,11,17,9.6)
    place(k.done('Amfiteatre de Tarragona'),x,z,6500)
  }
  { // Pretori: the square Roman tower over the walls.
    const k=kit(),{plan,x,z,top}=pretori,y=low(plan),f=frame(x,z,.58);f.box(gold,19,top+3,15,0,y+top/2-1.5,2);k.prism(plan,y-2,y+top*.55,gold)
    for(const s of [-1,1])for(const u of [-5,0,5]){f.put(lancet(1.6,3),dark,u,y+top*.68,2+s*7.55,s>0?0:Math.PI);f.put(lancet(1.5,2.6),dark,u,y+top*.35,2+s*7.55,s>0?0:Math.PI)}
    f.box(trim,19.5,.4,15.5,0,y+top*.9,2);place(f.done('Torre del Pretori'),x,z,11000);place(k.done('Base del Pretori'),x,z,6000);skyline.push({x,z,top:y+top,radius:9,color:0xb4935f})
  }
  { // Cathedral of Tarragona: long nave, transept, octagonal lantern and belfry.
    const {x,z,turn,length:l,width:w,eaves:h,lantern,belfry}=cathedral,f=frame(x,z,turn),y=ground(x,z)
    f.gable(w,l,y-5,y+h,y+h+3,gold,tile);f.box(gold,w*2,h*.55+5,l*.66,0,y+h*.27-2.5,-9);f.box(tile,w*2.05,.4,l*.67,0,y+h*.55,-9)
    const c=Math.cos(turn),s=Math.sin(turn),v=(lantern[0]-x)*s+(lantern[1]-z)*c
    f.box(gold,50,h+2,15,0,y+h/2-2,v);f.box(tile,50.5,.5,15.5,0,y+h-.8,v);f.carry([[-9.5,y-5],[9.5,y-5],[9.5,y+h-2],[6,y+h+4],[-6,y+h+4],[-9.5,y+h-2]],2,gold,-l/2)
    f.put(new T.CylinderGeometry(4.6,4.6,.4,28).rotateX(Math.PI/2),dark,0,y+h*.66,-l/2-1.05);f.put(lancet(7,11),dark,0,y-1.5,-l/2-1.2)
    for(const q of [-1,1])for(let i=0;i<8;i++){f.put(lancet(1.6,5),dark,q*(w/2+.03),y+h*.66,-30+i*7,Math.PI/2);f.box(gold,2,h*.78,1.4,q*(w+.6),y+h*.39-3,-32+i*7)}
    const k=kit();for(const [a,b,r,t,cap] of [[...lantern,3],[...belfry,2]] as const){const g=ground(a,b);k.add(drum(r*.94,r,t+5),gold,a,g-5,b);for(const e of [.62,.82,.985])k.add(drum(r*1.06,r*1.06,.5),trim,a,g+t*e,b);k.add(drum(.3,r*.96,cap),tile,a,g+t,b);for(let i=0;i<8;i++){const q=i*Math.PI/4;k.add(lancet(1.9,t*.14),dark,a+Math.sin(q)*r*.905,g+t*.83,b+Math.cos(q)*r*.905,q);k.add(lancet(1.5,t*.1),dark,a+Math.sin(q)*r*.925,g+t*.66,b+Math.cos(q)*r*.925,q)}skyline.push({x:a,z:b,top:g+t,radius:r,color:0xb4935f})}
    place(f.done('Catedral de Tarragona'),x,z,16000);place(k.done('Campanar de la catedral'),x,z,16000);skyline.push({x,z,top:y+h+2,radius:20,color:0xb4935f})
  }
  { // Tamarit: houses and church inside golden walls, square tower over the sea.
    const k=kit(),y=high(tamarit),top=y+9
    k.prism(open(tamarit),low(tamarit)-5,top,gold);tamarit.forEach((p,i)=>wall(k,gold,p,tamarit[(i+1)%tamarit.length],0,1.1,top));windows(k,tamarit,[y+2.4,y+6],4.2,1,1.7)
    for(const {x,z,r,h,square} of tamaritTowers){
      const g=ground(x,z)||y,t=Math.max(top+3,g+h)
      if(square){const b=new T.BoxGeometry(r*2,t-g+6,r*2),st=b.getAttribute('uv');for(let i=0;i<st.count;i++)st.setXY(i,st.getX(i)*r*.62,st.getY(i)*(t-g+6)/3.2);k.add(b,gold,x,(t+g-6)/2,z,-.28);for(let i=0;i<4;i++){const a=-.28+i*Math.PI/2;k.add(lancet(1,1.9),dark,x+Math.sin(a)*(r+.02),t-4,z+Math.cos(a)*(r+.02),a)}}
      else k.lathe([[r*1.1,-5],[r,t-g],[0,t-g]],gold,x,g,z,18)
      merlons(k,gold,x,t,z,r,square,-.28);skyline.push({x,z,top:t,radius:r,color:0xbb9762})
    }
    for(const [x,z,w,l] of [[-5356,1097,8,13],[-5338,1101,8,10]] as const){const f=frame(x,z,1.29);f.gable(w,l,top-1,top+1.8,top+3.6,gold,tile);place(f.done('Cases de Tamarit'),x,z,5000)}
    place(k.done('Castell de Tamarit'),-5347,1101,11000);skyline.push({x:-5347,z:1101,top,radius:17,color:0xbb9762})
  }
  { // Watchtowers of En Segur and La Móra.
    const k=kit();for(const [x,z,r,h] of watch){const g=ground(x,z);k.lathe([[r*1.08,-3],[r,h],[r*.8,h],[r*.8,h-1],[0,h-1]],stone,x,g,z,20);if(r>4)merlons(k,stone,x,g+h,z,r,false);for(const a of [.4,2.6])k.add(lancet(.8,1.6),dark,x+Math.sin(a)*r,g+h*.55,z+Math.cos(a)*r,a);skyline.push({x,z,top:g+h,radius:r,color:0xa78d68})}
    place(k.done('Torres de guaita'),-6200,1360,7000)
  }
  { // Light of Torredembarra: white prism with dark slots, gallery and lantern.
    const k=kit(),{x,z,focal,tower}=light,g=ground(x,z),top=Math.max(focal,g+tower-2),h=top-g
    k.add(drum(3,3.3,h-3),pale,x,g-1,z);for(let i=0;i<8;i++){const a=i*Math.PI/4;k.add(new T.BoxGeometry(.5,h-4,.5),pale,x+Math.sin(a+Math.PI/8)*3.1,g+(h-4)/2,z+Math.cos(a+Math.PI/8)*3.1,a+Math.PI/8);if(i%2)for(let j=0;j<7;j++)k.add(new T.BoxGeometry(.8,2.6,.2),dark,x+Math.sin(a)*2.98,g+3+j*(h-7)/7,z+Math.cos(a)*2.98,a)}
    k.add(drum(5.2,3.2,2.2),pale,x,g+h-5.4,z);k.add(drum(5.2,5.2,.5),pale,x,g+h-3.2,z);for(let i=0;i<16;i++){const a=i*Math.PI/8;k.add(new T.CylinderGeometry(.04,.04,1.1,5),steel,x+Math.sin(a)*4.8,g+h-2.2,z+Math.cos(a)*4.8)}k.add(new T.TorusGeometry(4.8,.05,5,40).rotateX(Math.PI/2),steel,x,g+h-1.7,z)
    lamp(k,x,z,g+h-6,top,1.7);k.add(new T.BoxGeometry(12,3.4,7),pale,x-5,g+1.4,z-4,.3);place(k.done('Far de Torredembarra'),x,z,18000);skyline.push({x,z,top,radius:3.4,color:0xe9e9e5})
  }
  { // Castles of Altafulla and Calafell on their hills.
    const k=kit(),y=high(altafulla),top=y+17;k.prism(open(altafulla),low(altafulla)-3,top,gold);altafulla.forEach((p,i)=>{const q=altafulla[(i+1)%altafulla.length];if(Math.hypot(q[0]-p[0],q[1]-p[1])>3)wall(k,gold,p,q,0,.9,top)});windows(k,altafulla,[y+5,y+10.5],4.6,1.1,2)
    for(const [x,z] of [[-4106,-315],[-4135,-304],[-4125,-280]]){k.add(new T.BoxGeometry(6,23,6),gold,x,y+9,z,.3);merlons(k,gold,x,y+20.5,z,3,true,.3)}
    place(k.done('Castell d’Altafulla'),-4121,-298,12000);skyline.push({x:-4121,z:-298,top:top+2,radius:15,color:0xbb9762})
    const c=kit();calafell.forEach((p,i)=>wall(c,stone,p,calafell[(i+1)%calafell.length],3.5));const {x,z,turn,length:l,width:w}=creu,f=frame(x,z,turn),g=ground(x,z)
    f.gable(w,l,g-3,g+9,g+11,stone,tile);f.box(stone,w*.8,15,1.2,0,g+7,-l/2);for(const u of [-1.7,1.7])f.put(lancet(1.3,2.4),dark,u,g+11.2,-l/2-.75);f.put(drum(3.4,3.6,9,16),stone,0,g-1,l/2)
    place(c.done('Muralla de Calafell'),12014,-6842,12000);place(f.done('Santa Creu de Calafell'),x,z,12000);skyline.push({x,z,top:g+12,radius:6,color:0xa78d68})
  }
  { // Arch of Berà: one opening between pilasters, over the Via Augusta.
    const f=frame(bera.x,bera.z,bera.turn),y=ground(bera.x,bera.z);for(const s of [-1,1]){f.box(gold,3.2,9,3.7,0,y+4,s*4);for(const q of [-1,1])for(const e of [-1,1])f.box(gold,.3,6.6,.7,s*1.75*q*s,y+5,s*4+e*1.3)}
    f.box(gold,3.2,2.6,11.8,0,y+8.6,0);f.box(gold,4,.5,12.6,0,y+10.1,0);f.box(gold,3.3,1.7,11.6,0,y+11.1,0);place(f.done('Arc de Berà'),bera.x,bera.z,4500)
  }
  { // Harbour: light of La Banya on its white house, the clock tower, silos, tanks and gantries.
    const k=kit(),{x,z,top}=banya,g=Math.max(2,ground(x,z));k.add(drum(5.6,5.8,5.2,8),white,x,g-.5,z);k.add(drum(6.1,6.1,.4,8),trim,x,g+4.5,z);for(let i=0;i<8;i++){const a=i*Math.PI/4;k.add(new T.BoxGeometry(1,1.9,.2),dark,x+Math.sin(a)*5.3,g+2.4,z+Math.cos(a)*5.3,a)}
    k.lathe([[1.5,4],[1.15,top-g-3],[2.1,top-g-2.6],[2.1,top-g-2.3],[0,top-g-2.3]],red,x,g,z,16);k.lathe([[1,top-g-2.3],[1,top-g-.6]],plain(0xdfe8ea,.15,.2),x,g,z,12);k.lathe([[1.3,top-g-.6],[.7,top-g+.3],[0,top-g+1]],red,x,g,z,14);place(k.done('Far de la Banya'),x,z,9000);skyline.push({x,z,top,radius:2,color:0xa83a2c})
    const f=frame(clock.x,clock.z,.4),y=Math.max(2,ground(clock.x,clock.z));f.box(sand,7,4,7,0,y+1.5,0);f.box(sand,4,clock.top-3,4,0,y+(clock.top-3)/2+1,0);f.box(trim,4.8,.4,4.8,0,y+clock.top-2,0);f.put(new T.ConeGeometry(3,3,4).rotateY(Math.PI/4),tile,0,y+clock.top-.3,0);for(let i=0;i<4;i++){const a=i*Math.PI/2;f.put(new T.CylinderGeometry(1.2,1.2,.2,20).rotateX(Math.PI/2),pale,Math.sin(a)*2.05,y+clock.top-4.2,Math.cos(a)*2.05,a)}
    place(f.done('Torre del Rellotge'),clock.x,clock.z,5000)
    const t=kit();for(const [x,z,r,h] of tanks){const y=Math.max(1.5,ground(x,z));t.lathe(h>25?[[r,-2],[r,h-1],[r*.96,h],[0,h+.5]]:[[r,-2],[r,h-2],[r*.5,h],[0,h+.5]],h>25?concrete:pale,x,y,z,26);if(h>25&&r<10)t.add(new T.BoxGeometry(16,5,6),concrete,x,y+h+2,z,-.36);skyline.push({x,z,top:y+h,radius:r,color:h>25?0xb3aea3:0xdedfdb})}
    place(t.done('Sitges i tancs del port'),-15900,3500,15000)
    const q=kit();for(const [x,z] of cranes){
      const y=Math.max(2.5,ground(x,z)),e=-2.27,c=Math.cos(e),s=Math.sin(e),at=(u:number,h:number,v:number)=>[x+u*c+v*s,y+h,z-u*s+v*c]
      for(const u of [-9,9])for(const v of [-12,12])bar(q,navy,at(u,-2,v),at(u*.9,40,v),.9);for(const v of [-12,12])bar(q,navy,at(-9,14,v),at(9,14,v),.8);for(const u of [-3,3])bar(q,navy,at(u,38,-28),at(u,38,46),.9)
      bar(q,navy,at(0,40,12),at(0,60,8),1);bar(q,navy,at(0,60,8),at(0,38,42),.3);bar(q,navy,at(0,60,8),at(0,38,-26),.3);skyline.push({x,z,top:y+40,radius:6,color:0x54697d})
    }
    place(q.done('Grues del port'),-17800,5150,14000)
  }
  belfries(base,churches,sand,0xbfa075)
  return {pads:[...base.pads,...dauradaPads()],skyline,update:base.update}
}
