import * as T from 'three/webgpu'
import {materialColor,texture,uniform,uv,vec2,vec3} from 'three/tsl'
import {skyShare} from './daylight.ts'
import {masonry} from './quay-finish.ts'
import {fleetGeometry} from './hull.ts'
import {kit} from './formentera.ts'
import {boathouses,cubells,type Row} from './poniente-site.ts'
import type {Skyline} from './coast-light.ts'
import type {People} from './beach-people.ts'
import type {mooredFleet} from './moored-fleet.ts'
import type {Obstacle} from './navigation.ts'
import {calasVida} from './calas-vida.ts'

// What tells each cove of the west apart: the rows of boathouses with their
// slips, and the white church of Es Cubells over the cliff. Doors, colours
// and the backs of the buildings are scenery.
type Height=(x:number,z:number)=>number

/** Where the slip of a boathouse meets the water, in metres from its door. */
export function slipOf(height:Height,x:number,z:number,turn:number){
  for(let v=1;v<22;v+=.5)if(!(height(x+Math.sin(turn)*v,z+Math.cos(turn)*v)>0))return v
  return 0
}

// Outline of a rail across its run: foot, web and head, in metres.
const section=[[-.06,0],[-.06,.018],[-.011,.034],[-.011,.1],[-.034,.108],[-.034,.145],[.034,.145],[.034,.108],[.011,.1],[.011,.034],[.06,.018],[.06,0]]
/** A rail along a run of points (distance from the door, height), `u` metres
 *  to one side. `only` draws the polished top alone. */
