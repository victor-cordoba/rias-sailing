import * as T from 'three/webgpu'

// Original sport keelboat study. Stations measured along local +Z (aft).
// Beam and draft targets are approximate. These are not builder's lines.
// Z, half-beam at the deck edge, sheer, bottom of the canoe body.
const stations=[
  [-4,.012,.855,.035],[-3.8,.142,.816,-.088],[-3.4,.378,.755,-.189],
  [-2.7,.719,.676,-.286],[-1.8,.981,.66,-.356],[-1,1.122,.66,-.393],
  [0,1.224,.66,-.421],[.88,1.255,.66,-.395],[1.8,1.235,.66,-.327],
  [2.75,1.153,.66,-.217],[3.45,1.045,.677,-.101],[4,.933,.704,.018]
]

export function station(z:number){
  z=Math.max(-4,Math.min(4,z))
  let i=0
  while(i<stations.length-2&&stations[i+1][0]<z)i++
  const a=stations[i],b=stations[i+1],span=b[0]-a[0],t=(z-a[0])/span
  // Monotone cubic interpolation. Flatten at extrema to keep the maximum
  // beam on its station and the cockpit rim level with the existing deck.
  function curve(k:number){
    const slope=(j:number)=>(stations[j+1][k]-stations[j][k])/(stations[j+1][0]-stations[j][0])
    const d=slope(i)
    const blend=(v:number)=>d*v>0?2*d*v/(d+v):0
    const left=i===0?d:blend(slope(i-1)),right=i===stations.length-2?d:blend(slope(i+1))
    return a[k]+t*t*(3-2*t)*(b[k]-a[k])+span*t*(1-t)*((1-t)*left-t*right)
  }
  return {beam:curve(1),sheer:curve(2),bottom:curve(3)}
}

