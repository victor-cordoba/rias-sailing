// People on the beaches: sunbathers, bathers, towels and parasols. Invented
// figures over the CC0 body of MakeHuman (scripts/gente), nobody in
// particular. One mesh for each posture and distance holds everybody in that
// posture, so a crowd costs as many draws as postures it has in view. They
// go home at night and under a storm.
import * as T from 'three/webgpu'
import {attribute,float,mix,smoothstep,texture,uv,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {nightfall,skyShare,sunShare,sunward} from './daylight.ts'

export const postures=['de-pie','en-jarras','visera','charla','boca-arriba','boca-abajo','codos','sentado','rodillas','nadando'] as const
export type Posture=typeof postures[number]
type Height=(x:number,z:number)=>number
type P=readonly [x:number,z:number]
type Dye=readonly [number,number,number]
/** `y` over the ground, or over the water when `afloat`. */
export type Person={posture:Posture,x:number,z:number,turn:number,y:number,afloat:boolean,cloth:Dye,skin:number,hair:number,size:number}
export type Cloth={kind:'toalla'|'sombrilla',x:number,z:number,turn:number,colour:Dye,second:number}
export type Beach={
  /** Corners of the dry sand, in metres of the map, in any order of turn. */
  sand:readonly P[]
  /** How many on the sand and how many in the water. */
  people:number,bathers?:number,parasols?:number,seed?:number
  /** Places to leave alone: beds, huts, slips. */
  clear?:readonly {x:number,z:number,r:number}[]}

const standing:readonly Posture[]=['de-pie','charla','en-jarras','visera'],resting:readonly Posture[]=['boca-arriba','sentado','boca-abajo','rodillas','codos','boca-arriba']
const wool:readonly Dye[]=[[.02,.05,.16],[.45,.02,.03],[.02,.02,.025],[.02,.25,.30],[.72,.30,.03],[.60,.60,.56],[.05,.16,.07],[.55,.08,.25],[.08,.22,.55],[.30,.05,.22]]
const canvas:readonly Dye[]=[[.62,.03,.03],[.02,.12,.42],[.03,.30,.16],[.72,.36,.02],[.02,.32,.42],[.50,.06,.24],[.75,.72,.64],[.10,.05,.28]]

/** Repeatable numbers between 0 and 1. */
export function dice(seed:number){
  let a=seed*2654435761>>>0||1
  return ()=>{a=a+0x6d2b79f5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
export function within(plan:readonly P[],x:number,z:number){
  let inside=false
  for(let i=0,j=plan.length-1;i<plan.length;j=i++){
    const [a,b]=plan[i],[c,d]=plan[j]
    if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside
}
const dry=(y:number)=>y>.3&&y<7

/** Somebody with an outfit of their own. */
export function person(posture:Posture,x:number,z:number,turn:number,roll:()=>number,y=0,afloat=false):Person{
  const skin=roll()
  return {posture,x,z,turn,y,afloat,cloth:wool[Math.floor(roll()*wool.length)],skin:skin<.86?.04+skin*.42:.55+(skin-.86)*2.4,hair:skin>.86?0:Math.floor(roll()*5),size:.95+.1*roll()}
}

/** Groups on their towels, some under a parasol, a few on their feet by the
 *  water and others in it. Always the same for the same beach. */
export function crowd({sand,people,bathers=0,parasols=0,seed=1,clear=[]}:Beach,height:Height){
  const roll=dice(seed),folk:Person[]=[],cloths:Cloth[]=[],taken:{x:number,z:number,r:number}[]=[...clear]
  const xs=sand.map(p=>p[0]),zs=sand.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  const free=(x:number,z:number,r:number)=>within(sand,x,z)&&dry(height(x,z))&&taken.every(t=>Math.hypot(t.x-x,t.z-z)>t.r+r)
  const spot=(r:number)=>{
    for(let n=0;n<60;n++){const x=x0+roll()*(x1-x0),z=z0+roll()*(z1-z0);if(free(x,z,r))return {x,z}}
  }
  /** Towards the water: where the sand goes down. */
  const seaward=(x:number,z:number)=>{
    const d=7,h=(a:number,b:number)=>{const y=height(x+a,z+b);return Number.isFinite(y)?Math.max(-1,Math.min(6,y)):0}
    return Math.atan2(h(-d,0)-h(d,0),h(0,-d)-h(0,d))
  }
  let shades=0
  for(let tries=0;folk.length<people&&tries<people*3;tries++){
    const left=people-folk.length,many=Math.min(left,roll()<.3?1:roll()<.75?2:3)
    if(roll()<.16){
      const at=spot(1)
      if(!at)continue
      const side=roll()*6.28,pair=Math.min(2,many)
      taken.push({...at,r:1.1})
      // Two who talk face each other; one alone looks at the sea.
      for(let i=0;i<pair;i++){
        const a=side+i*Math.PI,x=at.x+(pair>1?Math.sin(a)*.55:0),z=at.z+(pair>1?Math.cos(a)*.55:0)
        folk.push(person(standing[Math.floor(roll()*4)],x,z,pair>1?a+Math.PI+(roll()-.5)*.5:seaward(x,z)+(roll()-.5)*.8,roll))
      }
      continue
    }
    const r=.55+many*.55,at=spot(r)
    if(!at)continue
    taken.push({...at,r})
    const sea=seaward(at.x,at.z)+(roll()-.5)*.9,c=Math.cos(sea),s=Math.sin(sea),put=(u:number,v:number):P=>[at.x+c*u+s*v,at.z-s*u+c*v]
    for(let i=0;i<many;i++){
      const [x,z]=put((i-(many-1)/2)*1.12,(roll()-.5)*.35),turn=sea+(roll()-.5)*.18
      cloths.push({kind:'toalla',x,z,turn,colour:canvas[Math.floor(roll()*canvas.length)],second:roll()})
      folk.push(person(resting[Math.floor(roll()*resting.length)],x,z,turn,roll))
    }
    if(shades<parasols&&roll()<.62){
      const [x,z]=put((many/2+.1)*(roll()<.5?-1:1),-.75)
      cloths.push({kind:'sombrilla',x,z,turn:roll()*6.28,colour:canvas[Math.floor(roll()*canvas.length)],second:roll()});shades++
    }
  }
  for(let n=0,tries=0;n<bathers&&tries<bathers*80;tries++){
    const x=x0-26+roll()*(x1-x0+52),z=z0-26+roll()*(z1-z0+52)
    if(within(sand,x,z)||height(x,z)>0||taken.some(t=>Math.hypot(t.x-x,t.z-z)<1.6))continue
    let shore=99
    for(let i=0,j=sand.length-1;i<sand.length;j=i++){
      const [a,b]=sand[j],[c,d]=sand[i],l=Math.hypot(c-a,d-b)||1,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l/l))
      shore=Math.min(shore,Math.hypot(x-a-t*(c-a),z-b-t*(d-b)))
    }
    if(shore>24)continue
    taken.push({x,z,r:0})
    // On foot up to the chest; further out they swim.
    folk.push(shore<13?person(standing[Math.floor(roll()*4)],x,z,roll()*6.28,roll,-Math.min(1.2,.35+shore*.075),true):person('nadando',x,z,roll()*6.28,roll,0,true))
    n++
  }
  return {folk,cloths}
}

type Level={geometry:T.BufferGeometry}
/** Reads public/gente/playa.bin: three meshes for each posture. */
export function readPeople(bytes:ArrayBuffer){
  const view=new DataView(bytes)
  if(view.getUint32(0)!==0x47454e31)throw Error('Gente de playa inválida')
  const size=view.getUint32(4,true),list=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,8,size))) as {nombre:Posture,alto:number,mallas:[number,number][]}[]
  let at=8+size
  return new Map(list.map(({nombre,alto,mallas})=>[nombre,{height:alto,levels:mallas.map(([count,corners]):Level=>{
    const p=new Float32Array(count*3),n=new Float32Array(count*3),t=new Float32Array(count*2),mark=new Uint8Array(count*4)
    for(let i=0;i<count;i++,at+=20){
      for(let k=0;k<3;k++){p[3*i+k]=view.getInt16(at+2*k,true)/10000;n[3*i+k]=view.getInt8(at+8+k)/127}
      t[2*i]=view.getUint16(at+12,true)/65535;t[2*i+1]=view.getUint16(at+14,true)/65535
      for(let k=0;k<4;k++)mark[4*i+k]=view.getUint8(at+16+k)
    }
    const index=new Uint16Array(bytes.slice(at,at+2*corners)),g=new T.BufferGeometry()
    at+=2*corners+(-2*corners&3)
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(t,2))
    g.setAttribute('mark',new T.BufferAttribute(mark,4,true));g.setIndex(new T.BufferAttribute(index,1))
    return {geometry:g}
  })}]))
}

