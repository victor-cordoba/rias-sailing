import {fromCollar,crewShadowLayer} from './crew-visor.ts'
import {stamped} from './assets.ts'
import * as T from 'three/webgpu'
import {dress,type Body} from './crew-body.ts'
import {build,greeting,type Pose,type Role} from './crew-greet.ts'
import type {V} from './crew-frames.ts'
import {noise} from './noise.ts'

// One of the modelled crew on their feet. The file on board has the fists
// closed around a tiller; `<id>-manos.bin` brings the fingers at ease and,
// on the right hand, open for the greeting. See scripts/tripulacion/hands.py.
// The clothes creased on a seat too: `drape` holds the same cloth simulated
// on the standing body, from scripts/tripulacion/drape.py.
export type Hands={index:Uint16Array,ease:Int16Array,easeNormal:Int8Array,greet:Int16Array,greetNormal:Int8Array,lap:Uint16Array,
  drape?:{index:Uint16Array,offset:Int16Array,normal:Int8Array}}

// A new model can come aboard before its hands: the fists stay closed.
export const fists:Hands={index:new Uint16Array(),ease:new Int16Array(),easeNormal:new Int8Array(),
  greet:new Int16Array(),greetNormal:new Int8Array(),lap:new Uint16Array()}

export function parseHands(data:ArrayBuffer):Hands{
  const view=new DataView(data)
  if(view.getUint32(0,true)!==0x314f4e4d)throw new Error('Manos ilegibles')
  const n=view.getUint32(4,true),up=(b:number)=>Math.ceil(b/4)*4
  let o=8
  const take=(bytes:number)=>{const from=o;o+=up(bytes);return data.slice(from,from+bytes)}
  const hands={index:new Uint16Array(take(2*n)),ease:new Int16Array(take(6*n)),easeNormal:new Int8Array(take(4*n)),
    greet:new Int16Array(take(6*n)),greetNormal:new Int8Array(take(4*n))}
  const lap=view.getUint32(o,true)
  o+=4
  const front={...hands,lap:new Uint16Array(take(2*lap))}
  if(o>=data.byteLength)return front
  const m=view.getUint32(o,true)
  o+=4
  return {...front,drape:{index:new Uint16Array(take(2*m)),offset:new Int16Array(take(6*m)),normal:new Int8Array(take(4*m))}}
}

// Starts one download per person; a failure is tried again a little later.
const stores=new Map<Role,{hands?:Hands}>()
export function handsFor(id:Role):Hands|undefined{
  const known=stores.get(id)
  if(known)return known.hands
  const store:{hands?:Hands}={}
  stores.set(id,store)
  if(typeof document!=='undefined')void fetch(stamped('./tripulacion/'+id+'-manos.bin')).then(r=>{
    if(r.status===404)return
    if(!r.ok)throw new Error('Manos '+r.status)
    return r.arrayBuffer()
  }).then(data=>{store.hands=data?parseHands(data):fists}).catch(()=>{setTimeout(()=>stores.delete(id),2500)})
}

// The hem of a jacket or a shirt that hangs instead of folding on a lap.
type Hem={colour:number,rough:number,top:number,bottom:number,edge?:number}
const hems:Partial<Record<Role,Hem>>={
  nemo:{colour:0xd59a2c,rough:.55,top:.10,bottom:-.105,edge:0x1d2f45},
  gabi:{colour:0xd3d5d6,rough:.75,top:.11,bottom:-.055},
  infiesta:{colour:0x46423f,rough:.95,top:.10,bottom:-.050},
  patoso:{colour:0xd9d9d4,rough:.9,top:.11,bottom:-.068},
  capitan:{colour:0x1b2740,rough:.92,top:.11,bottom:-.12}
}

