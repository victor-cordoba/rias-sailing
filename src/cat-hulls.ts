import * as T from 'three/webgpu'
import {catFrame,catSkin,patin,bow,frontBeam,aftBeam,meshY,front,back,fabric,frontY} from './cat-lines.ts'
export {frontY} from './cat-lines.ts'
import {deckBatch} from './deck.ts'
import type {Point} from './cat-rig.ts'

const china=0xf4f3ed,ink=0x18262f,metal=0x89949c
// Height of the flat deck over the sheer. The rim stands 12 mm proud.
export const deckTop=.03
type Parts=ReturnType<typeof deckBatch>

// Two continuous shells. The waterline solver and the visible immersed
// skin call the same function. Split the deck lip from the topsides so its
// narrow turned edge can catch the low sun without rounding off the bow.
export function catHulls(group:T.Group){
  const pos:number[]=[],colors:number[]=[],grip:number[]=[],tri:number[]=[],tint=new T.Color()
  const n=72,m=22
  const stations=Array.from({length:n+1},(_,i)=>bow*(1-2*(i/n)**1.36))
  function point(p:Point,c:number,tread=0){
    pos.push(...p)
    grip.push(tread)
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
      // A flat deck inside a rolled rim, like a shallow tray. The rim keeps
      // its section to the stem. Only the deck between narrows with it.
      // Its lower return traps a little shade even without a shadow map.
      // At the stem the tray fills up to the rim and the roll thins out.
      const open=Math.min(1,Math.max(0,(w-.01)/.045)),rim=.3+.7*open,floor=deckTop+(.041-deckTop)*(1-open)
      const inner=(d:number,part:number)=>-Math.min(d,part*w)
      const half:[number,number,number][]=[[0,0,0],[.012*rim,.002,0],[.017*rim,.011,0],[.017*rim,.027,0],[.012*rim,.038,0],
        [.003*rim,.042,0],[inner(.008,.1),Math.max(.040,floor),0],[inner(.016,.2),Math.max(.034,floor),0],
        [inner(.022,.3),floor,0],[inner(.045,.4),floor,1],[-.5*w,floor+.001,1],[-w,floor+.002,1]]
      for(const [d,h,flat,mirror] of [...half.map(q=>[...q,-1]),...half.slice(0,-1).reverse().map(q=>[...q,1])]){
        const tread=flat===1&&Math.abs(z)<2.4&&w>.07
        point([side*(patin+mirror*(w+d)),edge+h,z],h<.005?0xbabcb6:tread?0xe6e6dd:0xfbfaf4,tread?1:0)
      }
      const capSize=pos.length/3-cap
      if(i){strip(lower,start,m+1,side<0);strip(upper,cap,capSize,side<0)}
      if(!i||i===n){
        const ring:number[]=[]
        const center=point([side*patin,(edge+frame.bottom)*.5,z],china)
        for(let k=start;k<cap+capSize-1;k++)if(k!==cap)ring.push(point([pos[k*3],pos[k*3+1],z],china))
        for(let k=0;k<ring.length;k++){
          const j=(k+1)%ring.length
          if((i===n)===(side>0))tri.push(center,ring[j],ring[k])
          else tri.push(center,ring[k],ring[j])
        }
      }
      lower=start
      upper=cap
    }
    // Four faired mounds at the pylon roots, longer fore and aft than
    // across. Sink the skirt into the deck so its rim meets it all round.
    for(const z of [frontBeam,aftBeam]){
      const y=catFrame(z).edge
      let prev=0
      for(const [h,r,k,c] of [[deckTop-.002,.112,1.75,0xabb2b1],[deckTop+.004,.106,1.72,0xe2e3df],[.042,.086,1.6,china],
        [.052,.066,1.4,china],[.066,.048,1.22,china],[.082,.042,1.17,china],[.084,.036,1.17,0xc6c8c3]]){
        const start=pos.length/3
        for(let i=0;i<=20;i++){
          const a=i*Math.PI/10
          point([side*patin+r*Math.cos(a),y+h,z+r*k*Math.sin(a)],c)
        }
        if(prev)strip(prev,start,21,false)
        prev=start
      }
    }
    // The paint sits on the steep outboard face, tucked below the lip.
    // Leave the bow clear. The two fans aft pick up the sail colours.
    function panel(from:number,to:number,top:number,base:number,c:number){
      const cuts=Math.ceil((to-from)*18),rows=8
      for(let i=0;i<=cuts;i++){
        const start=pos.length/3
        const t=from+(to-from)*i/cuts
        for(let j=0;j<=rows;j++){
          const v=base+(top-base)*j/rows
          const z=t+(.27-.09*t)*v
          const h=.042+v*(.224-.052*(t/2.5)**2)
          const {w,edge,bottom}=catFrame(z)
          const u=(1-(h/(edge-bottom))**2)**(1/2.32)
          point([side*(patin+w*(.37+.63*u)+.0016),edge-h,z],c)
        }
        if(i)strip(start-rows-1,start,rows+1,side>0)
      }
    }
    panel(.01,.12,0,1,0xdb5942)
    panel(.15,.32,0,1,0xe8a342)
    panel(.35,.65,0,1,0x279aa7)
    panel(.68,1.52,0,.69,0x155069)
    panel(.68,1.52,.74,1,0x243845)
    panel(1.57,2.31,0,.69,0x203848)
    panel(1.57,2.31,.74,1,0x188499)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('deckGrip',new T.Float32BufferAttribute(grip,1))
  g.setIndex(tri)
  g.computeVertexNormals()
  const hulls=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.255}))
  hulls.name='Cat 16 · Patines'
  hulls.userData.topsides=true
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
    // Strain fans away from the lacing. Bend only the yarn coordinates,
    // leaving the crew contact surface and the toe straps on fabric().
    const load=Math.exp(-11*(Math.abs(x)-.073))
    const phase=(z-front-.045)*Math.PI*31/(back-front-.104)
    uv.push(3*x,3*z+load*Math.sin(phase)*.017*side)
    if(i&&j){
      if(side===1)faces.push(k-18,k-1,k,k,k-17,k-18)
      else faces.push(k-18,k,k-1,k,k-18,k-17)
    }
  }
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  // One cell is 5.2 mm. Round vinyl yarns cross in alternating order.
  // Mipmaps close the subpixel holes rather than flickering at distance.
  const n=512,pixels=new Uint8Array(n*n*4)
  let seed=2387
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const span=(u:number)=>Math.sqrt(Math.max(0,1-((u%8-3.5)/2.86)**2))
    const a=span(i),b=span(j)
    const over=(i>>3)%2===(j>>3)%2
    const crown=over?a:b,under=over?b:a
    seed=Math.imul(seed,16807)>>>0
    const v=Math.round(43+124*Math.max(a,b)+44*crown+14*under+18*seed/4294967296)
    pixels.set([v,v,v,a||b?255:0],(n*i+j)*4)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.generateMipmaps=map.needsUpdate=true
  const bed=new T.Mesh(g,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0017,
    color:0x485963,roughness:.62,alphaTest:.46,side:T.DoubleSide}))
  bed.name='Cat 16 · Trampolín'
  group.add(bed)
}