/** Towel with its folds, or parasol of eight gores; `mark` says which of the
 *  two colours, and what is pole. */
export function clothGeometry(kind:Cloth['kind']){
  const p:number[]=[],mark:number[]=[]
  const quad=(a:number[],b:number[],c:number[],d:number[],second:number,pole=0)=>{for(const q of [a,b,c,a,c,d]){p.push(...q);mark.push(second*255,pole*255,0,0)}}
  if(kind==='toalla'){
    const nx=8,nz=5,at=(i:number,j:number)=>{const x=(i/nx-.5)*.98,z=(j/nz-.5)*1.9;return [x+.02*Math.sin(z*5),.022+.012*Math.sin(x*9+z*4)+.01*Math.sin(z*11-x*5),z+.03*Math.sin(x*6)]}
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),i===1||i===3||i===4||i===6?1:0)
  }else{
    const ring=[[0,2.16],[.42,2.10],[.78,1.96],[1.04,1.74]],gores=8,cuts=3,lean=.16
    const at=(k:number,a:number)=>{
      const [r,y]=ring[k],inner=(a*gores/(2*Math.PI)%1+1)%1,sag=k===3?.055*Math.sin(inner*Math.PI):0,pull=1-(.035*k/3)*Math.sin(inner*Math.PI)
      return [Math.cos(a)*r*pull,y+sag+Math.cos(a)*r*lean,Math.sin(a)*r*pull]
    }
    for(let i=0;i<gores*cuts;i++)for(let k=0;k<3;k++){const a=i*2*Math.PI/gores/cuts,b=(i+1)*2*Math.PI/gores/cuts;quad(at(k,a),at(k,b),at(k+1,b),at(k+1,a),Math.floor(i/cuts)%2)}
    for(let i=0;i<5;i++){const a=i*2*Math.PI/5,b=(i+1)*2*Math.PI/5,r=.017,q=(t:number,y:number)=>[Math.cos(t)*r,y,Math.sin(t)*r];quad(q(a,-.3),q(a,2.2),q(b,2.2),q(b,-.3),0,1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('mark',new T.BufferAttribute(new Uint8Array(mark),4,true))
  g.computeVertexNormals()
  return g
}

// Metres to which the first two meshes reach, where people stop being drawn,
// and how many of each at most.
const reach=[26,105,750],most=[6,44,360]
const far:Record<Posture,Posture>={'de-pie':'de-pie','en-jarras':'de-pie',visera:'de-pie',charla:'de-pie','boca-arriba':'boca-abajo','boca-abajo':'boca-abajo',codos:'boca-abajo',sentado:'rodillas',rodillas:'rodillas',nadando:'nadando'}

export function beachPeople(scene:T.Scene,height:Height){
  const folk:Person[]=[],cloths:Cloth[]=[],root=new T.Group()
  root.name='Gente de playa'
  scene.add(root)
  let asked=false,stale=true
  const meshes=new Map<string,T.InstancedMesh>()
  let stature=new Map<Posture,number>()
  function pool(key:string,geometry:T.BufferGeometry,material:T.Material,size:number){
    const own=geometry.clone(),dye=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
    dye.setUsage(T.DynamicDrawUsage);own.setAttribute('dye',dye)
    const mesh=new T.InstancedMesh(own,material,size)
    mesh.name='Gente de playa · '+key;mesh.count=0;mesh.visible=false
    // The list only holds what is in view.
    mesh.frustumCulled=false
    root.add(mesh);meshes.set(key,mesh)
  }
  async function arrive(){
    asked=true
    const [bytes,map]=await Promise.all([
      fetch(stamped('./gente/playa.bin')).then(r=>{if(!r.ok)throw Error(String(r.status));return r.arrayBuffer()}),
      new T.TextureLoader().loadAsync(stamped('./gente/playa.webp'))])
    map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4
    const shapes=readPeople(bytes)
    stature=new Map([...shapes].map(([k,v])=>[k,v.height]))
    const dye=attribute('dye','vec4'),mark=attribute('mark','vec4'),sheet=texture(map,uv()),hairy=smoothstep(.4,.6,mark.y)
    const tone=dye.w.fract(),kind=dye.w.floor()
    const skin=sheet.rgb.mul(mix(vec3(.98,.86,.74),vec3(.20,.115,.07),tone))
    const suit=dye.rgb.mul(sheet.r).mul(1.15)
    const shade=mix(vec3(.022,.014,.010),vec3(.50,.33,.15),kind.div(4).pow(2)).mul(sheet.r.mul(2.2))
    const body=new T.MeshStandardNodeMaterial({roughness:.6,alphaTest:.45})
    const worn=smoothstep(.55,.90,sheet.a).oneMinus(),paint=mix(mix(skin,suit,worn),shade,hairy).mul(mix(.35,1,mark.x))
    body.colorNode=paint
    body.opacityNode=mix(float(1),sheet.a,hairy)
    // Light thrown back by the sand.
    body.emissiveNode=paint.mul(vec3(.17,.14,.10)).mul(mark.x).mul(skyShare)
    body.name='Gente de playa'
    for(const [name,{levels}] of shapes)levels.forEach(({geometry},l)=>{if(l<2||far[name]===name)pool(name+' · '+l,geometry,body,most[l])})
    const canvasy=new T.MeshStandardNodeMaterial({roughness:.85,side:T.DoubleSide}),print=mix(mix(dye.rgb,mix(vec3(.72,.70,.64),vec3(.72,.46,.05),smoothstep(.77,.79,dye.w)),mark.x.mul(smoothstep(.24,.26,dye.w))),vec3(.55),mark.y)
    canvasy.colorNode=print
    canvasy.emissiveNode=print.mul(vec3(.20,.18,.14)).mul(skyShare)
    for(const kind of ['toalla','sombrilla'] as const)pool(kind,clothGeometry(kind),canvasy,360)
    // The shadow of the sun only follows the boat: here it is a soft stain.
    const stain=new T.MeshBasicNodeMaterial({color:0x000000,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    const edge=uv().sub(.5).mul(2).length()
    stain.colorNode=vec3(.10,.085,.07);stain.opacityNode=smoothstep(dye.x,1,edge).oneMinus().mul(dye.y)
    const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
    pool('sombra',ground,stain,420)
    meshes.get('sombra')!.renderOrder=1
    stale=true
  }

  const eye=new T.Vector3(),ahead=new T.Vector3(),lastEye=new T.Vector3(1e9,0,0),lastAhead=new T.Vector3(),lastSun=new T.Vector3()
  const pose=new T.Object3D(),slope=new T.Quaternion(),spin=new T.Quaternion(),up=new T.Vector3(0,1,0),normal=new T.Vector3()
  let lastFov=0,lastLevel=0,wasOut=false
  function ground(x:number,z:number,y:number,turn:number){
    const d=.9,a=height(x-d,z),b=height(x+d,z),c=height(x,z-d),e=height(x,z+d)
    normal.set(Number.isFinite(a-b)?a-b:0,2*d,Number.isFinite(c-e)?c-e:0).normalize()
    if(normal.y<.9)normal.set(0,1,0)
    pose.position.set(x,y,z)
    pose.quaternion.copy(slope.setFromUnitVectors(up,normal)).multiply(spin.setFromAxisAngle(up,turn))
  }
  function push(key:string,r:number,g:number,b:number,w:number){
    const mesh=meshes.get(key)
    if(!mesh||mesh.count>=mesh.instanceMatrix.count)return
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count,pose.matrix)
    mesh.geometry.getAttribute('dye').setXYZW(mesh.count++,r,g,b,w)
  }
  function stainAt(x:number,z:number,y:number,long:number,wide:number,away:number,soft:number,dark:number){
    const s=sunward.value,flat=Math.hypot(s.x,s.z)||1,ux=-s.x/flat,uz=-s.z/flat
    ground(x+ux*away,z+uz*away,y,Math.atan2(ux,uz))
    pose.position.y=(height(pose.position.x,pose.position.z)||y)+.03
    pose.scale.set(wide,1,long)
    push('sombra',soft,dark*Math.min(1,sunShare.value),0,0)
  }
  /** Chooses who is drawn and how for this camera. Cheap when it is still. */
  function update(camera:T.PerspectiveCamera,level:number){
    const out=nightfall.value<.5&&skyShare.value>.6
    camera.getWorldPosition(eye)
    if(!asked){
      if(!out||!folk.some(f=>Math.hypot(f.x-eye.x,f.z-eye.z)<reach[2]*1.6))return
      void arrive().catch(()=>console.warn('Playas sin gente'))
      return
    }
    if(!meshes.size)return
    camera.getWorldDirection(ahead)
    if(!stale&&out===wasOut&&eye.distanceToSquared(lastEye)<1&&ahead.dot(lastAhead)>.9976&&Math.abs(camera.fov/camera.zoom-lastFov)<.5&&Math.abs(level-lastLevel)<.03&&lastSun.distanceToSquared(sunward.value)<1e-4)return
    stale=false;wasOut=out
    lastEye.copy(eye);lastAhead.copy(ahead);lastFov=camera.fov/camera.zoom;lastLevel=level;lastSun.copy(sunward.value)
    for(const m of meshes.values())m.count=0
    if(out){
      const high=Math.tan(camera.fov*Math.PI/360)/camera.zoom,zoom=Math.min(1.5,high/.477),half=Math.atan(high*Math.hypot(1,camera.aspect))+.1
      const seen=<V extends {x:number,z:number}>(list:readonly V[],limit:number)=>{
        const near:{v:V,d:number}[]=[]
        for(const v of list){
          const dx=v.x-eye.x,dz=v.z-eye.z,d=Math.hypot(dx,dz)
          if(d*zoom>limit)continue
          if(d>6){const dy=-eye.y;if(Math.acos(Math.max(-1,Math.min(1,(dx*ahead.x+dy*ahead.y+dz*ahead.z)/Math.hypot(d,dy))))>half+.15)continue}
          near.push({v,d:d*zoom})
        }
        return near.sort((a,b)=>a.d-b.d)
      }
      const sun=sunward.value,slant=Math.min(2.4,Math.hypot(sun.x,sun.z)/Math.max(.2,sun.y))
      for(const {v:f,d} of seen(folk,reach[2])){
        const y=f.afloat?level+f.y:(height(f.x,f.z)||0)+f.y
        // The tide of the Rías reaches the lower sand.
        if(!f.afloat&&y<level+.08)continue
        if(f.afloat){pose.position.set(f.x,y,f.z);pose.quaternion.setFromAxisAngle(up,f.turn)}
        else if(standing.includes(f.posture)){pose.position.set(f.x,y,f.z);pose.quaternion.setFromAxisAngle(up,f.turn)}
        else ground(f.x,f.z,y,f.turn)
        pose.scale.setScalar(f.size)
        let at=d<reach[0]?0:d<reach[1]?1:2
        while(at<2){const m=meshes.get(f.posture+' · '+at)!;if(m.count<m.instanceMatrix.count)break;at++}
        push((at<2?f.posture:far[f.posture])+' · '+at,...f.cloth,f.hair+Math.min(.95,f.skin))
        if(f.afloat||d>300||f.y>.1)continue
        const tall=stature.get(f.posture)??1,foot=standing.includes(f.posture)
        if(foot)stainAt(f.x,f.z,y,.5+tall*slant,.62,tall*slant/2,.25,.55)
        else stainAt(f.x,f.z,y,1+tall*slant*.7,1,.1+tall*slant*.3,.1,.42)
      }
      for(const {v:c,d} of seen(cloths,reach[2]*.8)){
        const y=height(c.x,c.z)||0
        if(y<level+.08)continue
        if(c.kind==='sombrilla'){
          if(d<400)stainAt(c.x,c.z,y,2.05,2.05,1.9*slant,.82,.55)
          pose.position.set(c.x,y,c.z);pose.quaternion.setFromAxisAngle(up,c.turn)
        }else ground(c.x,c.z,y,c.turn)
        pose.scale.setScalar(1)
        push(c.kind,...c.colour,c.second)
      }
    }
    for(const m of meshes.values()){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=true
      m.geometry.getAttribute('dye').needsUpdate=true
    }
  }
  return {
    /** Fills a beach. See `Beach`. */
    beach(plan:Beach){const c=crowd(plan,height);folk.push(...c.folk);cloths.push(...c.cloths);stale=true},
    /** Somebody in particular, such as at the end of a jetty. */
    add(...list:Person[]){folk.push(...list);stale=true},
    parasol(...list:Cloth[]){cloths.push(...list);stale=true},
    update,folk,cloths
  }
}
export type People=ReturnType<typeof beachPeople>