function weave(){
  const n=64,data=new Uint8Array(4*n*n)
  let seed=917
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const v=150+(seed>>>27)*2+24*((i+(i>>6))%2)
    data.set([v,v,v,255],4*i)
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

// Copies: clearing the pontoon must not free what the boat still draws.
export function copied(body:Body){
  const geo=new T.BufferGeometry()
  const packs=new Map<T.InterleavedBuffer,T.InterleavedBuffer>()
  for(const [name,a] of Object.entries(body.geo.attributes)){
    if(!(a instanceof T.InterleavedBufferAttribute)){
      geo.setAttribute(name,(a as T.BufferAttribute).clone())
      continue
    }
    // Attributes that travel in one buffer keep sharing the copy.
    const pack=packs.get(a.data)??new T.InterleavedBuffer(a.data.array.slice(),a.data.stride)
    packs.set(a.data,pack)
    geo.setAttribute(name,new T.InterleavedBufferAttribute(pack,a.itemSize,a.offset,a.normalized))
  }
  return geo
}

// Seated at a tiller extension only one hand has something to hold. The
// other one opens and lies on the thigh.
export function atEase(body:Body,{index,ease,easeNormal}:Hands,bone='hand.L'):Body|undefined{
  if(!index.length||index[index.length-1]>=body.header.vertices)return
  const geo=copied(body),side=body.header.bones.indexOf(bone)
  geo.setIndex(body.geo.index!.clone())
  const skin=geo.getAttribute('skinIndex'),weight=geo.getAttribute('skinWeight')
  const raw=(name:'position'|'normal')=>{
    const a=geo.getAttribute(name)
    return a instanceof T.InterleavedBufferAttribute?{array:a.data.array,stride:a.data.stride,from:a.offset}:{array:a.array,stride:a.itemSize,from:0}
  }
  const p=raw('position'),n=raw('normal')
  index.forEach((q,i)=>{
    let held=false
    for(let k=0;k<4;k++)held||=skin.getComponent(q,k)===side&&weight.getComponent(q,k)>0
    if(held)for(let k=0;k<3;k++){
      p.array[p.stride*q+p.from+k]+=ease[3*i+k]*5e-6
      n.array[n.stride*q+n.from+k]=easeNormal[4*i+k]
    }
  })
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.6)
  return {...body,geo}
}