export function trampoline(group:T.Group,frame:Parts){
  cloth(group)
  const sewn=deckBatch(group,.04,.83)
  const cord=0xe4dfd1,seam=0x19212a
  for(let i=0;i<20;i++){
    const x=-1.04+.104*i
    frame.rod([x,frontY(x),frontBeam],[x+.104,frontY(x+.104),frontBeam],.032,ink)
  }
  frame.rod([-1.04,meshY,aftBeam],[1.04,meshY,aftBeam],.034,ink)
  frame.box(0,meshY+.037,aftBeam,1.84,.019,.027,metal)
  for(const side of [-1,1]){
    const x=side*1.093
    frame.rod([x,meshY,frontBeam],[x,meshY,aftBeam],.023,ink)
    // Thin grip tape wound over the rail where the crew braces its feet.
    for(const start of [-.34,.58]){
      sewn.loft(Array.from({length:145},(_,i)=>{
        const a=i*Math.PI/6,z=start+i*.067/12
        return [[-.011,.024],[.011,.024],[.011,.022],[-.011,.022]]
          .map(([d,r])=>[x+r*Math.cos(a),meshY+r*Math.sin(a),z+d])
      }),0x566268)
    }
    for(const z of [frontBeam,aftBeam]){
      const y=catFrame(z).edge
      frame.disc(side,y+.079,z,.036,meshY-y-.079,ink)
      frame.disc(side,y+.084,z,.039,.008,0x303840)
      frame.panel(1.02*side,meshY-.046,z,.215,.091,.137,.032,0x28313a)
      frame.rod([side*1.126,meshY,z],[side*1.132,meshY,z],.016,metal)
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
      sewn.disc(x,y-.012,z,.014,.011,0x858f96)
      sewn.disc(x,y-.001,z,.011,.002,0xc9cdc8)
      sewn.disc(x,y+.001,z,.006,.001,ink)
      if(j){
        const [u,h,w]=points[j-1]
        const step=Math.hypot(u-x,w-z)
        const dx=(x-u)*.012/step,dz=(z-w)*.012/step
        const a:Point=[u+dx,h+.007,w+dz],b:Point=[x-dx,y+.007,z-dz]
        sewn.rod(points[j-1],a,.0038,cord)
        sewn.rod(a,b,.0038,cord)
        sewn.rod(b,points[j],.0038,cord)
      }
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
