import * as T from 'three/webgpu'
import {dress,type Body} from './crew-body.ts'
import {build,greeting,type Pose,type Role} from './crew-greet.ts'
import type {V} from './crew-frames.ts'
import {noise} from './noise.ts'

// One of the modelled crew on their feet. The file on board has the fists
// closed around a tiller; `<id>-manos.bin` brings the fingers at ease and,
// on the right hand, open for the greeting. See scripts/tripulacion/hands.py.
export type Hands={index:Uint16Array,ease:Int16Array,easeNormal:Int8Array,greet:Int16Array,greetNormal:Int8Array,lap:Uint16Array}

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
  return {...hands,lap:new Uint16Array(take(2*lap))}
}

// The hem of a jacket or a shirt that hangs instead of folding on a lap.
type Hem={colour:number,rough:number,top:number,bottom:number,edge?:number,print?:boolean}
const hems:Partial<Record<Role,Hem>>={
  nemo:{colour:0xd59a2c,rough:.55,top:.10,bottom:-.105,edge:0x1d2f45},
  gabi:{colour:0xd3d5d6,rough:.75,top:.11,bottom:-.085},
  infiesta:{colour:0xb09a78,rough:.92,top:.10,bottom:-.085,print:true},
  patoso:{colour:0xd9d9d4,rough:.9,top:.11,bottom:-.095},
  capitan:{colour:0x1b2740,rough:.92,top:.11,bottom:-.12}
}

