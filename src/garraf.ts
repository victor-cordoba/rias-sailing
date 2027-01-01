import * as T from 'three/webgpu'
import {bar,belfries} from './campanarios.ts'
import {drum,frame,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {litoral,type Fleet,type Height,type P} from './litoral.ts'
import {beaches,hauled} from './garraf-playas.ts'
import {blava,castle,chimney,churches,control,dome,garrafPads,hermitage,huts,keep,light,silos,stop,tank,tecla,towers,towns,trains} from './garraf-site.ts'
import type {Far} from './world.ts'
import type {People} from './beach-people.ts'

// What tells the Garraf apart from the sea: the church of Sitges on its point,
// the green and white huts on the sand of Garraf, the cement works of
// Vallcarca, the light and the blue tower of Vilanova, the castle of
// Castelldefels and the control tower of the airport.
export function costaGarraf(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet){
  const base=litoral(scene,far,height,sky,people,moored,{towns,beaches,hauled,trains,glassy:.1}),{place,ground,skyline,plain,built,stained,white,tile,trim,dark,low,high,open,windows,lamp,hipped}=base
  const rose=built(.72,.52,.38,.35),stone=built(.50,.38,.25,.9),lime=stained(.62,.59,.53),cement=stained(.50,.48,.44),green=plain(0x3f6f55,.75),cream=stained(.66,.52,.36),steel=plain(0x8b9091,.6,.3),pale=plain(0xe6e7e4,.6)
  { // Sant Bartomeu i Santa Tecla: a pink front between two uneven towers, white along the nave.
    const {x,z,turn,length:l,width:w,towers:pair}=tecla,f=frame(x,z,turn),y=ground(x,z),h=15
    f.gable(w*.52,l,y-4,y+h,y+h+2.4,white,tile);f.box(white,w,h*.55+3,l*.86,0,y+h*.27-1.5,1)
    f.carry([[-8.4,y-4],[8.4,y-4],[8.4,y+12.5],[4.4,y+15.4],[0,y+18],[-4.4,y+15.4],[-8.4,y+12.5]],1.4,rose,-l/2-.2)
    f.put(new T.CylinderGeometry(1.7,1.7,.3,20).rotateX(Math.PI/2),dark,0,y+11.6,-l/2-.95);f.box(rose,4.6,6.6,.5,0,y+2.6,-l/2-1);f.put(lancet(2.6,5),dark,0,y-.4,-l/2-1.32)
    for(const s of [-1,1])for(let i=0;i<5;i++){f.put(lancet(1.3,3),dark,s*(w*.26+.02),y+10,-13+i*6.5,Math.PI/2);f.box(white,1.2,h*.72,1.1,s*(w*.5+.4),y+h*.36-2,-15+i*7)}
    const k=kit()
    for(const [a,b,t,r] of pair){
      const g=ground(a,b),turned=(n:T.BufferGeometry)=>n.rotateY(turn)
      k.add(turned(new T.BoxGeometry(r*2,t*.46+5,r*2)),rose,a,g+t*.23-2.5,b);k.add(turned(drum(r*.97,r*1.03,t*.54)),rose,a,g+t*.46,b)
      for(const q of [.46,.7,.97])k.add(turned(drum(r*1.14,r*1.14,.45)),trim,a,g+t*q,b)
      k.add(turned(drum(r*.4,r*1.02,r*.9)),tile,a,g+t,b);k.add(new T.CylinderGeometry(.05,.07,3,5),dark,a,g+t+r*.9+1.3,b)
      for(let i=0;i<8;i++){const q=turn+i*Math.PI/4;k.add(lancet(1.15,3.4),dark,a+Math.sin(q)*r*.93,g+t*.76,b+Math.cos(q)*r*.93,q)}
      if(t>25){const q=turn+Math.PI;k.add(new T.CylinderGeometry(1.25,1.25,.25,20).rotateX(Math.PI/2),pale,a+Math.sin(q)*r*.96,g+t*.6,b+Math.cos(q)*r*.96,q)}
      skyline.push({x:a,z:b,top:g+t,radius:r,color:0xbf9a7c})
    }
    place(f.done('Nau de Santa Tecla'),x,z,13000);place(k.done('Campanars de Santa Tecla'),x,z,13000);skyline.push({x,z,top:y+16,radius:13,color:0xe2d9cb})
  }
  { // The huts of Garraf: thirty-three cabins in a curve, green roofs and doors on white boards.
    const k=kit(),n=33,step=[0];for(let i=1;i<huts.length;i++)step.push(step[i-1]+Math.hypot(huts[i][0]-huts[i-1][0],huts[i][1]-huts[i-1][1]))
    const all=step.at(-1)!,w=all/n
    for(let i=0;i<n;i++){
      const d=(i+.5)*w,j=Math.max(1,step.findIndex(s=>s>=d)),t=(d-step[j-1])/(step[j]-step[j-1]),[a,b]=huts[j-1],[c,e]=huts[j],l=Math.hypot(c-a,e-b),ux=(c-a)/l,uz=(e-b)/l,nx=-uz,nz=ux
      const x=a+(c-a)*t,z=b+(e-b)*t,turn=Math.atan2(nx,nz),y=Math.max(...[-1,1,3,5].map(v=>ground(x+nx*v,z+nz*v)),1.4),at=(u:number,v:number):[number,number]=>[x+ux*u+nx*v,z+uz*u+nz*v]
      const put=(g:T.BufferGeometry,m:T.Material,u:number,h:number,v:number)=>{const [p,q]=at(u,v);k.add(g,m,p,y+h,q,turn)}
      put(new T.BoxGeometry(w-.25,3.4,6),white,0,1,0);put(new T.BoxGeometry(w-.1,.14,9.4).rotateX(.09),green,0,3,1);put(new T.BoxGeometry(w-.3,.5,.1),green,0,2.5,5.5)
      for(const s of [-1,1]){put(new T.BoxGeometry(.14,2.9,.14),white,s*(w/2-.2),1.25,5.4);put(new T.BoxGeometry(.06,.9,2.4),white,s*(w/2-.1),.5,4.3)}
      put(new T.BoxGeometry(1.05,2.1,.1),green,-.55,1.2,3.03);put(new T.BoxGeometry(.8,.9,.1),i%3?green:dark,.95,1.6,3.03);put(new T.BoxGeometry(w-.1,.25,2.6),cement,0,.1,4.3)
    }
    place(k.done('Casetes del Garraf'),1965,-474,5200)
  }
  { // Station of Garraf, and the round watchtower over the bay.
    const k=kit(),y=high(stop);k.prism(open(stop),low(stop)-2,y+10,cream);hipped(k,stop,y+10,2.4);k.prism(grown(open(stop),.15),y+5,y+5.3,trim);windows(k,stop,[y+2.4,y+7.4],3.2,1.1,2)
    const {x,z,r,top}=keep,g=ground(x,z);k.lathe([[r*1.12,-3],[r,top],[r*1.1,top+.1],[r*1.1,top+.9],[0,top+.9]],stone,x,g,z,20);place(k.done('Estació i torre de Garraf'),1890,-500,6000);skyline.push({x,z,top:g+top,radius:r,color:0xa78d68})
  }
  { // Cement works: the tall silos, the kiln tower, conveyors, the green dome and the chimney.
    const k=kit(),y=ground(-1570,900)
    for(const [i,[x,z,r,h]] of silos.entries()){
      const g=ground(x,z)
      if(h>50){for(const a of [-1,1])for(const b of [-1,1])bar(k,steel,[x+a*r,g-2,z+b*r],[x+a*r,g+h,z+b*r],.5);for(let v=8;v<h;v+=9){k.add(new T.BoxGeometry(r*2+1,.5,r*2+1),cement,x,g+v,z);k.add(new T.CylinderGeometry(r*.62,r*.45,6,12),i%2?lime:steel,x+(v%2?1:-1),g+v+3.6,z)}k.add(new T.BoxGeometry(r*2,3,r*2),lime,x,g+h-1,z)}
      else k.lathe([[r,-2],[r,h-2],[r*.9,h],[0,h+.6]],i%2?lime:cement,x,g,z,22)
      skyline.push({x,z,top:g+h,radius:r,color:0xa9a397})
    }
    bar(k,lime,[-1620,y+3,812],[-1566,y+40,893],1.6,6);bar(k,lime,[-1700,y+34,1026],[-1548,y+20,930],1.5,6);bar(k,plain(0x8a5038,.8),[-1540,y+10,905],[-1508,y+7,972],2.2,14)
    {const {x,z,r}=dome,g=ground(x,z);k.lathe([[r,-2],[r,5],[r*.93,11],[r*.72,17],[r*.4,21],[0,22.5]],plain(0xa9c4b4,.6),x,g,z,32);skyline.push({x,z,top:g+21,radius:r*.7,color:0xa9c4b4})}
    {const {x,z,r}=tank,g=ground(x,z);k.lathe([[r,-3],[r,11],[r*.5,15],[0,16]],pale,x,g,z,30)}
    {const {x,z,top}=chimney,g=ground(x,z);k.lathe([[3.4,-2],[2.2,top],[1.8,top],[0,top-1]],lime,x,g,z,16);skyline.push({x,z,top:g+top,radius:2,color:0xa9a397})}
    place(k.done('Cementera de Vallcarca'),-1600,900,15000)
  }
  { // Light of Sant Cristòfol: a round tower of pale stone beside its white house.
    const k=kit(),{x,z,focal,house}=light,y=ground(x,z),top=Math.max(focal,y+19)
    k.prism(house,low(house)-2,y+5.6,white);hipped(k,house,y+5.6,1.8);windows(k,house,[y+2.6],3.4,1,1.8);k.prism(grown(house,.12),y+.1,y+.8,trim)
    lamp(k,x,z,y,top,2.05);for(let i=1;i<4;i++)k.add(new T.BoxGeometry(.7,1.2,.3),dark,x,y+3+i*4,z+2.05)
    place(k.done('Far de Sant Cristòfol'),x,z,14000);skyline.push({x,z,top,radius:2.4,color:0xe9e4d8},{x:-11947,z:3673,top:y+7,radius:9,color:0xe9e4d8})
  }
  { // Torre Blava: an old round tower dressed in blue iron plates.
    const k=kit(),{x,z,r,top}=blava,y=ground(x,z),blue=plain(0x2c6ea6,.45,.25),sky2=plain(0x5fa0c8,.5,.2)
    k.lathe([[r*1.05,-2],[r,top],[r*1.06,top],[r*1.06,top+1],[r*.9,top+1],[r*.9,top],[0,top]],blue,x,y,z,24)
    for(let i=0;i<22;i++){const a=i*2.399,h=1+i*8.2%(top-2);k.add(new T.BoxGeometry(1.1+i%3*.5,.9+i%2*.7,.12),i%2?sky2:steel,x+Math.sin(a)*(r+.05),y+h,z+Math.cos(a)*(r+.05),a)}
    place(k.done('Torre Blava'),x,z,7000);skyline.push({x,z,top:y+top,radius:r,color:0x3a78aa})
  }
  { // Hermitage and cemetery of Sant Sebastià: white among cypresses.
    const {x,z,turn,length:l,width:w}=hermitage,f=frame(x,z,turn),y=ground(x,z)
    f.gable(w*.7,l*.8,y-2,y+7,y+9,white,tile);f.box(white,3.2,11,3.2,0,y+4.5,-l*.42);f.box(trim,3.6,.3,3.6,0,y+10,-l*.42);f.put(new T.ConeGeometry(2.5,2.4,4).rotateY(Math.PI/4),tile,0,y+11.3,-l*.42);f.put(lancet(1,2),dark,0,y+7,-l*.42-1.75)
    place(f.done('Ermita de Sant Sebastià'),x,z,6000);skyline.push({x,z,top:y+9,radius:5,color:0xf1eee6})
  }
  { // Castle of Castelldefels: battlements and round towers on the hill.
    const k=kit(),wall=(a:P,b:P,h:number)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),foot=Math.min(ground(...a),ground(...b))-3,top=Math.max(ground(...a),ground(...b))+h,turn=Math.atan2(b[0]-a[0],b[1]-a[1]);k.add(new T.BoxGeometry(1.4,top-foot,l),stone,(a[0]+b[0])/2,(top+foot)/2,(a[1]+b[1])/2,turn);for(let i=0;i<l/2.4;i++){const t=(i+.5)/(l/2.4);k.add(new T.BoxGeometry(1.4,1.1,1.2),stone,a[0]+(b[0]-a[0])*t,top+.5,a[1]+(b[1]-a[1])*t,turn)}}
    castle.forEach((p,i)=>wall(p,castle[(i+1)%castle.length],6))
    const inner=castle.map(([x,z])=>[8214+(x-8214)*.62,-3811+(z+3811)*.6] as [number,number]),y=high(inner);k.prism(inner,low(inner)-2,y+10,stone);windows(k,inner,[y+5],5,1,1.8)
    for(const [x,z,r,h] of towers){const g=ground(x,z);k.lathe([[r*1.05,-4],[r,h],[r*1.15,h+.3],[r*1.15,h+1.6],[0,h+1.6]],stone,x,g,z,18);skyline.push({x,z,top:g+h+1,radius:r,color:0xa78d68})}
    place(k.done('Castell de Castelldefels'),8214,-3811,13000);skyline.push({x:8214,z:-3811,top:y+10,radius:18,color:0xa78d68})
  }
  { // Control tower of the airport: a white shaft that opens under the cab.
    const k=kit(),{x,z,top}=control,y=ground(x,z)
    k.lathe([[5,-1],[3.4,10],[3,top*.72],[5.4,top*.84],[6.6,top*.87],[6.6,top*.89],[0,top*.89]],pale,x,y,z,24);k.lathe([[5.8,top*.89],[7,top*.965]],dark,x,y,z,24);k.lathe([[7.2,top*.965],[7.2,top*.98],[2,top],[0,top]],pale,x,y,z,24);k.add(new T.CylinderGeometry(.08,.15,9,6),steel,x,y+top+4,z)
    place(k.done('Torre de control'),x,z,16000);skyline.push({x,z,top:y+top,radius:5,color:0xd5d6d2})
  }
  belfries(base,churches,cream)
  return {pads:[...base.pads,...garrafPads()],skyline,update:base.update}
}
