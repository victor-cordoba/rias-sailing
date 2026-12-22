import * as T from 'three/webgpu'
import {outcrop,stoneMap} from './granite.ts'
import {noise} from './noise.ts'
import {canal} from './express.ts'

// Augacero is an invented estuary. +X is across the channel and distance
// advances along -Z. The two outer bays open beyond the playable lane.
const smooth=T.MathUtils.smoothstep
const first=-480,span=480,sectors=10,step=4,rows=span*sectors/step
const shelves=[0,.22,1,2.2,4,6.5,10,14,19,25,33,43,56,72,91,115,144,180,226,280,346,426,518,636,790]
const cols=shelves.length
const west=[[-210,143],[134,126],[521,162],[1142,165],[1583,157],[2117,124],
  [2551,263],[3212,146],[3619,184],[3966,87]]
const east=[[-47,192],[393,122],[831,149],[1380,207],[1817,130],
  [2349,176],[2854,149],[3432,281],[3870,152]]

const yard=(s:number,d:number)=>s>0&&d>3236&&d<3676
export function riaBank(side:number,distance:number){
  const {x,half}=canal(distance)
  const gap=smooth(Math.max(984-distance,distance-3736),0,370)
  const bay=gap*(5+104*noise(distance/153,side*11)+24*noise(distance/51,side*6))
  let lit=yard(side,distance)?1:0
  for(const [centre,width] of side<0?west:east){
    const delta=Math.abs(distance-centre)
    if(delta<width)lit=Math.max(lit,1-smooth(delta,width*.23,width))
  }
  return {x:x+side*(half+bay),lit}
}

function setback(side:number,d:number,lit:number){
  const a=d+side*3500
  return (1-smooth(lit,.08,.47))*(.32+2.76*noise(a/12,side*3)+1.88*noise(a/27,4))
}

function relief(side:number,d:number,u:number,lit:number,cliff:number){
  if(u===0)return -2.5
  const a=d+side*3500
  const g=noise(a/74,u/56),knoll=noise(a/201,u/143)
  const crags=noise(a/17+u*.013,u/11-a*.014)
  const grain=noise(a*.23,u*.31)
  // The navigable limit never moves into the lane. Erosion cuts back
  // into the land between projecting rocks and leaves the quay intact.
  const notch=setback(side,d,lit)
  if(u<notch)return Math.max(-2.5,(u-notch)*.74)
  const r=u-notch,shelf=Math.min(1.95,r*(.23+1.9*lit))
  const wall=smooth(r,.12,9+16*g)*(1.8+10.4*cliff+3.5*crags)
  const ridge=smooth(r,3,240)*(18+47*g+43*knoll)*(.62+.58*noise(a/99,32))
  const spine=smooth(u,157,544)*(29+219*noise(u/215,a/367))
  const rock=(crags-.48)*5.2+(grain-.5)*2.4
  const edge=1-.94*lit*(1-smooth(u,22,122))
  return shelf+spine+edge*(wall+ridge+smooth(r,.5,10)*rock)
}

