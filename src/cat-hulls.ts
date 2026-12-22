import * as T from 'three/webgpu'
import {catFrame,catSkin,patin,bow,frontBeam,aftBeam,meshY,front,back,fabric,frontY} from './cat-lines.ts'
export {frontY} from './cat-lines.ts'
import {batch} from './deck.ts'
import type {Point} from './cat-rig.ts'

const china=0xeeeade,ink=0x122f45,metal=0x89949c
type Parts=ReturnType<typeof batch>

// Two continuous shells. The waterline solver and the visible immersed
// skin call the same function. Split the deck lip from the topsides so its
// narrow turned edge can catch the low sun without rounding off the bow.
export function catHulls(group:T.Group){
  const pos:number[]=[],colors:number[]=[],tri:number[]=[],tint=new T.Color()
  const n=72,m=22
  const stations=Array.from({length:n+1},(_,i)=>bow*(1-2*(i/n)**1.36))
  function point(p:Point,c:number){
    pos.push(...p)
    tint.setHex(c)
    colors.push(tint.r,tint.g,tint.b)
    return pos.length/3-1
  }
  function strip(a:number,b:number,count:number,reverse:boolean){
    for(let i=0;i<count-1;i++){
      if(reverse)tri.push(a+i,a+i+1,b+i,a+i+1,b+i+1,b+i)
      else tri.push(a+i,b+i,a+i+1,a+i+1,b+i,b+i+1)
    }
  }
  for(const side of [-1,1]){
    let lower=0,upper=0
    for(const [i,z] of stations.entries()){
      const frame=catFrame(z),{w,edge}=frame
      const start=pos.length/3
      for(let j=0;j<=m;j++){
        const f=Math.cos(Math.PI*j/m)
        point([side*(patin+w*f),catSkin(frame,f),z],china)
      }
      const cap=pos.length/3
      for(const [f,h] of [[-1,0],[-1.03,.003],[-1.03,.013],[-1,.018],[-.84,.022],
        [-.52,.028],[0,.032],[.52,.028],[.84,.022],[1,.018],[1.03,.013],[1.03,.003],[1,0]]){
        point([side*(patin+w*f),edge+h,z],0xfaf7eb)
      }
      if(i){strip(lower,start,m+1,side<0);strip(upper,cap,13,side<0)}
      if(!i||i===n){
        const ring:number[]=[]
        const center=point([side*patin,(edge+frame.bottom)*.5,z],china)
        for(let k=start;k<cap+12;k++)ring.push(point([pos[k*3],pos[k*3+1],z],china))
        for(let k=0;k<ring.length;k++){
          const j=(k+1)%ring.length
          if((i===n)===(side>0))tri.push(center,ring[j],ring[k])
          else tri.push(center,ring[k],ring[j])
        }
      }
      lower=start
      upper=cap
    }
    // Three original waterline tapes follow the sheer instead of a plane.
    // Recover the outboard ordinate of the same curved section at each height.
    for(const [top,depth,c] of [[.03,.029,ink],[.061,.012,0x29979f],[.076,.014,0xc45239]]){
      for(let i=0;i<=56;i++){
        const j=pos.length/3
        for(const h of [top+depth,top]){
          const z=bow+.225+(4.715*i/56)-.39*h
          const {w,edge,bottom}=catFrame(z)
          const u=(1-(h/(edge-bottom))**2)**(1/2.32)
          point([side*(patin+w*(.37+.63*u)+.0016),edge-h,z],c)
        }
        if(i)strip(j-2,j,2,side>0)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(tri)
  g.computeVertexNormals()
  const hulls=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.255}))
  hulls.name='Cat 16 · Patines'
  group.add(hulls)
}