export function railGeometry(run:readonly (readonly [v:number,y:number])[],u:number,only=false){
  const pos:number[]=[],faces=only?[5]:section.map((_,i)=>i).slice(0,-1).filter(i=>i!==5)
  for(let i=1;i<run.length;i++){
    const [a,p]=run[i-1],[b,q]=run[i]
    for(const k of faces){
      const [x0,y0]=section[k],[x1,y1]=section[k+1],l=only?.72:1
      pos.push(u+x0*l,p+y0,a, u+x0*l,q+y0,b, u+x1*l,q+y1,b, u+x0*l,p+y0,a, u+x1*l,q+y1,b, u+x1*l,p+y1,a)
    }
    if(only)for(const s of [-1,1])for(const [e,f] of [[.72*.034*s,.034*s]])pos.push(u+e,p+.145,a,u+e,q+.145,b,u+f,q+.143,b,u+e,p+.145,a,u+f,q+.143,b,u+f,p+.143,a)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.computeVertexNormals()
  return g
}
/** The run of a slip: from inside the shed, over the rock, into the sea. */
export function slipRun(ground:(v:number)=>number,door:number,shore:number):[number,number][]{
  const list:[number,number][]=[],fall=Math.max(.1,(door-.1)/(shore+.4)),end=shore+3.4
  for(let v=-1;v<end+.01;v+=(end+1)/Math.ceil((end+1)/.9)){
    const line=door+.06-Math.max(0,v)*fall,rock=v<shore?ground(v)+.1:-9
    list.push([v,Math.max(line,rock)])
  }
  // Never up again on the way down.
  for(let i=list.length-2;i>=0;i--)list[i][1]=Math.max(list[i][1],list[i+1][1])
  return list
}

/** What every strip of coast shares: its lime, rubble and boards, the rows of
 *  boathouses with their slips, and groups that show only from near. */
export function coveKit(scene:T.Scene,height:Height,sky:T.Color){
  const pads:{x:number,z:number,r:number}[]=[],skyline:Skyline[]=[],sites:{group:T.Object3D,x:number,z:number,reach:number}[]=[]
  // Sunlit ground and sea warm the walls in the shade, as on the houses.
  const warm=vec3(.34,.25,.145).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(skyShare)
  const plain=(color:number,roughness=.92)=>{
    const m=new T.MeshStandardNodeMaterial({color,roughness,side:T.DoubleSide})
    m.emissiveNode=materialColor.rgb.mul(warm)
    return m
  }
  const lime=plain(0xf4f1e9),worn=plain(0xd9d1c0,.95),grey=plain(0x9a9386,.95),dark=plain(0x252c2f,.5),clay=plain(0xb0674a,.95),old=plain(0x8a7c6b,1)
  const doors=[plain(0x7a5233,.85),plain(0x8d8171,.95),plain(0x2f6e86,.8),plain(0x6d7a52,.85),plain(0xa79c88,.9)]
  const rust=plain(0x5d3a26,.9),polish=plain(0xa59d93,.35),tarred=plain(0x5b4d3e,1),weed=plain(0x3d4327,.8)
  const paints=[plain(0xf1efe8,.5),plain(0x2f6d8f,.5),plain(0xe8e4d8,.5)]
  const courses=masonry();courses.wrapT=T.RepeatWrapping
  const rubble=new T.MeshStandardNodeMaterial({roughness:.96,side:T.DoubleSide})
  const course=texture(courses,uv().mul(vec2(1.6,1.3))).r.mul(1.7).add(.3).mul(vec3(.60,.485,.335))
  rubble.colorNode=course;rubble.emissiveNode=course.mul(warm)
  const hull=fleetGeometry().clone()
  hull.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*hull.getAttribute('position').count),2))
  const site=(group:T.Object3D,x:number,z:number,reach:number)=>{group.visible=false;scene.add(group);sites.push({group,x,z,reach})}

  const rows=(list:readonly Row[])=>{for(const {name,sheds} of list){
    const k=kit(),iron=kit()
    sheds.forEach(([x,z,turn,w,d],n)=>{
      const c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):[number,number]=>[x+c*u+s*v,z-s*u+c*v]
      const box=(m:T.Material,u:number,y:number,v:number,a:number,b:number,e:number,tilt=0)=>{const [p,q]=at(u,v),g=new T.BoxGeometry(a,b,e);k.add(tilt?g.rotateX(tilt):g,m,p,y,q,turn)}
      const y=Math.max(.9,Math.min(2.4,height(x,z)||0)),h=2.75+.35*((n*7)%5)/4,wall=n%3?rubble:lime
      // Two sides and a back sunk in the slope, under a flat roof with its lip.
      for(const q of [-1,1])box(wall,q*(w/2-.15),y+h/2-1,-d/2,.3,h+2,d)
      box(wall,0,y+h/2-1,-d+.15,w,h+2,.3)
      box(worn,0,y+h+.1,-d/2+.1,w+.3,.22,d+.5)
      box(grey,0,y-1,-d/2,w,2,d)
      // Two leaves of boards, one of them open in a few.
      const leaf=doors[(n*3+name.length)%doors.length],half=w/2-.35,open=n%4===1
      box(wall,0,y+h-.25,-.15,w,.5,.3)
      box(leaf,-half/2-.03,y+(h-.5)/2,-.12,half,h-.5,.09)
      if(open)box(dark,half/2+.03,y+(h-.5)/2,-.5,half,h-.5,.05)
      else box(leaf,half/2+.03,y+(h-.5)/2,-.12,half,h-.5,.09)
      for(let i=-4;i<=4;i++)if(!open||i<0)box(old,i*w/9.4,y+(h-.5)/2,-.06,.03,h-.55,.03)
      // Slip: two worn rails on sleepers bedded in the rock, down into the sea,
      // and the trolley that carries the boat.
      const run=slipOf(height,x,z,turn)||5,mid=(run+1.2)/2,track=slipRun(v=>height(...at(0,v))||0,y,run),gauge=.52
      const odd=(i:number,q:number)=>Math.abs(Math.sin((n*31+i)*12.9898+q*78.233)*43758.5453)%1
      const level=(v:number)=>{const i=Math.max(1,track.findIndex(p=>p[0]>=v)),[a,p]=track[i-1],[b,q]=track[i],t=(v-a)/(b-a);return {y:p+(q-p)*t,tilt:-Math.atan2(q-p,b-a)}}
      for(const u of [-gauge,gauge]){iron.add(railGeometry(track,u),rust,x,0,z,turn);iron.add(railGeometry(track,u,true),polish,x,0,z,turn)}
      const first=track[0][0],end=track[track.length-1][0],ties=Math.floor((end-first)/.64)
      for(let i=0;i<ties;i++){
        const v=first+.3+i*.64+.1*(odd(i,1)-.5),{y:h,tilt}=level(v),[p,q]=at(.16*(odd(i,2)-.5),v)
        if(v<.1)continue
        iron.add(new T.BoxGeometry(1.5+.4*odd(i,3),.12,.15+.05*odd(i,4)).rotateY(.1*(odd(i,5)-.5)).rotateX(tilt),h<.2?weed:odd(i,6)<.35?tarred:old,p,h-.058,q,turn)
        // Clips that hold the foot of each rail.
        for(const u of [-gauge,gauge])if(h>.1)iron.add(new T.BoxGeometry(.18,.028,.07).rotateX(tilt),rust,...(([a,b])=>[a,h+.024,b] as const)(at(u,v)),turn)
      }
      const laden=n%3===2&&run>4,cart=laden?mid:n%3===0?Math.min(1.5,run*.4):0
      if(cart)for(const e of laden?[-1.1,1.1]:[-.5,.5]){
        const {y:h,tilt}=level(cart+e),[p,q]=at(0,cart+e)
        iron.add(new T.BoxGeometry(1.5,.13,.17).rotateX(tilt),tarred,p,h+.33,q,turn)
        for(const u of [-gauge,gauge]){
          const [a,b]=at(u,cart+e)
          iron.add(new T.CylinderGeometry(.11,.11,.05,12).rotateZ(Math.PI/2),rust,a,h+.25,b,turn)
          iron.add(new T.BoxGeometry(.09,.3,.12).rotateX(tilt),old,...(([a,b])=>[a,h+.5,b] as const)(at(u*(laden?1.1:1.2),cart+e)),turn)
        }
      }
      if(cart&&!laden)for(const u of [-.4,.4]){const {y:h,tilt}=level(cart),[p,q]=at(u,cart);iron.add(new T.BoxGeometry(.11,.1,1.5).rotateX(tilt),old,p,h+.43,q,turn)}
      if(laden){const {y:h,tilt}=level(mid),[p,q]=at(0,mid);k.add(hull.clone().scale(1.9,.9,4.4).rotateX(tilt),paints[n%paints.length],p,h+.62,q,turn)}
      pads.push({x:at(0,-d/2)[0],z:at(0,-d/2)[1],r:5})
      // No rock nor bush over the slip.
      if(run>3)pads.push({x:at(0,mid)[0],z:at(0,mid)[1],r:2.5})
    })
    const x=sheds.reduce((a,q)=>a+q[0],0)/sheds.length,z=sheds.reduce((a,q)=>a+q[1],0)/sheds.length
    site(k.done(name+' · varaderos'),x,z,3200)
    site(iron.done(name+' · raíles'),x,z,900)
  }}
  function update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }
  return {pads,skyline,plain,lime,worn,grey,dark,clay,old,rubble,site,rows,update}
}