function terrain(){
  const n=2*cols*(rows+1)
  const p=new T.BufferAttribute(new Float32Array(3*n),3)
  const c=new T.BufferAttribute(new Float32Array(3*n),3)
  const uv=new T.BufferAttribute(new Float32Array(2*n),2)
  const triangles=12*(cols-1),faces=new Uint16Array(rows*triangles)
  const tone=new T.Color(),granite=new T.Color(0xa89e8f),scrub=new T.Color(0x43584b)
  const high=new T.Color(0x293e3c),wash=new T.Color(0x7e9899)
  const id=(side:number,j:number)=>j*2*cols+(side>0?cols:0)
  let f=0
  for(let j=0;j<=rows;j++)for(const s of [-1,1]){
    const d=first+j*step,{x,lit}=riaBank(s,d)
    const cliff=smooth(noise(d*.007,s*19),.12,.81)
    let previous=0
    for(let i=0;i<cols;i++){
      const k=id(s,j)+i,u=shelves[i],y=relief(s,d,u,lit,cliff)
      const rough=noise(d*.12+y*.15,u*.21)
      const slope=i?Math.abs(y-previous)/(u-shelves[i-1]):1
      previous=y
      p.setXYZ(k,x+s*u,y,-d)
      uv.setXY(k,(d+.43*y)/13,(u-.71*y)/11)
      tone.copy(scrub).lerp(high,smooth(u,18,128))
      tone.lerp(granite,Math.max(1-smooth(u,1,9),smooth(slope+rough*.36,.79,1.34)*(1-.49*lit)))
      tone.multiplyScalar((.4+.64*rough+.31*noise(d*.031,u*.035))*(.48+.52*smooth(y,.4,2.6)))
      tone.lerp(wash,.71*(1-smooth(Math.abs(y),.015,.69)))
      c.setXYZ(k,tone.r,tone.g,tone.b)
      if(j<rows&&i<cols-1){
        const b=k+1,m=k+2*cols
        faces.set(s>0?[k,b,m,m,b,m+1]:[k,m,b,m,m+1,b],f)
        f+=6
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',p)
  geometry.setAttribute('color',c)
  geometry.setAttribute('uv',uv)
  geometry.setIndex(new T.BufferAttribute(faces,1))
  geometry.computeVertexNormals()
  // Anchor rocks, houses and roots to the rendered triangle, including
  // across the boundary between successive draw ranges.
  function at(side:number,d:number,u:number){
    const row=(d-first)/step,j=Math.max(0,Math.min(rows-1,Math.floor(row)))
    const t=Math.min(1,Math.max(0,row-j))
    const a=id(side,j),b=a+2*cols
    const x=p.getX(a)*(1-t)+p.getX(b)*t+side*u
    let i=0
    while(i<cols-2&&shelves[i+1]<u)i++
    const v=(u-shelves[i])/(shelves[i+1]-shelves[i]),l=a+i,r=b+i
    const y=t+v<=1?p.getY(l)*(1-t-v)+p.getY(l+1)*v+p.getY(r)*t:
      p.getY(r+1)*(t+v-1)+p.getY(l+1)*(1-t)+p.getY(r)*(1-v)
    return {x,y}
  }
  return {geometry,at,triangles}
}

function texture(size:number,pixels:Uint8Array){
  const map=new T.DataTexture(pixels,size,size)
  map.colorSpace=T.SRGBColorSpace
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Two crossed clumps of tall, pale, forked trunks. Leave gaps between
// the hanging sprays and darken their base before mip filtering.
function eucalypts(){
  const size=256,rgba=new Uint8Array(size*size*4)
  let seed=8012
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function dab(x:number,y:number,r:number,h:number,tone:number,bark=false){
    const x0=Math.max(0,Math.ceil(x-r)),x1=Math.min(size-1,Math.floor(x+r))
    for(let j=Math.max(0,Math.ceil(y-h));j<=Math.min(size-1,y+h);j++)for(let i=x0;i<=x1;i++){
      if(((i-x)/r)**2+((j-y)/h)**2>1)continue
      const k=4*(j*size+i)
      rgba[k]=tone*(bark?1:.7)
      rgba[k+1]=tone*(bark?.88:1)
      rgba[k+2]=tone*(bark?.78:.83)
      rgba[k+3]=255
    }
  }
  for(const [base,peak,lean] of [[77,201,-14],[161,183,23],[124,230,11]]){
    for(let i=0;i<peak;i++)dab(base+lean*(i/peak)**2,i,2.4-i/peak*1.72,1.5,87+.25*i,true)
    for(let j=0;j<21;j++){
      const t=j/21,v=peak*(.38+.54*t),u=base+lean*(v/peak)**2
      const dx=(j%2?1:-1)*(21+29*rnd())*(1-.45*t)
      for(let k=0;k<=45;k++)dab(u+dx*k/45,v+k*.58,.93,.91,91,true)
      for(let k=0;k<105;k++){
        const x=u+dx+(rnd()-.5)*37,y=v+22+(rnd()-.5)*27
        dab(x,y,1+4*rnd(),2+7*rnd(),43+.28*y+31*rnd())
      }
    }
  }
  for(let i=0;i<1380;i++){
    const x=36+184*rnd(),y=8+rnd()*(39+14*Math.sin(x*.12))
    dab(x,y,3+rnd()*7,3+rnd()*10,37+.32*y+29*rnd())
  }
  const positions:number[]=[],normal:number[]=[],uv:number[]=[],index:number[]=[]
  for(let j=0;j<2;j++){
    const k=4*j
    for(const [x,y] of [[-.5,0],[.5,0],[-.5,1],[.5,1]]){
      positions.push(j?0:x,y,j?x:0)
      normal.push(x*.9,.54+.42*y,.44)
      uv.push(x+.5,y)
    }
    index.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  return {geometry,map:texture(size,rgba)}
}

function lampFalloff(){
  const data=new Uint8Array(64*64*4).fill(255)
  for(let i=0;i<4096;i++){
    const x=i%64-31.5,y=Math.floor(i/64)-31.5
    const r=Math.hypot(x,y)/32
    data[4*i+3]=Math.round(186*Math.max(0,1-r)**3/(1+8*r*r))
  }
  return texture(64,data)
}

function roof(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    -.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5],3))
  g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3])
  const flat=g.toNonIndexed()
  g.dispose()
  flat.computeVertexNormals()
  return flat
}

