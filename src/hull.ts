import * as T from 'three/webgpu'

import {cockpit} from './j80-cockpit.ts'
import {raked,station} from './lines-plan.ts'
export {station}

export function hullGeometry(steps=64){
  const pos:number[]=[],rgb:number[]=[],idx:number[]=[],paint=new T.Color()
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
  const ivory=0xf4f4f0,navy=0x153f55,pale=0xe7eae3
  // Use separate bands along the waterline and top strake. Cut the
  // topsides with the sheer, and keep the boot stripe parallel to the sea.
  for(const sign of [-1,1]){
    const start=pos.length/3
    for(let i=0;i<=steps;i++){
      const z=-4+8*i/steps,{beam,sheer,bottom}=station(z)
      const chine=.06-bottom
      const width=beam*(.84+.055*z/4)
      const section=(x:number,y:number,c:number)=>point(sign*x,y,raked(z,y),c)
      for(let j=0;j<7;j++){
        const a=j*Math.PI/14
        section(width*Math.sin(a),bottom+chine*(1-Math.cos(a)),j<5?0x203e4b:0x305561)
      }
      section(width,.06,navy)
      section(width+.004*beam,.082,navy)
      section(width+.007*beam,.089,ivory)
      section(width+.022*beam,.13,pale)
      section(beam*.968,sheer*.56,ivory)
      section(beam*.992,sheer-.077,ivory)
      section(beam*.994,sheer-.071,0xc2c7c5)
      section(beam*.995,sheer-.067,navy)
      section(beam*.998,sheer-.05,navy)
      section(beam,sheer-.047,ivory)
      section(beam,sheer-.012,ivory)
      section(beam*.994,sheer-0.002,ivory)
      section(beam*.985,sheer,ivory)
    }
    join(start,steps,20,sign<0)
  }
  // Preserve the gunwale stations, with extra cuts for the cockpit and
  // for the cabin under the coachroof.
  // Only the central bays are open. The continuous shell stays underneath.
  const start=pos.length/3,nonSlip:number[]=[],halves:number[]=[]
  const stations=[...new Set([...Array.from({length:steps+1},(_,i)=>-4+8*i/steps),cockpit.well,cockpit.front-.006,cockpit.front,cockpit.aft])].sort((a,b)=>a-b)
  for(const [i,z] of stations.entries()){
    const {beam,sheer}=station(z),edge=beam*.985
    const inner=z>=cockpit.front&&z<=cockpit.aft?cockpit.half:Math.min(z<cockpit.front?.58:cockpit.half,edge*.67)
    for(const f of [1,.94,.93,.83,.82,inner/edge,0,-inner/edge,-.82,-.83,-.93,-.94,-1]){
      const q=Math.abs(f)
      const pad=q===.93||q===.83
      if(pad)nonSlip.push(pos.length/3)
      halves.push(edge)
      point(f*edge,sheer,z,ivory,q<.82&&z> -1.65&&z<cockpit.aft-.01?.82:1)
    }
    if(!i)continue
    const left=start+(i-1)*13
    for(let j=0;j<12;j++){
      if((j===5||j===6)&&z>cockpit.well&&z<=cockpit.aft)continue
      const a=left+j
      idx.push(a,a+1,a+13,a+1,a+14,a+13)
    }
  }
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
  // Half-width of the deck at each station, so the shader can lay out the
  // nonslip panels at a constant distance from the gunwale.
  const half=new Float32Array(pos.length/3)
  half.set(halves,start)
  geo.setAttribute('deckHalf',new T.BufferAttribute(half,1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function fitHull(boat:T.Group){
  const hull=new T.Mesh(hullGeometry(),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.27,metalness:.035
  }))
  hull.userData.topsides=true
  hull.name='Casco · gelcoat, cinta y regala'
  boat.add(hull)
  // Swept fin that swells into a lead bulb at its foot, lofted from foil
  // sections: level, leading edge, chord, half thickness. Not a sounding.
  const rows=[[-.2,-.76,1.06,.062],[-.55,-.66,.93,.054],[-.95,-.56,.82,.05],
    [-1.18,-.53,.8,.058],[-1.3,-.56,.88,.094],[-1.39,-.6,.97,.128],
    [-1.45,-.58,.94,.112],[-1.482,-.48,.74,.06],[-1.49,-.3,.4,.004]]
  const ring=28,xyz:number[]=[],faces:number[]=[]
  for(const [level,lead,chord,thick] of rows)for(let i=0;i<ring;i++){
    const a=i*2*Math.PI/ring,u=(1-Math.cos(a))*.5
    // Blunt entry and a fine run aft, like the section of a foil.
    xyz.push(thick*Math.sin(a)*(1.3-.92*u)*Math.sqrt(Math.min(1,u*9+.04)),level,lead+u*chord)
  }
  for(let r=0;r<rows.length-1;r++)for(let i=0;i<ring;i++){
    const a=r*ring+i,b=r*ring+(i+1)%ring
    faces.push(a,a+ring,b,b,a+ring,b+ring)
  }
  const keel=new T.BufferGeometry()
  keel.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  keel.setIndex(faces)
  keel.computeVertexNormals()
  const fin=new T.Mesh(keel,new T.MeshStandardMaterial({color:0x234254,roughness:.47}))
  fin.name='Quilla · aleta y bulbo'
  boat.add(fin)
}

// Coarser unit geometry shared across all moored boats. Instance scaling
// sets the length, height and beam. The deck and transom have hard edges.
export const berthFrames=[[-.5,.011],[-.425,.166],[-.30,.328],[-.14,.439],[.04,.49],[.17,.5],[.30,.487],[.5,.42]] as const
export function fleetGeometry(){
  const hull=new T.BufferGeometry(),xyz:number[]=[],tints:number[]=[],faces:number[]=[]
  const frames=berthFrames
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
