import * as T from 'three/webgpu'
import {atan,fwidth,mix,positionLocal,smoothstep,vec3} from 'three/tsl'
import type {Far} from './world.ts'
import type {Skyline} from './coast-light.ts'

// Lighthouses of the maps away from the Rías: a tapered tower of plaster with
// its cornice, gallery, glazed lantern and dome, and the keepers' house at its
// foot. Heights from the list of lights; the details are scenery.
type Height=(x:number,z:number)=>number
const white=0xf4f1e9
export function lighthouses(scene:T.Scene,far:Far,height:Height,sky:T.Color){
  const plaster=new T.MeshStandardMaterial({color:white,roughness:.9}),stone=new T.MeshStandardMaterial({color:0xb6a98f,roughness:.95})
  const metal=new T.MeshStandardMaterial({color:0x4b5357,roughness:.45,metalness:.5}),dome=new T.MeshStandardMaterial({color:0x8d9799,roughness:.35,metalness:.6})
  const glass=new T.MeshPhysicalMaterial({color:sky.clone().lerp(new T.Color(0xffffff),.6),roughness:.08,transparent:true,opacity:.38,side:T.DoubleSide})
  const lens=new T.MeshStandardMaterial({color:0xfff2cc,roughness:.2,emissive:0xffe1a0,emissiveIntensity:.25})
  const clay=new T.MeshStandardMaterial({color:0xa8674a,roughness:.95}),dark=new T.MeshStandardMaterial({color:0x2c3a3f,roughness:.5})
  const red=new T.MeshStandardMaterial({color:0xb3261e,roughness:.5}),green=new T.MeshStandardMaterial({color:0x1c7a45,roughness:.5})
  // Moscarter wears one black band that climbs round the white tower.
  const spiral=new T.MeshStandardNodeMaterial({roughness:.9})
  const band=atan(positionLocal.z,positionLocal.x).div(2*Math.PI).add(positionLocal.y.div(9.5)).fract().sub(.5).abs(),soft=fwidth(positionLocal.y.div(9.5)).max(.004)
  spiral.colorNode=mix(vec3(.9,.88,.82),vec3(.028,.03,.034),smoothstep(soft.negate(),soft,band.sub(.25)))
  const pads:{x:number,z:number,r:number}[]=[],skyline:Skyline[]=[],sites:{group:T.Group,x:number,z:number,reach:number}[]=[]
  const turned=(points:[number,number][],sides=28)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides)
  for(const b of far.beacons){
    // Towers of their own are drawn with the rest of their place.
    if(!b.tower||b.look==='own')continue
    const ground=Math.max(.9,height(b.x,b.z)||0),group=new T.Group()
    group.name='Faro · '+b.name
    const add=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,turn=0)=>{
      const o=new T.Mesh(g,m)
      o.position.set(x,y,z);o.rotation.y=turn;o.castShadow=o.receiveShadow=true
      group.add(o)
      return o
    }
    if(b.look==='post'){
      // Harbour heads: a painted column on a stone base, with its lamp.
      const h=b.tower,coat=b.colour==='red'?red:b.colour==='green'?green:plaster
      add(turned([[1.15,-1.5],[1.15,.5],[.95,.62],[0,.62]]),stone)
      add(turned([[.62,.6],[.42,.9],[.36,h-1.1],[.62,h-.92],[.62,h-.8],[0,h-.8]],20),coat)
      add(turned([[.24,h-.8],[.24,h-.2],[.3,h-.16],[.16,h],[0,h+.04]],16),b.colour==='white'?lens:coat)
      for(let i=0;i<8;i++){const a=i*Math.PI/4;add(new T.CylinderGeometry(.015,.015,.5,5),metal,.58*Math.cos(a),h-.55,.58*Math.sin(a))}
    }else{
      const real=b.tower,h=b.look==='spiral'?real:Math.min(real*1.5,Math.max(real*.75,(b.focal??ground+real)-ground)),r=Math.max(1.25,Math.min(3.1,.9+h*.075)),k=r*.68
      add(turned([[r*1.28,-4],[r*1.28,.7],[r*1.16,.95],[0,.95]]),stone)
      // A gentle batter, a cornice under the gallery and a low parapet.
      add(turned([[r*1.06,.9],[r*.98,h*.16],[r*.86,h*.5],[k*1.09,h*.82],[k*1.1,h*.84],[k*1.42,h*.865],[k*1.5,h*.875],[k*1.5,h*.9],[0,h*.9]],36),b.look==='spiral'?spiral:plaster)
      const y=h*.9,lamp=Math.max(1.5,Math.min(3.4,h*.1)),q=k*.74
      for(let i=0;i<16;i++){const a=i*Math.PI/8;add(new T.CylinderGeometry(.022,.022,1.05,5),metal,k*1.42*Math.cos(a),y+.52,k*1.42*Math.sin(a))}
      for(const rise of [.55,1.03]){const o=add(new T.TorusGeometry(k*1.42,.022,5,40),metal,0,y+rise);o.rotation.x=Math.PI/2}
      add(turned([[q*1.05,y],[q*1.05,y+.55],[q*1.1,y+.6],[0,y+.6]]),plaster)
      add(turned([[q,y+.6],[q,y+.6+lamp]]),glass)
      for(let i=0;i<10;i++){const a=i*Math.PI/5;add(new T.CylinderGeometry(.03,.03,lamp,5),metal,q*Math.cos(a),y+.6+lamp/2,q*Math.sin(a))}
      add(turned([[0,y+.62],[q*.42,y+.75],[q*.5,y+.6+lamp*.5],[q*.42,y+.5+lamp],[0,y+.55+lamp]],20),lens)
      add(turned([[q*1.18,y+.58+lamp],[q*1.16,y+.72+lamp],[q*.95,y+.9+lamp+q*.28],[q*.55,y+.9+lamp+q*.58],[q*.14,y+.92+lamp+q*.72],[q*.13,y+1.2+lamp+q*.72],[0,y+1.28+lamp+q*.72]]),dome)
      add(new T.CylinderGeometry(.02,.03,1.6,5),metal,0,y+2+lamp+q*.72)
      for(let i=0;i<Math.floor(h/6);i++)for(const a of [0,Math.PI]){
        const at=3+i*5.2,wide=r*(1.02-.3*at/h)
        const o=add(new T.BoxGeometry(.62,1.15,.3),dark,Math.sin(a)*wide,at,Math.cos(a)*wide,a)
        o.castShadow=false
      }
      if(h>6){
        // Keepers' house on the landward side, where the ground is highest.
        let turn=0,best=-Infinity
        for(let i=0;i<16;i++){const a=i*Math.PI/8,y=height(b.x+Math.sin(a)*13,b.z+Math.cos(a)*13);if(y>best){best=y;turn=a}}
        const w=Math.min(19,8+h*.4),d=Math.min(9.5,6+h*.12),e=3.9,house=new T.Group()
        const part=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;house.add(o)}
        part(new T.BoxGeometry(w,e+5,d),plaster,0,(e-5)/2)
        part(new T.BoxGeometry(w+.5,.22,d+.5),stone,0,e+.05)
        part(new T.BoxGeometry(w+.04,.6,d+.04),stone,0,.1)
        const roof=new T.BufferGeometry(),W=w/2+.35,D=d/2+.35,R=Math.max(.5,W-D),t=1.7
        const v=[[-W,0,-D],[W,0,-D],[W,0,D],[-W,0,D],[-R,t,0],[R,t,0]],f=[[0,4,5],[0,5,1],[2,5,4],[2,4,3],[1,5,2],[3,4,0]]
        roof.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(q=>q.flatMap(i=>v[i])),3))
        roof.computeVertexNormals()
        part(roof,clay,0,e+.15)
        for(let i=0;i<Math.floor(w/2.9);i++)for(const side of [-1,1]){
          const x=(i+.5)*w/Math.floor(w/2.9)-w/2
          part(new T.BoxGeometry(1.25,1.95,.1),stone,x,1.95,side*(d/2+.01))
          part(new T.BoxGeometry(.92,1.6,.12),dark,x,1.95,side*(d/2+.03))
        }
        house.position.set(Math.sin(turn)*(r+d/2+.4),Math.max(0,Math.min(3,best-ground)),Math.cos(turn)*(r+d/2+.4))
        house.rotation.y=turn
        group.add(house)
      }
      pads.push({x:b.x,z:b.z,r:14})
      skyline.push({x:b.x,z:b.z,top:ground+h,radius:r,color:white})
      b.y=ground+h*.9+.6+lamp/2
    }
    if(b.look==='post')b.y=ground+b.tower-.5
    group.position.set(b.x,ground,b.z)
    group.visible=false
    scene.add(group)
    sites.push({group,x:b.x,z:b.z,reach:b.look==='post'?1700:9000})
  }
  return {pads,skyline,update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2.2:1)
  }}
}
