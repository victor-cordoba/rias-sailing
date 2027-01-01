import * as T from 'three/webgpu'
import {attribute,cameraPosition,float,mix,mx_noise_float,positionWorld,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {stoneMap} from './granite.ts'
import {bentNormal,rockFace} from './rock-face.ts'
import {skyShare} from './daylight.ts'
import {kit} from './formentera.ts'
import type {coveKit} from './poniente.ts'
import type {mooredFleet} from './moored-fleet.ts'
import type {Obstacle} from './navigation.ts'
import {person,dice,within,type People} from './beach-people.ts'
import {agaves,apron,beaches,boats,buoys,caves,huts,moles,pink,spur,swept,terrace,walls,type P} from './calas-vida-site.ts'

// What makes three coves of the west look lived in: the moles and the pink
// house of Cala Salada, the caves of Cala Codolar, huts, boats at anchor and
// people. Heights, windows and the faces towards the hill are scenery.
type Height=(x:number,z:number)=>number
/** True where a loose stone would lie on a towel or a mole. */
export const tidy=(x:number,z:number)=>swept.some(s=>within(s,x,z))
const rnd=(a:number,b:number)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1

/** A mole of old masonry from its root to its tip: worn top, belly at the
 *  water line and sides stained by it. Origin at the datum. */
export function moleGeometry(a:P,b:P,width:number,top:number,tip:number,deep=1.6){
  const long=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/long,dz=(b[1]-a[1])/long,n=Math.max(4,Math.round(long/.55))
  // The corners come twice, so that light breaks on them as on cut stone.
  const ring:P[]=[[-.54,-1],[-.52,-.1],[-.5,.45],[-.48,.9],[-.48,.9],[-.44,1],[-.44,1],[-.14,1.02],[.14,1],[.45,1],[.45,1],[.49,.9],[.49,.9],[.5,.45],[.53,-.1],[.54,-1]],same=ring.findIndex.bind(ring)
  const pos:number[]=[],col:number[]=[],st:number[]=[],idx:number[]=[],rows=n+3,w=ring.length
  for(let i=0;i<rows;i++){
    // The last rows close the tip, rounded by the sea.
    const t=Math.min(1,i/n),shrink=i>n?(i===n+1?.86:0):1,u=t*long+(i>n?(i===n+1?.28:.4):0),y1=top+(tip-top)*t*t
    ring.forEach(([v,h])=>{
      const k=same(q=>q[0]===v&&q[1]===h),r=rnd(i*1.7+a[0],k*3.1+a[1])-.5,s=rnd(Math.floor(i/3)+a[1],k<8?1:2)-.5,y=h>0?y1*h+r*.04+(h>=.9?s*.06:0):h===-1?-deep:-.1
      const side=v*width*shrink+(Math.abs(v)>.4?(r*.07+s*.16)*shrink:0)
      pos.push(a[0]+dx*u-dz*side,y*(i===n+2&&h>0?.72:1),a[1]+dz*u+dx*side);st.push(u/2.4+r*.03,(v*width+(h<.9?h*y1:0))/2.4)
      const wet=Math.max(0,Math.min(1,(y-.02)/.3)),pale=.86+.3*rnd(Math.floor(i/3),k+a[0]),c=wet<.5?[.075,.062,.03]:h>=.95?[.37*pale,.30*pale,.215*pale]:[.29*pale,.205*pale,.10*pale]
      col.push(...c)
    })
    if(i)for(let k=0;k<w-1;k++){if(ring[k][0]===ring[k+1][0]&&ring[k][1]===ring[k+1][1])continue;const q=(i-1)*w+k;idx.push(q,q+1,q+w,q+1,q+w+1,q+w)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function joined(list:T.BufferGeometry[]){
  const flat=list.map(g=>g.index?g.toNonIndexed():g),total=flat.reduce((n,g)=>n+g.getAttribute('position').count,0),out=new T.BufferGeometry()
  for(const [key,size] of [['position',3],['normal',3],['color',3],['uv',2]] as const){
    const data=new Float32Array(total*size);let at=0
    for(const g of flat){const q=g.getAttribute(key);data.set(q.array as Float32Array,at);at+=q.count*size}
    out.setAttribute(key,new T.BufferAttribute(data,size))
  }
  return out
}

/** A cloth of points laid on the cliff, as wide and as high as a cave. */
export function caveGeometry(height:Height,{x,z,turn,width,height:tall}:typeof caves[number],cut=18){
  const c=Math.cos(turn),s=Math.sin(turn),pos:number[]=[],st:number[]=[],idx:number[]=[]
  for(let j=0;j<=cut;j++)for(let i=0;i<=cut;i++){
    const u=(i/cut-.5)*width*1.5,y=-.5+(j/cut)*tall*1.3
    // From the sea inwards until the rock is as high as this row.
    let v=16
    while(v>-22&&!((height(x+c*u+s*v,z-s*u+c*v)||0)>=Math.max(.15,y)))v-=.25
    pos.push(x+c*u+s*(v+.5),y,z-s*u+c*(v+.5));st.push(i/cut,j/cut)
    if(i&&j){const q=j*(cut+1)+i;idx.push(q-cut-2,q-cut-1,q,q-cut-2,q,q-1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** A rosette of thick blades that bend under their weight. */
export function agaveGeometry(){
  const pos:number[]=[],col:number[]=[],st:number[]=[],idx:number[]=[],blades=22,cuts=5
  for(let b=0;b<blades;b++){
    const a=b*2.39996,lift=.28+1.05*b/blades,long=1.25-.35*b/blades,w=.105,c=Math.cos(a),s=Math.sin(a),q=pos.length/3
    let r=.05,y=.1,angle=lift
    for(let i=0;i<=cuts;i++){
      const t=i/cuts,wide=w*(t<.35?.75+t*.7:1-Math.pow((t-.35)/.65,1.6))
      for(const e of [-1,0,1]){pos.push(c*r-s*e*wide,y+(e?.045*(1-t):0),s*r+c*e*wide);st.push(0,0);const l=(e?1:.72)*(.8+.3*t);col.push(.19*l,.27*l,.20*l)}
      if(i)for(const e of [0,1]){const k=q+(i-1)*3+e;idx.push(k,k+3,k+1,k+1,k+3,k+4)}
      r+=Math.cos(angle)*long/cuts;y+=Math.sin(angle)*long/cuts;angle-=.10+.05*rnd(b,3)*3
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function calasVida(scene:T.Scene,height:Height,cove:ReturnType<typeof coveKit>,moored:ReturnType<typeof mooredFleet>,people:People,obstacles:Obstacle[]){
  const {pads,site,plain,lime,worn,grey,dark,clay,old,rubble}=cove,ground=(x:number,z:number)=>height(x,z)||0
  // Walls of small stones, the same size on every face.
  const tan=rubble.clone();tan.colorNode=(rubble.colorNode as ReturnType<typeof vec3>).mul(vec3(1.16,1,.82));tan.emissiveNode=(rubble.emissiveNode as ReturnType<typeof vec3>).mul(vec3(1.16,1,.82))
  const courses=(w:number,h:number,d:number)=>{const g=new T.BoxGeometry(w,h,d),q=g.getAttribute('uv');for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*(i<8?d:w)/3,q.getY(i)*h/3);return g}
  const post=(x:number,z:number,r:number)=>pads.push({x,z,r})
  {
    // Moles, apron and spur of Cala Salada.
    const stone=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide}),face=rockFace('caliza',{broad:6.5,fine:1.9,dip:0})
    const paint=attribute('color','vec3').mul(face.tint)
    stone.colorNode=paint;stone.normalNode=bentNormal(face.bend.mul(.8));stone.emissiveNode=paint.mul(vec3(.16,.135,.10)).mul(skyShare);stone.roughnessNode=mix(float(.45),float(.96),smoothstep(.05,.3,positionWorld.y))
    const list=moles.map(({a,b,width},i)=>moleGeometry(a,b,width,.92-.02*i,.42+.16*rnd(i,4)))
    for(let i=0;i<5;i++)list.push(moleGeometry(apron[i],apron[i+1],3.4,.98,.96,1.2))
    for(const {a,b} of moles)for(let t=.1;t<1;t+=.3)obstacles.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,radius:1.3,top:1})
    const mesh=new T.Mesh(joined(list),stone),group=new T.Group()
    mesh.receiveShadow=true;group.name='Muelles de Cala Salada';group.add(mesh)
    // Boulders of the spur.
    const n=150,rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.95,map:stoneMap(),color:0xc9b28c}),n),o=new T.Object3D(),tone=new T.Color()
    const shape=rocks.geometry.getAttribute('position') as T.BufferAttribute
    for(let i=0;i<shape.count;i++){const k=.78+.4*rnd(Math.round(shape.getX(i)*50),Math.round(shape.getY(i)*50+shape.getZ(i)*90));shape.setXYZ(i,shape.getX(i)*k,shape.getY(i)*k*.72,shape.getZ(i)*k)}
    rocks.geometry.computeVertexNormals()
    const dx=spur.b[0]-spur.a[0],dz=spur.b[1]-spur.a[1],l=Math.hypot(dx,dz)
    for(let i=0;i<n;i++){
      const t=rnd(i,1),v=(rnd(i,2)+rnd(i,7)-1)*spur.width*.62*(1-.35*t),r=.32+.55*rnd(i,3)**2
      o.position.set(spur.a[0]+dx*t-dz/l*v,Math.max(-.3,1-.55*t-Math.abs(v)*.34)-r*.35,spur.a[1]+dz*t+dx/l*v);o.rotation.set(rnd(i,4)*3,rnd(i,5)*6,rnd(i,6)*3);o.scale.setScalar(r);o.updateMatrix()
      rocks.setMatrixAt(i,o.matrix);rocks.setColorAt(i,tone.setScalar(.72+.5*rnd(i,8)))
    }
    rocks.computeBoundingSphere();rocks.receiveShadow=true;group.add(rocks)
    for(const t of [.2,.5,.85])obstacles.push({x:spur.a[0]+dx*t,z:spur.a[1]+dz*t,radius:3,top:1})
    const k=kit(),rust=plain(0x6e4a33,.9)
    // Crooked stakes for the lines, and an iron mooring cone.
    moles.forEach(({a,b},i)=>{for(const t of i%3===1?[.55]:[.5,.9]){
      const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,h=.28+.5*rnd(i,t*9)
      k.add(new T.CylinderGeometry(.028,.045,h+.4,7).rotateZ(.34*(rnd(t,i)-.5)).rotateX(.3*(rnd(i,t*5)-.5)),rnd(i,t)<.5?old:rust,x+.5*(rnd(i,2)-.5),.6+h/2-.2,z)
    }})
    k.add(new T.CylinderGeometry(.13,.4,.42,14),grey,moles[8].b[0]*.72+moles[8].a[0]*.28,.94,moles[8].b[1]*.72+moles[8].a[1]*.28)
    // Wall of the bank, with the doors of two stores.
    for(let i=1;i<terrace.length;i++){
      const [a,b]=terrace[i-1],[c,d]=terrace[i],long=Math.hypot(c-a,d-b),turn=Math.atan2(b-d,c-a)
      k.add(courses(long+.25,4.1,.5),tan,(a+c)/2,1.15,(b+d)/2,turn)
      k.add(new T.BoxGeometry(long+.3,.16,.75),worn,(a+c)/2,3.25,(b+d)/2,turn)
      if(i<4)k.add(new T.BoxGeometry(2.2,1.9,.1),old,(a+c)/2-.27*Math.sin(turn),1.9,(b+d)/2-.27*Math.cos(turn),turn)
    }
    group.add(k.done('Estacas y muro'));site(group,-9640,-9918,2600)
  }
  {
    // The pink house on its rock, the stone terrace of the garden, the deck.
    const k=kit(),rose=plain(0xd9828a,.92),faded=plain(0xdd9c9e,.94),boards=plain(0x9c8f80,.9),water=plain(0x55b4c4,.15),cream=plain(0xd9b58d,.95)
    const base=Math.max(...pink.south.map(([x,z])=>ground(x,z))),low=Math.min(...[...pink.south,...pink.garden,...pink.deck].map(([x,z])=>ground(x,z)))-1.5
    const g=Math.min(base,low+4.5),lip=(plan:readonly P[],y:number,m:T.Material)=>plan.forEach(([a,b],i)=>{const [c,d]=plan[(i+1)%plan.length],l=Math.hypot(c-a,d-b);k.add(new T.BoxGeometry(l+.3,.55,.3),m,(a+c)/2,y+.22,(b+d)/2,Math.atan2(b-d,c-a))})
    const part=(plan:readonly P[],top:number,m:T.Material,roof=faded)=>{k.prism(plan,low,top,m);k.prism(plan,top,top+.06,roof);lip(plan,top,m)}
    part(pink.south,g+5.6,rose);part(pink.middle,g+7.6,rose);part(pink.porch,g+7.9,rose,cream);part(pink.tower,g+9.6,rose)
    k.prism(pink.deck,low,g+5.4,rubble);k.prism(pink.deck,g+5.4,g+5.5,boards);k.prism(pink.pool,g+5.5,g+5.54,water)
    k.prism(pink.garden,low,g+3.3,tan,3.6);lip(pink.garden,g+3.2,worn)
    // Openings: a slit, a small square and a door on the face to the cove.
    const hole=(a:P,b:P,t:number,y:number,w:number,h:number)=>{const turn=Math.atan2(a[1]-b[1],b[0]-a[0]);k.add(new T.BoxGeometry(w,h,.5),dark,a[0]+(b[0]-a[0])*t,g+y,a[1]+(b[1]-a[1])*t,turn)}
    const [s0,s1,s2]=pink.south,[,,,m3]=pink.middle,m0=pink.middle[0]
    hole(s0,s1,.5,3.9,2.3,.42);hole(s0,s1,.62,2.2,.5,.5);hole(s1,s2,.3,4,.5,1.3);hole(s1,s2,.72,4,.5,1.3)
    hole(m3,m0,.3,5.6,2.6,2);hole(m3,m0,.72,5.5,.9,1.9);hole(m3,m0,.5,2.6,1,1);hole(pink.tower[3],pink.tower[2],.5,8,1.6,1.3);hole(pink.tower[0],pink.tower[3],.5,8,1.9,1.4)
    site(k.done('Casa rosa de Cala Salada'),-9578,-10026,5000)
    post(-9578,-10014,9);post(-9575,-10024,9);post(-9572,-10038,9);cove.skyline.push({x:-9577,z:-10018,top:g+7.6,radius:8,color:0xd9707f})
  }
  {
    // Caves: the rock sinks into the dark, further behind the nearer one looks.
    // Nothing shines in there: its own light, that of the sky at the mouth.
    const shade=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    const look=positionWorld.sub(cameraPosition).normalize(),p=uv().sub(vec2(.5,0)).mul(vec2(3,1.3)),rough=mx_noise_float(positionWorld.mul(.42)).mul(.15).add(mx_noise_float(positionWorld.mul(1.5)).mul(.035))
    /** Under 1 inside an arch that leans, with the noise of the rock. */
    const arch=(at:ReturnType<typeof vec2>)=>vec2(at.x.add(at.y.mul(.16)),at.y.max(0).pow(1.05)).length().add(rough)
    const mouth=arch(p as unknown as ReturnType<typeof vec2>),deep=arch(p.mul(1.12).add(vec2(look.x.mul(-.3),.1)) as unknown as ReturnType<typeof vec2>)
    const wall=vec3(.23,.165,.10).mul(rockFace('caliza',{broad:9,fine:2.8,dip:.24}).tint)
    shade.colorNode=mix(vec3(.010,.008,.007),wall,smoothstep(.74,1.08,deep)).mul(skyShare)
    shade.opacityNode=smoothstep(.965,1,mouth).oneMinus()
    for(const c of caves){
      const mesh=new T.Mesh(caveGeometry(height,c),shade),group=new T.Group()
      mesh.renderOrder=1;group.name='Cueva de Cala Codolar';group.add(mesh);site(group,c.x,c.z,2600)
    }
  }
  {
    // Cala Gració: huts for the boats and the walls of the two gardens.
    const k=kit()
    for(const {x,z,turn,width:w,depth:d,height:h,red} of huts){
      const y=ground(x,z),c=Math.cos(turn),s=Math.sin(turn),box=(m:T.Material,u:number,t:number,v:number,a:number,b:number,e:number)=>k.add(new T.BoxGeometry(a,b,e),m,x+c*u+s*v,y+t,z-s*u+c*v,turn)
      box(red?lime:rubble,0,h/2-.6,0,w,h+1.2,d);box(red?clay:worn,0,h+.08,0,w+.5,.18,d+.5)
      for(const u of w>5?[-w/4,w/4]:[0])for(const v of [-1,1])box(old,u,1.05,v*(d/2+.02),1.7,2.1,.08)
      post(x,z,3.5)
    }
    for(const line of walls)for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.ceil(l/3.5)
      for(let j=0;j<n;j++){const t=(j+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t;k.add(courses(l/n+.2,2.9,.45),rubble,x,ground(x,z)+.35,z,Math.atan2(b-d,c-a))}
    }
    site(k.done('Casetas y muros de Cala Gració'),-10390,-8000,2600)
  }
  {
    const leaf=new T.MeshStandardNodeMaterial({roughness:.7,side:T.DoubleSide}),green=attribute('color','vec3')
    leaf.colorNode=green;leaf.emissiveNode=green.mul(.22).mul(skyShare)
    const blades=agaveGeometry(),float=new T.SphereGeometry(.24,12,8),yellow=plain(0xe3a713,.5),o=new T.Object3D()
    const strew=(name:string,g:T.BufferGeometry,m:T.Material,list:readonly P[],reach:number,y:(x:number,z:number)=>number,size:(x:number,z:number)=>number)=>{
      for(const west of [false,true]){
        const own=list.filter(([x])=>x< -12000===west),parts=west?[own]:[own.filter(([x])=>x> -10000),own.filter(([x])=>x<= -10000)]
        for(const part of parts)if(part.length){
          const mesh=new T.InstancedMesh(g,m,part.length),group=new T.Group()
          part.forEach(([x,z],i)=>{o.position.set(x,y(x,z),z);o.rotation.set(0,rnd(x,z)*6.28,0);o.scale.setScalar(size(x,z));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
          mesh.computeBoundingSphere();group.name=name;group.add(mesh);site(group,part[0][0],part[0][1],reach)
        }
      }
    }
    strew('Agaves',blades,leaf,agaves,700,(x,z)=>ground(x,z)-.1,(x,z)=>.95+.7*rnd(z,x))
    strew('Boyas de baño',float,yellow,buoys,900,()=>.04,()=>1)
  }
  for(const b of boats){
    moored.add(b.kind,b.x,b.z,b.turn,b.length,b.tone,b.dry?ground(b.x,b.z):undefined)
    if(!b.dry)for(const t of [-.3,0,.3])obstacles.push({x:b.x+Math.sin(b.turn)*b.length*t,z:b.z+Math.cos(b.turn)*b.length*t,radius:b.length*.2})
  }
  for(const b of beaches)people.beach({...b,clear:[...boats.filter(q=>q.dry).map(q=>({x:q.x,z:q.z,r:3.2})),...huts.map(h=>({x:h.x,z:h.z,r:3.5}))]})
  // Two on the moles and one fishing off the last of them.
  const roll=dice(77)
  for(const [n,t,posture] of [[0,.55,'de-pie'],[4,.4,'rodillas'],[5,.35,'sentado'],[3,.8,'visera']] as const){
    const {a,b}=moles[n],x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
    people.add({...person(posture,x,z,Math.atan2(b[0]-a[0],b[1]-a[1])+.4*(roll()-.5),roll,.86),afloat:true})
  }
}