// Reads the colour map of a model, to carry the print of a shirt further down.
function palette(body:Body){
  const map=(body.material() as T.MeshStandardMaterial).map,image=map?.image as ImageBitmap|undefined
  if(!map||!image)return
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const pen=canvas.getContext('2d',{willReadFrequently:true})
  if(!pen)return
  pen.drawImage(image,0,0)
  const {data,width,height}=pen.getImageData(0,0,image.width,image.height)
  return (u:number,v:number,out:Uint8Array,at:number)=>{
    const x=Math.min(width-1,Math.floor(u*width)),y=Math.min(height-1,Math.floor((map.flipY?1-v:v)*height)),k=4*(y*width+x)
    out.set([data[k],data[k+1],data[k+2],255],at)
  }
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

export function onFeet(id:Role,body:Body,given:Hands){
  // Hands of another version of the model would tear this one.
  const reach=given.index.length?given.index[given.index.length-1]:-1
  const hands=reach<body.header.vertices?given:fists
  const {header}=body,frame=build(header.joints,header.box[0][1])
  // Copies: clearing the pontoon must not free what the boat still draws.
  const geo=new T.BufferGeometry()
  for(const [name,a] of Object.entries(body.geo.attributes))geo.setAttribute(name,(a as T.BufferAttribute).clone())
  const lap=new Set(hands.lap),faces=body.geo.index!.array,kept=new Uint16Array(faces.length)
  let count=0
  for(let i=0;i<faces.length;i+=3){
    if(hems[id]&&lap.has(faces[i])&&lap.has(faces[i+1])&&lap.has(faces[i+2]))continue
    kept.set([faces[i],faces[i+1],faces[i+2]],count)
    count+=3
  }
  geo.setIndex(new T.BufferAttribute(kept.slice(0,count),1))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.6)
  const first=hands.index[0],last=hands.index[hands.index.length-1]
  const own=(name:'position'|'normal')=>{
    const a=geo.getAttribute(name) as T.BufferAttribute
    a.setUsage(T.DynamicDrawUsage)
    return a
  }
  const p=own('position'),n=own('normal'),at=p.array.slice()
  let opened=-1
  function finger(open:number){
    if(!hands.index.length||Math.abs(open-opened)<.004)return
    opened=open
    const {index,ease,easeNormal,greet,greetNormal}=hands
    for(let i=0;i<index.length;i++)for(let k=0;k<3;k++){
      const q=index[i],a=ease[3*i+k],b=easeNormal[4*i+k]
      p.array[3*q+k]=at[3*q+k]+(a+(greet[3*i+k]-a)*open)*5e-6
      n.array[4*q+k]=b+(greetNormal[4*i+k]-b)*open
    }
    for(const a of [p,n]){
      a.clearUpdateRanges()
      a.addUpdateRange(first*a.itemSize,(last-first+1)*a.itemSize)
      a.needsUpdate=true
    }
  }
  const {mesh,solve}=dress({...body,geo})
  mesh.name='De pie · '+id
  mesh.castShadow=mesh.receiveShadow=true
  const group=new T.Group()
  group.add(mesh)
  const parts:{dispose():void}[]=[geo]
  function apply(pose:Pose){
    solve(pose.frames,pose.shafts,true)
    finger(pose.open)
  }
  const pose=(t:number,clock:number)=>apply(greeting(id,frame,t,clock))
  pose(-1,0)
  const cut=hems[id]
  if(cut){
    const {cloth,pattern}=hem(cut),map=weave()
    const material=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:cut.rough,bumpMap:map,bumpScale:.25,side:T.DoubleSide,map:pattern??null})
    const skirt=new T.SkinnedMesh(cloth,material)
    skirt.name='Bajo · '+id
    skirt.bindMode=T.DetachedBindMode
    skirt.bind(mesh.skeleton,new T.Matrix4())
    skirt.frustumCulled=false
    skirt.castShadow=skirt.receiveShadow=true
    group.add(skirt)
    parts.push(cloth,material,map)
    if(pattern)parts.push(pattern)
  }

  // Fit a ring of cloth around the hips as they stand, then carry it back
  // to the seated file so the same bones move both.
  function hem({colour,top,bottom,edge,print}:Hem){
    const around=144,rows=15,{bones}=header,m=mesh.skeleton.boneMatrices!
    const skin=geo.getAttribute('skinIndex').array,weight=geo.getAttribute('skinWeight').array
    const limb=bones.map(b=>/^(ua|fa|hand|clav)/.test(b)),spot=new T.Vector3(),sum=new T.Matrix4()
    const mixed=(bone:number[],share:number[])=>{
      sum.elements.fill(0)
      bone.forEach((b,i)=>{for(let k=0;k<16;k++)sum.elements[k]+=m[16*b+k]*share[i]})
      return sum
    }
    // Angle, mirrored height and radius of the cloth that the print comes from.
    const read=print?palette(body):undefined,spots=read?new Float32Array(3*p.count).fill(NaN):undefined
    const reach=Array.from({length:rows},()=>new Float32Array(around)),hip=frame.hip,deep=.012
    for(let i=0;i<p.count;i++){
      if(lap.has(i))continue
      const s=[0,1,2,3].map(k=>weight[4*i+k]/255),b=[0,1,2,3].map(k=>skin[4*i+k])
      if(b.reduce((t,j,k)=>t+(limb[j]?s[k]:0),0)>.15)continue
      spot.fromBufferAttribute(p,i).applyMatrix4(mixed(b,s))
      const h=(spot.y-hip-bottom)/(top-bottom)*(rows-1)
      const a=(Math.atan2(spot.x,-(spot.z-deep))/(2*Math.PI)+1)%1*around,r=Math.hypot(spot.x,spot.z-deep)
      spots?.set([a/around,2-h/(rows-1),r],3*i)
      if(h<-1||h>rows)continue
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
      reach[row][i]=Math.max(reach[row][i],reach[row+1][i]-.003)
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
      let r=reach[q][i]+.006+.005*free+Math.max(-.004,fold)
      if(row===rows-1)r-=.022
      else if(row===rows-2)r-=.004
      if(row<0)r-=.012
      const x=r*Math.sin(u),z=deep-r*Math.cos(u),y=hip+bottom+(top-bottom)*v+.006*Math.sin(3*u)*free+(row<0?.004:0)
      const legs=.42*free,left=legs*T.MathUtils.smoothstep(-x,-.09,.09),back=.5*v
      const share=[1-legs-back,left,legs-left,back]
      spot.set(x,y,z).applyMatrix4(mixed(bone,share).invert())
      xyz.push(...spot.toArray() as V)
      uv.push(i/around*16,v*4)
      const dark=(.80+.2*Math.min(1,Math.max(0,fold*70+.65)))*(row<0?.5:1)*(row===rows-1?.45:row===rows-2?.8:1)
      tone.copy(edge!==undefined&&row<2?new T.Color(edge):plain)
      if(read)tone.set(0xffffff)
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
    return {cloth:g,pattern:read&&spots?unroll(read,spots):undefined}
  }
  // Draws the band above the hem upside down on a strip around the hips.
  function unroll(read:NonNullable<ReturnType<typeof palette>>,spots:Float32Array){
    const w=1024,h=160,data=new Uint8Array(4*w*h),front=new Float32Array(w*h),uvs=geo.getAttribute('uv')
    for(let f=0;f<faces.length;f+=3){
      const c=[faces[f],faces[f+1],faces[f+2]],x=c.map(i=>spots[3*i]*w),y=c.map(i=>spots[3*i+1]*h),r=c.map(i=>spots[3*i+2])
      if([...x,...y].some(Number.isNaN)||Math.max(...y)<0||Math.min(...y)>h)continue
      if(Math.max(...x)-Math.min(...x)>w/2)x.forEach((v,k)=>{if(v<w/2)x[k]+=w})
      const area=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
      if(Math.abs(area)<1e-6)continue
      for(let py=Math.max(0,Math.floor(Math.min(...y)));py<Math.min(h,Math.max(...y));py++)
        for(let px=Math.floor(Math.min(...x));px<Math.max(...x);px++){
          const b=((px+.5-x[0])*(y[2]-y[0])-(x[2]-x[0])*(py+.5-y[0]))/area
          const e=((x[1]-x[0])*(py+.5-y[0])-(px+.5-x[0])*(y[1]-y[0]))/area,a=1-b-e
          if(a<-.02||b<-.02||e<-.02)continue
          const q=py*w+px%w,near=a*r[0]+b*r[1]+e*r[2]
          if(near<=front[q])continue
          front[q]=near
          const mix=(get:(i:number)=>number)=>a*get(c[0])+b*get(c[1])+e*get(c[2])
          read(mix(i=>uvs.getX(i)),mix(i=>uvs.getY(i)),data,4*q)
        }
    }
    // Gaps between panels take the colour beside them.
    for(let pass=0;pass<2;pass++)for(let q=1;q<w*h;q++)if(!data[4*q+3])data.copyWithin(4*q,4*q-4,4*q)
    const map=new T.DataTexture(data,w,h)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=T.RepeatWrapping
    map.repeat.set(1/16,1/4)
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=map.needsUpdate=true
    return map
  }
  return {group,pose,height:frame.hip+frame.head+.24,dispose(){
    group.removeFromParent()
    for(const part of parts)part.dispose()
  }}
}
export type Standing=ReturnType<typeof onFeet>