export function poniente(scene:T.Scene,height:Height,sky:T.Color,life?:{moored:ReturnType<typeof mooredFleet>,people:People,obstacles:Obstacle[]}){
  const cove=coveKit(scene,height,sky),{pads,skyline,lime,dark,clay,old,site,rows,update}=cove
  rows(boathouses)
  if(life)calasVida(scene,height,cove,life.moored,life.people,life.obstacles)
  {
    const k=kit(),{x,z,turn,nave,house}=cubells,c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):[number,number]=>[x+c*u+s*v,z-s*u+c*v]
    const g=height(x,z)||0,low=Math.min(...[[-8,-9],[8,-9],[8,16],[-8,16]].map(([u,v])=>height(...at(u,v))||0))-1.5
    const box=(m:T.Material,u:number,y0:number,y1:number,v:number,a:number,e:number)=>{const [p,q]=at(u,v);k.add(new T.BoxGeometry(a,y1-y0,e),m,p,(y0+y1)/2,q,turn)}
    const {width:w,length:l,height:h}=nave,rise=1.9
    const gable=(a:number,e:number,y:number,up:number,v:number,m:T.Material)=>{
      const shape=new T.Shape().moveTo(-a/2,0).lineTo(0,up).lineTo(a/2,0).closePath(),[p,q]=at(0,v)
      k.add(new T.ExtrudeGeometry(shape,{depth:e,bevelEnabled:false}).translate(0,0,-e/2),m,p,y,q,turn)
    }
    box(lime,0,low,g+h,0,w,l)
    gable(w+.7,l-.3,g+h,rise,.3,clay)
    // Front to the square: a gable a little over the roof, door, round window
    // and the bell in its arch.
    const face=-l/2
    box(lime,0,low,g+h,face,w+.3,.6);gable(w+.3,.6,g+h,rise+.55,face,lime)
    for(const u of [-.85,.85])box(lime,u,g+h+rise-.4,g+h+rise+2,face,.5,.6)
    box(lime,0,g+h+rise+1.9,g+h+rise+2.5,face,2.2,.6);gable(2.4,.6,g+h+rise+2.5,.7,face,lime)
    {const [p,q]=at(0,face);k.add(new T.CylinderGeometry(.16,.4,.65,10),dark,p,g+h+rise+1.25,q)}
    box(old,0,g,g+3,face-.32,2,.1)
    {const [p,q]=at(0,face-.3);k.add(new T.CylinderGeometry(.75,.75,.14,24).rotateX(Math.PI/2),dark,p,g+5.9,q,turn)}
    for(const u of [-1,1])for(const v of [-4.6,0,4.6]){box(lime,u*(w/2+.35),low,g+h*.72,v,.9,.9);if(v)box(dark,u*(w/2+.02),g+4.6,g+5.9,v-2.3,.1,.7)}
    // The house behind: two floors, flat roofs paved in tile, open to the sea.
    const {width:a,length:e,height:t}=house,back=l/2+e/2
    box(lime,0,low,g+t,back,a,e);box(clay,0,g+t,g+t+.08,back,a-.5,e-.5)
    for(const q of [-1,1])box(lime,q*(a/2-.12),g+t,g+t+.75,back,.24,e)
    box(lime,0,g+t,g+t+.75,back+e/2-.12,a,.24)
    box(lime,0,g+t,g+t+2.7,back-e/2+2.1,a*.6,4.2);box(clay,0,g+t+2.7,g+t+2.9,back-e/2+2.1,a*.6+.3,4.5)
    for(const y of [1.3,4.3])for(const u of [-5,-1.7,1.7,5])box(dark,u,g+y-.3,g+y+1.4,back+e/2,1.1,.12)
    pads.push({x,z,r:9},{x:at(0,back)[0],z:at(0,back)[1],r:9})
    skyline.push({x,z,top:g+h+rise+3,radius:7,color:0xf4f1e9})
    site(k.done('Iglesia de Es Cubells'),x,z,6500)
  }
  return {pads,skyline,update}
}