// A continuous indexed strip for both banks and a few instanced draws per
// visible sector. Buildings and vegetation stay fixed during a camera cut.
export function expressRia(scene:T.Scene){
  const {at,geometry,triangles}=terrain()
  const grove=eucalypts(),falloff=lampFalloff(),grain=stoneMap()
  const block=new T.BoxGeometry(),paint=new T.MeshLambertMaterial()
  const styles={
    stone:[outcrop(),new T.MeshStandardMaterial({vertexColors:true,roughness:.87,map:grain,bumpMap:grain,bumpScale:.056})],
    trees:[grove.geometry,new T.MeshLambertMaterial({map:grove.map,side:T.DoubleSide,alphaTest:.29})],
    wall:[block,paint],
    roof:[roof(),paint],
    tower:[new T.CylinderGeometry(.45,.5,1,16),paint],
    light:[block,new T.MeshBasicMaterial()],
    halo:[new T.PlaneGeometry(),new T.MeshBasicMaterial({map:falloff,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})]
  } as const
  const land=new T.Mesh(geometry,new T.MeshLambertMaterial({map:grain,vertexColors:true}))
  land.name='Augacero · granito y monte'
  const root=new T.Group()
  root.name='Augacero · litoral de ficción'
  root.add(land)
  scene.add(root)
  type Kind=keyof typeof styles
  type Part=[number,number,number,number,number,number,number,number,number]
  const slices=Array.from({length:sectors},()=>new Map<Kind,Part[]>())
  function put(kind:Kind,color:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,roll=0){
    const list=slices[Math.min(sectors-1,Math.max(0,Math.floor((-z-first)/span)))]
    let items=list.get(kind)
    if(!items){items=[];list.set(kind,items)}
    items.push([color,x,y,z,w,h,d,yaw,roll])
  }
  const gold=0xffbf76,ivory=0xddd5bb,steel=0x303d48,ash=0x756c5e,brick=0x974835
  const tiles=[0x844632,0x554847,0x9b5034,0x695350,0xaa6348]
  const walls=[0xdbcdae,0xbcb9b3,0xe2dac2,0xb2856e,0xc8bb9d,0xaea593,0xbdb6ad]
  const bulbs=[0xffc47f,0xffda9f,0xffb668,0xebaa65,0xa8cce5]
  let seed=567123
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=(colors:number[])=>colors[Math.floor(rnd()*colors.length)]
  function glow(x:number,y:number,z:number,s:number,size:number,color=gold){
    put('light',color,x,y,z,.43,.38,.43)
    put('halo',color,x-.26*s,y,z+.26,size,size,1,-s*.62)
  }
  function cottage(s:number,d:number,u:number,detailed:boolean){
    const {x,y}=at(s,d,u),z=-d,w=6+3.6*rnd(),length=7+4.77*rnd()
    const floors=detailed?2+Math.floor(2.35*rnd()):1+Math.floor(2.4*rnd())
    const stone=Math.min(at(s,d-4,u-3).y,at(s,d+4,u-3).y,y)-1.8
    const top=y+2.91*floors+.74
    const a=(rnd()-.5)*(detailed?.28:1),cos=Math.cos(a),sin=Math.sin(a)
    const door=-s*w/2
    function piece(kind:Kind,col:number,p:number,h:number,q:number,l:number,b:number,r:number){
      put(kind,col,x+cos*p+sin*q,h,z-sin*p+cos*q,l,b,r,a)
    }
    piece('wall',pick(walls),0,(top+stone)/2,0,w,top-stone,length)
    piece('roof',pick(tiles),0,top-.06,0,w+.64,1.5+rnd(),length+.61)
    if(detailed||rnd()<.28)piece('wall',ash,1.92,top+1.16,2.1,.62,2.53,.83)
    if(detailed){
      piece('wall',steel,door,top-.07,0,.74,.26,length+.6)
      piece('wall',0x252f35,door,y+1.44,length*.31,.24,2.86,1.85)
      for(let j=1;j<floors;j++){
        const level=top-2.91*j
        piece('wall',ivory,door-s*.39,level,0,1.34,.19,length-.33)
        piece('wall',steel,door-s*.94,level+.86,0,.08,.089,length-.63)
        for(let i=-2;i<=2;i++)piece('wall',steel,door-s*.93,level+.43,i*(length-.76)/4,.078,.88,.081)
      }
    }
    for(let j=0;j<floors;j++){
      const level=top-1.55-j*2.91
      for(const f of [-1,0,1]){
        if(!detailed&&f===0)continue
        const on=rnd()<(detailed?.49:.34)
        if(!on&&!detailed)continue
        const kind=on?'light':'wall',tint=on?pick(bulbs):0x26343f
        const height=on&&rnd()<.23?.67:1.31
        // Recesses face the water. End windows remain visible when
        // following a street almost parallel to its long elevation.
        if(j!==floors-1||f!==1)piece(kind,tint,door,level,f*length*.3,.11,height,1.1)
        if(f!==0)piece(kind,tint,f*w*.22,level,length/2,.95,height,.11)
      }
    }
  }

  // The shore-facing vertices just touch the bank, even round a bend.
  const rim=styles.stone[0].attributes.position
  function boulder(s:number,d:number,size:number,notch:number){
    const h=size*(.38+.53*rnd()),w=size*1.37,l=size*(.77+1.16*rnd())
    const yaw=.73+2.34*noise(.42*d,s*61),roll=s*(rnd()-.62)*.98
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(roll),sb=Math.sin(roll)
    let edge=-Infinity
    for(let i=0;i<rim.count;i++){
      const u=cb*w*rim.getX(i)-sb*h*rim.getY(i),z=l*rim.getZ(i)
      const dx=ca*u+sa*z,dz=ca*z-sa*u
      edge=Math.max(edge,s*(at(s,d-dz,0).x-dx))
    }
    const toe=notch*(.54+.45*noise(.075*d,s*23))
    put('stone',rnd()<.41?0x736e69:0xb1a794,s*(edge+.1+toe),h*(.21*rnd()-.068),-d,w,h,l,yaw,roll)
  }
  for(const s of [-1,1]){
    // Wet joints at the toe, larger leaning blocks above them. Keep the
    // footprint of each block outside the playable edge at adjacent rows.
    for(let d=first+12;d<4185;d+=1.52+2.24*rnd()){
      const {lit}=riaBank(s,d)
      if(lit>.49)continue
      const size=1.12+4.95*noise(.069*d,8*s)*(.29+rnd())
      boulder(s,d,size,setback(s,d,lit))
      if(rnd()>.53){
        const h=3.75+7.8*rnd(),p=at(s,d,5+h*.55)
        put('stone',0x89867b,p.x,p.y-.17*h,-d,h*1.52,h*.75,h*1.22,.78+rnd()*2.56,s*-.46)
      }
    }
    for(let d=first+8;d<4180;d+=8){
      const {lit}=riaBank(s,d)
      if(lit<.48)continue
      const a=riaBank(s,d-4).x,b=riaBank(s,d+4).x
      const x=(a+b)*.5+s*.145,angle=Math.atan2(a-b,8),len=Math.hypot(8,a-b)+.09
      put('wall',0x726e68,x+s*.53,-.28,-d,1.02,4.78,len,angle)
      put('wall',0xa29b8e,x+s*3.75,2.09,-d,7.46,.32,len+.61,angle)
      put('wall',0x293737,x+s*.1,.06,-d,.23,.74,len,angle)
      put('wall',steel,x+s*.17,.91,-d,.39,2.14,.61)
      if((d+16)%32===0){
        put('wall',steel,x+s*.86,4.32,-d,.17,4.63,.17)
        glow(x+s*.86,6.68,-d,s,6.42)
      }
    }
    for(let d=first+16;d<4134;d+=14+4*rnd()){
      const {lit}=riaBank(s,d)
      if(Math.abs(d-2148)<19)continue
      if(lit>.61&&!yard(s,d))cottage(s,d,11.4+3*rnd(),true)
      if(lit>.27){
        for(const u of [32,57,93,141]){
          if(lit<rnd()*.94||yard(s,d)&&u<68)continue
          cottage(s,d+(rnd()-.5)*4,u+7*rnd(),false)
        }
      }
    }
    for(let d=first+10;d<4240;d+=4.1+3.16*rnd()){
      const {lit}=riaBank(s,d)
      for(const depth of [14,26,48,70,98,134,182,249,335]){
        if(depth<158&&lit>.27||depth<80&&yard(s,d))continue
        const u=depth*(.84+rnd()*.32)
        if(noise(d*.033+s*83,u*.025)+rnd()*.4<.51)continue
        if(Math.abs(d-2148)<16&&u<39)continue
        if(u<36&&Math.abs(d-(s>0?235:721))<22)continue
        const scale=.71+u/226,h=(8.2+12.8*rnd())*scale
        const {x,y}=at(s,d,u),w=h*(.58+.42*rnd())
        put('trees',pick([0x95b3ad,0xaac3ae,0xe1dfc3,0xb3c6bd]),x,y-.21*h,-d,w,h,w,Math.PI*rnd())
      }
    }
  }

  function beam(color:number,z:number,x0:number,y0:number,x1:number,y1:number,t:number){
    put('wall',color,(x0+x1)*.5,(y0+y1)*.5,z,Math.hypot(x1-x0,y1-y0)+.06,t,t,0,Math.atan2(y1-y0,x1-x0))
  }
  // A fixed arch with both piers on land. The channel is clear to 16 m,
  // including the turbo jumps. Warm road lighting marks the underside.
  const bridge=2148,axis=canal(bridge).x
  put('wall',steel,axis,16.75,-bridge,104,1.5,7)
  for(const s of [-1,1]){
    put('wall',ash,axis+39*s,6.5,-bridge,7.2,20,9)
    const z=-bridge+s*3.24
    for(let i=-10;i<10;i++){
      const h=(j:number)=>17.84+11.18*(1-(j/10)**2)
      const a=axis+4*i
      beam(0x986042,z,a,h(i),a+4,h(i+1),.64)
      beam(0x51515a,z,a,17.4,a,h(i),.175)
      beam(0x544e4e,z,a,17.54,a+4,h(i+1),.16)
      if(i%2===0)glow(a,16.45,z+s*.48,s,4.87)
    }
  }
  // Service wharf with a pair of lattice booms and scattered stacks.
  for(const d of [3426,3548]){
    const x=riaBank(1,d).x+19,z=-d
    put('wall',0x995537,x,16,z,2.4,33,2.8)
    put('wall',ivory,x,24,z,5.53,4.26,5.41)
    put('wall',steel,x,24.76,z,5.65,1.5,5.62)
    beam(0xb26c40,z,x-17,27,x+12,27,.64)
    beam(0xb26c40,z,x-17,29,x+12,29,.39)
    for(let j=-8;j<6;j++)beam(0xb26c40,z,x+j*2,28+(j%2?1:-1),x+j*2+2,28+(j%2?-1:1),.2)
    beam(steel,z,x-17,29,x,34,.16)
    beam(steel,z,x+12,29,x,34,.16)
    glow(x,34,z,1,5.9,0xff5433)
    glow(x-16,26.76,z,1,7.12,0xffdb9c)
    for(let i=-4;i<=4;i++){
      if(i===0)continue
      const dist=d+i*12.84,p=at(1,dist,11),n=1+Math.floor(3*rnd())
      for(let j=0;j<n;j++){
        const h=p.y+1.33+2.6*j
        put('wall',pick([0x914537,0x426075,0x687c74,0xaf743e]),p.x,h,-dist,2.44,2.59,12.19)
        for(const k of [-1,1])put('wall',steel,p.x+k*.61,h,-dist+6.11,.07,2.44,.072)
      }
    }
  }
  // The two headland lights have different gallery heights. Leave the
  // final beach and its working lantern to express-beach.
  for(const [s,d,h] of [[1,235,14],[-1,721,18]]){
    const {x,y}=at(s,d,13)
    put('tower',0x71685a,x,y-1.4,-d,7.7,4.6,7.7)
    put('tower',ivory,x,y+h*.5,-d,5.32,h,5.32)
    put('tower',brick,x,y+h*.68,-d,5.36,2,5.36)
    put('tower',steel,x,y+h,-d,6.1,.61,6.1)
    put('tower',brick,x,y+h+2.81,-d,4.5,.87,4.5)
    put('light',0xffebb8,x,y+h+1.36,-d,2.56,2.34,2.56)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      put('wall',steel,x+1.75*Math.sin(a),y+h+1.36,-d+1.75*Math.cos(a),.12,2.57,.12)
    }
    put('halo',0xffdda1,x-1.57*s,y+h+1.4,-d+1.81,24,24,1,-s*.56)
  }

  // Sort each batch by the first metre at which a forward camera can
  // resolve its features. Updating count needs no new buffers on a turn.
  const clips:{mesh:T.InstancedMesh,from:Float32Array}[]=[]
  const pose=new T.Object3D(),tint=new T.Color()
  const blocks=slices.map((entries,i)=>{
    const group=new T.Group()
    group.name='Augacero · tramo '+i
    root.add(group)
    for(const [kind,items] of entries){
      const [shape,material]=styles[kind]
      const limit=(p:Part)=>{
        const size=Math.max(p[4],p[5],p[6])
        const reach=kind==='stone'?285+size*21:kind==='trees'?734:
          kind==='wall'&&size<2?273:kind==='wall'&&size<6?457:956
        return -p[3]-reach
      }
      items.sort((a,b)=>limit(a)-limit(b))
      const mesh=new T.InstancedMesh(shape,material,items.length)
      mesh.frustumCulled=false
      clips.push({mesh,from:Float32Array.from(items,limit)})
      mesh.name=kind
      items.forEach(([color,x,y,z,w,h,d,yaw,roll],k)=>{
        pose.position.set(x,y,z)
        pose.rotation.set(0,yaw,roll,'YXZ')
        pose.scale.set(w,h,d)
        pose.updateMatrix()
        mesh.setMatrixAt(k,pose.matrix)
        mesh.setColorAt(k,tint.setHex(color))
      })
      group.add(mesh)
    }
    entries.clear()
    return group
  })
  const gaze=new T.Vector3()
  function draw(distance:number,camera?:T.Camera){
    // A rescue or loading shot can face back down the course. Centre the
    // clip range on that eye, not the frozen player's distance.
    const eye=camera?-camera.position.z:distance
    const direction=camera?camera.getWorldDirection(gaze).z:-1
    const near=eye-(direction>-.52?970:132),far=eye+(direction<.52?970:132)
    const low=Math.max(0,Math.floor((near-first)/step))
    const high=Math.min(rows,Math.ceil((far-first)/step))
    geometry.setDrawRange(low*triangles,Math.max(0,high-low)*triangles)
    for(const {mesh,from} of clips){
      let lo=0,hi=from.length
      if(direction<-.52){
        while(lo<hi){
          const mid=(lo+hi)>>1
          if(from[mid]<=eye)lo=mid+1
          else hi=mid
        }
      }
      mesh.count=hi
      mesh.visible=hi>0
    }
    for(let i=0;i<blocks.length;i++){
      const a=first+i*span
      blocks[i].visible=far>=a-24&&near<a+span+24
    }
  }
  function dispose(){
    scene.remove(root)
    for(const g of blocks)for(const mesh of g.children)if(mesh instanceof T.InstancedMesh)mesh.dispose()
    const owned=new Set<T.BufferGeometry|T.Material|T.Texture>([geometry,land.material,grove.map,falloff])
    for(const [shape,material] of Object.values(styles)){owned.add(shape);owned.add(material)}
    // The free-sailing world still owns the shared granite texture.
    for(const item of owned)item.dispose()
  }
  draw(0)
  return {draw,dispose}
}