export function hullGeometry(){
  const pos:number[]=[],rgb:number[]=[],idx:number[]=[],paint=new T.Color()
  const steps=64
  function point(x:number,y:number,z:number,color:number,shade=1){
    pos.push(x,y,z)
    paint.setHex(color).multiplyScalar(shade)
    rgb.push(paint.r,paint.g,paint.b)
  }
  function join(start:number,count:number,stride:number,reverse=false){
    for(let i=0;i<count;i++)for(let j=0;j<stride-1;j++){
      const a=start+i*stride+j,b=a+1,c=a+stride,d=c+1
      if(reverse)idx.push(a,c,b,b,c,d)
      else idx.push(a,b,c,b,d,c)
    }
  }
  const ivory=0xf1efe7,navy=0x153f55,pale=0xc8d5d1
  // Use separate bands along the waterline and top strake. Cut the
  // topsides with the sheer, and keep the boot stripe parallel to the sea.
  for(const sign of [-1,1]){
    const start=pos.length/3
    for(let i=0;i<=steps;i++){
      const z=-4+8*i/steps,{beam,sheer,bottom}=station(z)
      const chine=.06-bottom
      const width=beam*(.84+.055*z/4)
      const section=(x:number,y:number,c:number)=>point(sign*x,y,z,c)
      for(let j=0;j<7;j++){
        const a=j*Math.PI/14
        section(width*Math.sin(a),bottom+chine*(1-Math.cos(a)),j<5?0x203e4b:0x305561)
      }
      section(width,.06,navy)
      section(width+.004*beam,.082,navy)
      section(width+.007*beam,.089,ivory)
      section(width+.022*beam,.13,pale)
      section(beam*.968,sheer*.56,ivory)
      section(beam*.992,sheer-.128,ivory)
      section(beam*.994,sheer-.116,0xb78c51)
      section(beam*.995,sheer-.094,navy)
      section(beam*.998,sheer-.048,navy)
      section(beam,sheer-.042,ivory)
      section(beam,sheer-.012,ivory)
      section(beam*.994,sheer-0.002,ivory)
      section(beam*.985,sheer,ivory)
    }
    join(start,steps,20,sign<0)
  }
  // Flat centre under the cockpit joinery, recessed non-slip and bright
  // margin on the side decks. Separate normals at the hull/deck joint.
  const start=pos.length/3,nonSlip:number[]=[]
  for(let i=0;i<=steps;i++){
    const z=-4+8*i/steps,{beam,sheer}=station(z)
    for(const f of [1,.94,.93,.83,.82,.56,0,-.56,-.82,-.83,-.93,-.94,-1]){
      const q=Math.abs(f)
      const pad=q===.93||q===.83
      if(pad)nonSlip.push(pos.length/3)
      point(f*beam*.985,sheer,z,pad?0xb8c4c1:ivory,
        q<.82&&z> -1.65&&z<2.85?.77:1)
    }
  }
  join(start,steps,13)
  // End plates follow the same section. Skip the common bottom vertex.
  for(const end of [0,steps]){
    const offset=pos.length/3
    for(let j=0;j<20;j++)for(const side of [0,1]){
      const k=3*((end+side*(steps+1))*20+j)
      point(pos[k],pos[k+1],pos[k+2],pos[k+1]<.081?navy:ivory)
    }
    for(let j=0;j<19;j++){
      const a=offset+2*j
      if(j>0)idx.push(a,a+(end?1:2),a+(end?2:1))
      if(end)idx.push(a+1,a+3,a+2)
      else idx.push(a+1,a+2,a+3)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const grip=new Float32Array(pos.length/3)
  for(const i of nonSlip)grip[i]=1
  geo.setAttribute('deckGrip',new T.BufferAttribute(grip,1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function fitHull(boat:T.Group){
  const hull=new T.Mesh(hullGeometry(),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.27,metalness:.035
  }))
  hull.name='Casco · gelcoat, cinta y regala'
  boat.add(hull)
  // Streamlined fin with a lead foot. Pure geometry, not a sounding.
  const keel=new T.SphereGeometry(1,20,12),p=keel.attributes.position
  for(let i=0;i<p.count;i++){
    const t=(1-p.getY(i))*.5
    p.setXYZ(i,p.getX(i)*(.109-.044*t),-.24-1.2*t,p.getZ(i)*(.79-.3*t)-.33+t*.25)
  }
  keel.computeVertexNormals()
  const coating=new T.MeshStandardMaterial({color:0x234254,roughness:.47})
  boat.add(new T.Mesh(keel,coating))
  const foot=new T.Mesh(new T.SphereGeometry(1,20,10),coating)
  foot.position.set(0,-1.366,-.05)
  foot.scale.set(.168,.124,.67)
  boat.add(foot)
}

// Coarser unit geometry shared across all moored boats. Instance scaling
// sets the length, height and beam. The deck and transom have hard edges.
export function fleetGeometry(){
  const hull=new T.BufferGeometry(),xyz:number[]=[],tints:number[]=[],faces:number[]=[]
  const frames=[[-.5,.011],[-.425,.166],[-.30,.328],[-.14,.439],[.04,.49],[.17,.5],[.30,.487],[.5,.42]]
  const flank=[[1,.38,1,1,1],[.986,.25,.84,.87,.89],[.952,-.105,1,1,1],
    [.94,-.15,.026,.085,.14],[.926,-.213,.026,.085,.14],[.89,-.265,.17,.245,.28],
    [.72,-.41,.045,.09,.12]]
  const ring=[...flank,[0,-.58,.03,.05,.06],...flank.slice().reverse().map(([x,...rest])=>[-x,...rest])]
  const n=ring.length,stride=n+2
  const vertex=(x:number,y:number,z:number,r:number,g:number,b:number)=>{
    xyz.push(x,y,z);tints.push(r,g,b)
  }
  for(const [i,[z,w]] of frames.entries()){
    for(const [x,y,r,g,b] of ring)vertex(x*w,y,z,r,g,b)
    for(const x of [-w,w])vertex(x,.38,z,.91,.91,.84)
    if(i)for(let j=0;j<=n;j++){
      if(j===n-1)continue
      const a=(i-1)*stride+j,b=a+stride
      faces.push(a,b,a+1,a+1,b,b+1)
    }
  }
  for(const i of [0,frames.length-1]){
    const [z,w]=frames[i],base=xyz.length/3
    for(const [x,y,r,g,b] of ring)vertex(x*w,y,z,r,g,b)
    for(let j=0;j<flank.length;j++){
      const a=base+j,b=base+n-1-j
      if(i)faces.push(a,b,a+1)
      else faces.push(a,a+1,b)
      if(j<flank.length-1){
        if(i)faces.push(a+1,b,b-1)
        else faces.push(a+1,b-1,b)
      }
    }
  }
  hull.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  hull.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  hull.setIndex(faces)
  hull.computeVertexNormals()
  return hull
}
