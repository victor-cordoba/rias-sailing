import * as T from 'three/webgpu'
import {frame,drum,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {litoral,type Fleet,type Height} from './litoral.ts'
import {beaches,hauled} from './maresme-playas.ts'
import {churches,encantats,light,maresmePads,palafolls,pau,torretes,towns,trains} from './maresme-site.ts'
import type {Far} from './world.ts'
import type {People} from './beach-people.ts'

// What tells the Maresme apart from the sea: the light of Calella on its rock
// and the two signal towers over it, the hermitage of Sant Pau, the castle of
// Palafolls, the tower of Caldes and the belfries of each town.
export function costaMaresme(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet){
  const base=litoral(scene,far,height,sky,people,moored,{towns,beaches,hauled,trains,glassy:.1}),{place,ground,skyline,built,stained,white,tile,trim,dark,low,high,open,windows,lamp,hipped}=base
  const stone=built(.50,.38,.25,.9),cream=stained(.66,.52,.36)
  { // Far de Calella: square white house of two storeys, its tower in the middle.
    const {x,z,focal}=light,k=kit(),y=ground(x,z),a=.45,c=Math.cos(a),s=Math.sin(a),box=(w:number,d:number)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v]):[number,number]=>[x+u*c+v*s,z-u*s+v*c]),plan=box(9.5,7.5)
    k.prism(plan,low(plan)-2,y+7,white);k.prism(grown(plan,.3),y+3.5,y+3.8,trim);k.prism(grown(plan,.35),y+7,y+7.4,trim)
    windows(k,plan,[y+1.9,y+5.3],3.3,1,1.8);k.prism(box(3,3),y+7,y+9.6,white);lamp(k,x,z,y+6,Math.max(focal,y+14),2.1)
    place(k.done('Far de Calella'),x,z,14000)
    skyline.push({x,z,top:Math.max(focal,y+14),radius:3,color:0xf1eee6},{x,z,top:y+7.5,radius:9,color:0xf1eee6})
  }
  { // Les Torretes: the two round towers of the optical telegraph.
    const k=kit()
    for(const [i,[x,z]] of torretes.entries()){const y=ground(x,z);k.add(i?drum(2.2,2.5,8,16):drum(2.6,3,11,4),stone,x,y-2,z)}
    place(k.done('Les Torretes'),2215,-869,8000)
    for(const [x,z] of torretes)skyline.push({x,z,top:ground(x,z)+8,radius:3,color:0xa78d68})
  }
  { // Sant Pau: a small white nave with a bell gable, alone over the beach.
    const k=kit(),{plan,x,z}=pau,y=high(plan)
    k.prism(open(plan),low(plan)-3,y+5,white);hipped(k,plan,y+5,1.5);windows(k,plan,[y+2.8],5,.7,1.3)
    k.add(new T.BoxGeometry(.8,3.6,2.6),white,x-7.6,y+6.6,z);k.add(new T.BoxGeometry(.9,1.3,.8),dark,x-7.6,y+7.1,z)
    place(k.done('Ermita de Sant Pau'),x,z,7000);skyline.push({x,z,top:y+7,radius:7,color:0xf1eee6})
  }
  { // Torre dels Encantats: a square keep with battlements on its hill.
    const k=kit(),y=high(encantats),top=y+12
    k.prism(open(encantats),low(encantats)-2,top,stone);k.prism(grown(open(encantats),.35),top-1.6,top-.2,stone)
    for(const [x,z] of grown(open(encantats),.1))k.add(new T.BoxGeometry(1.2,1.1,1.2),stone,x,top+.4,z)
    windows(k,encantats,[y+4,y+8],4,.7,1.3);place(k.done('Torre dels Encantats'),-7041.5,3136.5,9000)
    skyline.push({x:-7041.5,z:3136.5,top:top+1,radius:3,color:0xa78d68})
  }
  { // Castell de Palafolls: broken curtain walls and two taller stumps.
    const k=kit(),y=high(palafolls)
    palafolls.forEach(([a,b],i)=>{const [c,d]=palafolls[(i+1)%palafolls.length],l=Math.hypot(c-a,d-b),foot=Math.min(ground(a,b),ground(c,d))-2,top=y+2.5+i*37%5;k.add(new T.BoxGeometry(1.2,top-foot,l+1),stone,(a+c)/2,(top+foot)/2,(b+d)/2,Math.atan2(c-a,d-b))})
    k.add(new T.BoxGeometry(9,15,8),stone,10028,y+4,-8750,.5);k.add(new T.BoxGeometry(6,11,6),stone,9968,y+2,-8772,.5)
    place(k.done('Castell de Palafolls'),10000,-8762,14000);skyline.push({x:10028,z:-8750,top:y+11,radius:5,color:0xa78d68})
  }
  for(const c of churches){
    const f=frame(c.x,c.z,c.turn),y=ground(c.x,c.z),{width:w,length:l,height:h}=c
    f.gable(w*.62,l,y-2,y+h,y+h+w*.13,cream,tile);f.box(cream,w,h*.62,l*.9,0,y+h*.31-1,0)
    for(const s of [-1,1])for(let i=0;i<5;i++)f.put(lancet(1.2,3),dark,s*(w*.31+.02),y+h*.68,-l*.36+i*l*.18,Math.PI/2)
    const u=w*.36,v=l*.42,t=c.tower
    f.box(cream,6.4,t+2,6.4,u,y+t/2-1,v);f.box(trim,7,.45,7,u,y+t*.72,v);f.box(trim,7,.45,7,u,y+t,v);f.put(new T.ConeGeometry(4.7,4,4).rotateY(Math.PI/4),tile,u,y+t+2,v)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;f.put(lancet(1.5,3.6),dark,u+Math.sin(a)*3.12,y+t*.78,v+Math.cos(a)*3.12,a)}
    place(f.done(c.name),c.x,c.z,9000)
    const q=Math.cos(c.turn),s=Math.sin(c.turn);skyline.push({x:c.x+u*q+v*s,z:c.z-u*s+v*q,top:y+t+3,radius:3.4,color:0xc9ae86},{x:c.x,z:c.z,top:y+h+2,radius:w*.4,color:0xc9ae86})
  }
  return {pads:[...base.pads,...maresmePads()],skyline,update(x:number,z:number,magnified:boolean){base.update(x,z,magnified)}}
}
