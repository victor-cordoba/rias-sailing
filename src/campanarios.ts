import * as T from 'three/webgpu'
import {drum,frame,lancet} from './creus-frontera.ts'
import type {litoral} from './litoral.ts'

// Parish churches seen over the roofs of the Garraf and the Costa Daurada.
// Plans from OpenStreetMap and height of the belfries from the LiDAR of the
// ICGC; buttresses, windows and spires, scenery.
/** Centre, turn, length, width, eaves and belfry, in metres; `eight` has eight sides. */
export type Church={name:string,x:number,z:number,turn:number,length:number,width:number,height:number,tower:number,eight?:boolean}
export type Kit={add:(g:T.BufferGeometry,m:T.Material,x?:number,y?:number,z?:number,turn?:number)=>void}
/** A round bar between two points. */
export function bar(k:Kit,m:T.Material,a:readonly number[],b:readonly number[],r:number,n=6){
  const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length()
  k.add(new T.CylinderGeometry(r,r,l,n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.divideScalar(l))),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
}
type Tools=Pick<ReturnType<typeof litoral>,'place'|'ground'|'skyline'|'tile'|'trim'|'dark'>
export function belfries({place,ground,skyline,tile,trim,dark}:Tools,list:readonly Church[],wall:T.Material,tone=0xc9ae86){
  for(const c of list){
    const f=frame(c.x,c.z,c.turn),y=ground(c.x,c.z),{width:w,length:l,height:h,tower:t}=c,u=w*.36,v=l*.42
    f.gable(w*.62,l,y-2,y+h,y+h+w*.13,wall,tile);f.box(wall,w,h*.62+1,l*.9,0,y+h*.31-1,0)
    for(const s of [-1,1])for(let i=0;i<5;i++)f.put(lancet(1.2,3),dark,s*(w*.31+.02),y+h*.68,-l*.36+i*l*.18,Math.PI/2)
    if(c.eight){
      f.box(wall,7,t*.5,7,u,y+t*.25-1,v);f.put(drum(3,3.3,t*.5+1),wall,u,y+t*.5-1,v);f.put(drum(3.7,3.7,.5),trim,u,y+t*.72,v);f.put(drum(3.6,3.6,.5),trim,u,y+t,v);f.put(new T.ConeGeometry(3.2,t*.13,8).rotateY(Math.PI/8),tile,u,y+t*1.065+.4,v)
    }else{f.box(wall,6.4,t+2,6.4,u,y+t/2-1,v);f.box(trim,7,.45,7,u,y+t*.72,v);f.box(trim,7,.45,7,u,y+t,v);f.put(new T.ConeGeometry(4.7,4,4).rotateY(Math.PI/4),tile,u,y+t+2,v)}
    for(let i=0;i<4;i++){const a=i*Math.PI/2,r=c.eight?2.86:3.12;f.put(lancet(1.5,3.6),dark,u+Math.sin(a)*r,y+t*.78,v+Math.cos(a)*r,a)}
    place(f.done(c.name),c.x,c.z,9000)
    const q=Math.cos(c.turn),s=Math.sin(c.turn);skyline.push({x:c.x+u*q+v*s,z:c.z-u*s+v*q,top:y+t+3,radius:3.4,color:tone},{x:c.x,z:c.z,top:y+h+2,radius:w*.4,color:tone})
  }
}