// At the wheel the skipper articulates the fingers independently of the hem.
export function onFeet(id:Role,body:Body,given:Hands,steering=false){
  // Hands of another version of the model would tear this one.
  const reach=given.index.length?given.index[given.index.length-1]:-1
  const fits=reach<body.header.vertices?given:fists,hands=steering?{...fists,lap:fits.lap,drape:fits.drape}:fits
  const {header}=body,frame=build(header.joints,header.box[0][1])
  const geo=copied(body)
  // Clothes without a drape of their own get a ring of cloth for a hem.
  const {drape}=hands,cut=drape?undefined:hems[id]
  // Only the front crumples on a lap: the back already hangs as it should.
  const seated=body.geo.getAttribute('position')
  const lap=new Set(Array.from(hands.lap).filter(i=>seated.getZ(i)<.015)),faces=body.geo.index!.array,kept=new Uint16Array(faces.length)
  let count=0
  for(let i=0;i<faces.length;i+=3){
    if(cut&&lap.has(faces[i])&&lap.has(faces[i+1])&&lap.has(faces[i+2]))continue
    kept.set([faces[i],faces[i+1],faces[i+2]],count)
    count+=3
  }
  geo.setIndex(new T.BufferAttribute(kept.slice(0,count),1))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.6)
  const first=hands.index[0],last=hands.index[hands.index.length-1]
  const own=(name:'position'|'normal')=>{
    const a=geo.getAttribute(name),store=a instanceof T.InterleavedBufferAttribute?a.data:a
    store.setUsage(T.DynamicDrawUsage)
    return {store,array:store.array,stride:store instanceof T.InterleavedBuffer?store.stride:store.itemSize}
  }
  const p=own('position'),n=own('normal')
  if(drape)drape.index.forEach((q,i)=>{for(let k=0;k<3;k++){
    p.array[p.stride*q+k]+=drape.offset[3*i+k]*2e-5
    n.array[n.stride*q+k]=drape.normal[4*i+k]
  }})
  const at=p.array.slice()
  let opened=-1
  function finger(open:number){
    if(!hands.index.length||Math.abs(open-opened)<.004)return
    opened=open
    const {index,ease,easeNormal,greet,greetNormal}=hands
    for(let i=0;i<index.length;i++)for(let k=0;k<3;k++){
      const q=index[i],a=ease[3*i+k],b=easeNormal[4*i+k]
      p.array[3*q+k]=at[3*q+k]+(a+(greet[3*i+k]-a)*open)*5e-6
      n.array[n.stride*q+k]=b+(greetNormal[4*i+k]-b)*open
    }
    for(const {store,stride} of [p,n]){
      store.clearUpdateRanges()
      store.addUpdateRange(first*stride,(last-first+1)*stride)
      store.needsUpdate=true
    }
  }
  const {mesh,solve}=dress({...body,geo})
  mesh.name='De pie · '+id
  mesh.castShadow=mesh.receiveShadow=true
  const group=new T.Group()
  group.add(mesh)
  const parts:{dispose():void}[]=[geo]
  let aboard:T.SkinnedMesh|undefined
  function firstPerson(on:boolean){
    if(on&&!aboard){
      aboard=fromCollar(mesh,header)
      group.add(aboard)
      parts.push(aboard.geometry)
    }
    if(aboard){
      aboard.visible=on
      mesh.layers.set(on?crewShadowLayer:0)
    }
  }
  function apply(pose:Pose){
    solve(pose.frames,pose.shafts,true)
    finger(pose.open)
  }
  const pose=(t:number,clock:number)=>apply(greeting(id,frame,t,clock))
  pose(-1,0)
  if(cut){
    const cloth=hem(cut),map=weave()
    const material=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:cut.rough,bumpMap:map,bumpScale:.25,side:T.DoubleSide})
    const skirt=new T.SkinnedMesh(cloth,material)
    skirt.name='Bajo · '+id
    skirt.bindMode=T.DetachedBindMode
    skirt.bind(mesh.skeleton,new T.Matrix4())
    skirt.frustumCulled=false
    skirt.castShadow=skirt.receiveShadow=true
    group.add(skirt)
    parts.push(cloth,material,map)
  }

  // Fit a ring of cloth around the hips as they stand, then carry it back
  // to the seated file so the same bones move both.
  function hem({colour,top,bottom,edge}:Hem){
    const around=144,rows=15,{bones}=header,m=mesh.skeleton.boneMatrices!
    const spotted=geo.getAttribute('position'),{count}=spotted
    const skin=geo.getAttribute('skinIndex').array,weight=geo.getAttribute('skinWeight').array
    const limb=bones.map(b=>/^(ua|fa|hand|clav)/.test(b)),spot=new T.Vector3(),sum=new T.Matrix4()
    const mixed=(bone:number[],share:number[])=>{
      sum.elements.fill(0)
      bone.forEach((b,i)=>{for(let k=0;k<16;k++)sum.elements[k]+=m[16*b+k]*share[i]})
      return sum
    }
    const reach=Array.from({length:rows},()=>new Float32Array(around)),hip=frame.hip,deep=.012
    for(let i=0;i<count;i++){
      if(lap.has(i))continue
      const s=[0,1,2,3].map(k=>weight[4*i+k]/255),b=[0,1,2,3].map(k=>skin[4*i+k])
      if(b.reduce((t,j,k)=>t+(limb[j]?s[k]:0),0)>.15)continue
      spot.fromBufferAttribute(spotted,i).applyMatrix4(mixed(b,s))
      const h=(spot.y-hip-bottom)/(top-bottom)*(rows-1)
      if(h<-1||h>rows)continue
      const a=(Math.atan2(spot.x,-(spot.z-deep))/(2*Math.PI)+1)%1*around,r=Math.hypot(spot.x,spot.z-deep)
      for(const row of [Math.floor(h),Math.ceil(h)])for(const c of [Math.floor(a),Math.ceil(a)]){
        if(row>=0&&row<rows)reach[row][c%around]=Math.max(reach[row][c%around],r)
      }
    }
    // Cloth bridges the hollows: round each ring, and let it hang straight.
    const soften=(ring:Float32Array,passes:number,raise:boolean)=>{
      for(let pass=0;pass<passes;pass++){
        const old=ring.slice()
        for(let i=0;i<around;i++)ring[i]=Math.max(raise?old[i]:0,(old[(i+around-1)%around]+2*old[i]+old[(i+1)%around])/4)
      }
    }
    for(const ring of reach){
      // Widest point of the neighbourhood first, so nothing shows through.
      const wide=Float32Array.from(ring,(_,i)=>{
        let r=0
        for(let k=-3;k<=3;k++)r=Math.max(r,ring[(i+k+around)%around])
        return r
      })
      const smoothed=wide.slice()
      soften(smoothed,30,true)
      soften(smoothed,30,false)
      ring.forEach((_,i)=>{ring[i]=Math.max(smoothed[i],wide[i]-.002)})
      soften(ring,6,false)
    }
    for(let row=rows-2;row>=0;row--)for(let i=0;i<around;i++)
      reach[row][i]=Math.max(reach[row][i],reach[row+1][i]-.006)
    const xyz:number[]=[],uv:number[]=[],rgb:number[]=[],index:number[]=[],si:number[]=[],sw:number[]=[]
    const bone=['pelvis','th1.L','th1.R','spine'].map(b=>bones.indexOf(b)),tone=new T.Color(),plain=new T.Color(colour)
    // An extra row turns the edge inwards, so the hem has a thickness.
    for(let row=-1;row<rows;row++)for(let i=0;i<around;i++){
      const u=i/around*2*Math.PI,q=Math.max(0,row),v=q/(rows-1),free=(1-v)**1.5
      // Soft pleats from the hem, and slanting creases where it gathers.
      const pleat=noise(u*4.2+9,v*1.3)+.5*noise(u*9+31,v*2+5)-.75
      const crease=(noise(u*5+17+3*v,v*9)-.5)*Math.sin(Math.PI*Math.min(1,v*1.15))
      const seam=T.MathUtils.smoothstep(i,0,12)*T.MathUtils.smoothstep(around-i,0,12)
      const fold=seam*(.024*free*pleat+.011*crease)
      let r=reach[q][i]+.005+.006*free+Math.max(-.004,fold)
      if(row===rows-1)r-=.022
      else if(row===rows-2)r-=.004
      if(row<0)r-=.012
      // Behind, the ring slips under the cloth that is kept.
      r-=.030*T.MathUtils.smoothstep(-Math.cos(u),-.25,.35)
      const x=r*Math.sin(u),z=deep-r*Math.cos(u),y=hip+bottom+(top-bottom)*v+.006*Math.sin(3*u)*free+(row<0?.004:0)
      const legs=.42*free,left=legs*T.MathUtils.smoothstep(-x,-.09,.09),back=.5*v
      const share=[1-legs-back,left,legs-left,back]
      spot.set(x,y,z).applyMatrix4(mixed(bone,share).invert())
      xyz.push(...spot.toArray() as V)
      uv.push(i/around*16,v*4)
      const dark=(.80+.2*Math.min(1,Math.max(0,fold*70+.65)))*(row<0?.5:1)*(row===rows-1?.45:row===rows-2?.8:1)
      tone.copy(edge!==undefined&&row<2?new T.Color(edge):plain)
      tone.multiplyScalar(dark)
      rgb.push(tone.r,tone.g,tone.b)
      si.push(...bone);sw.push(...share)
      if(row<0)continue
      const a=(row+1)*around+i,b=(row+1)*around+(i+1)%around
      index.push(a-around,b-around,a,b-around,b,a)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return {group,mesh,pose,solve,geo,firstPerson,height:frame.hip+frame.head+.24,dispose(){
    group.removeFromParent()
    for(const part of parts)part.dispose()
  }}
}
export type Standing=ReturnType<typeof onFeet>