// Dyed mesh under tension. Use metre UVs and mipmapped warp/weft to
// retain the weave in close-ups without aliasing at chase distances.
function cloth(group:T.Group){
  const g=new T.BufferGeometry(),verts:number[]=[],uv:number[]=[],faces:number[]=[]
  for(const side of [-1,1])for(let i=0;i<=18;i++)for(let j=0;j<=16;j++){
    const x=side*(.073+.999*j/16),z=front+(back-front)*i/18
    const k=verts.length/3
    verts.push(x,fabric(x,z),z)
    uv.push(3*x,3*z)
    if(i&&j){
      if(side===1)faces.push(k-18,k-1,k,k,k-17,k-18)
      else faces.push(k-18,k,k-1,k,k-18,k-17)
    }
  }
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const pixels=new Uint8Array(256*256*4)
  for(let i=0;i<256;i++)for(let j=0;j<256;j++){
    const h=Math.cos(Math.PI*i/2)*Math.cos(Math.PI*j/2)
    const v=(i%4&&j%4?217:132)+34*h
    pixels.set([v,v,v,255],(256*i+j)*4)
  }
  const map=new T.DataTexture(pixels,256,256)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=map.needsUpdate=true
  const bed=new T.Mesh(g,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0017,
    color:0x953b43,roughness:.855,side:T.DoubleSide}))
  bed.name='Cat 16 · Trampolín'
  group.add(bed)
}

export function trampoline(group:T.Group,frame:Parts){
  cloth(group)
  const sewn=batch(group,.04,.83)
  const cord=0xf1ead4,seam=0x682332
  for(let i=0;i<20;i++){
    const x=-1.04+.104*i
    frame.rod([x,frontY(x),frontBeam],[x+.104,frontY(x+.104),frontBeam],.032,ink)
  }
  frame.rod([-1.04,meshY,aftBeam],[1.04,meshY,aftBeam],.034,ink)
  frame.box(0,meshY+.037,aftBeam,1.84,.019,.027,metal)
  for(const side of [-1,1]){
    const x=side*1.093
    frame.rod([x,meshY,frontBeam],[x,meshY,aftBeam],.023,ink)
    for(const z of [frontBeam,aftBeam]){
      const y=catFrame(z).edge
      frame.disc(side,y+.023,z,.061,.027,metal)
      frame.disc(side,y+.05,z,.036,meshY-y-.05,0xaeb9bb)
      frame.panel(1.02*side,meshY-.046,z,.215,.091,.137,.032,0x34434c)
      for(const d of [-.045,.045])frame.screw(1.02*side+d,meshY+.046,z,.009)
    }
    // Straps run fore and aft, raised off the fabric at the arches.
    const strap=(v:number,d:number,h=0):Point=>{
      const u=front+(back-front)*v,x=side*.395+d
      const toe=Math.sin(v*2*Math.PI)
      return [x,fabric(x,u)+.004+.05*toe*toe+h,u]
    }
    const webbing=(offset:number,w:number,y:number,c:number)=>{
      sewn.loft(Array.from({length:23},(_,i)=>
        [[-w,0],[-w*.87,.001],[w*.87,.001],[w,0],[w,-.003],[-w,-.003]]
          .map(([d,h])=>strap(i/22,offset+d,y+h))),c)
    }
    webbing(0,.034,0,0x252d39)
    for(const d of [-.027,.027])webbing(d,.0013,.0014,0x9b9281)
    for(const v of [.024,.5,.976]){
      const [x,y,z]=strap(v,0)
      sewn.box(x,y+.003,z,.071,.004,.028,0x151926)
      for(const dz of [-.009,.009])sewn.box(x,y+.005,z+dz,.059,.0008,.0014,0xb3a992)
    }
    for(let i=0;i<22;i++){
      const v=i/22,z=front+(back-front)*v
      const dz=(back-front)/22
      for(const r of [.081,1.059]){
        const p=side*r
        sewn.rod([p,fabric(p,z),z],[p,fabric(p,z+dz),z+dz],.011,seam)
      }
    }
    sewn.box(.57*side,meshY,aftBeam-.047,1.012,.012,.048,seam)
    sewn.box(.575*side,meshY,back,.998,.012,.036,seam)
  }
  // Centre and stern lacing through contrasting webbing and eyelets.
  function lace(points:Point[]){
    for(let j=0;j<points.length;j++){
      const [x,y,z]=points[j]
      sewn.disc(x,y-.007,z,.014,.019,0xadb5b0)
      sewn.disc(x,y+.012,z,.007,.002,ink)
      if(j)sewn.rod(points[j-1],points[j],.0041,cord)
    }
  }
  lace(Array.from({length:32},(_,i)=>{
    const x=i%2?.085:-.085,z=front+.045+(back-front-.104)*i/31
    return [x,fabric(x,z)+.015,z]
  }))
  for(const side of [-1,1])lace(Array.from({length:15},(_,i)=>
    [side*(.091+.916*i/14),meshY+.014,i%2?aftBeam-.054:back]))
  sewn.finish()
}
