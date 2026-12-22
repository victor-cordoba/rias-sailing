import * as T from 'three/webgpu'
import {defaults,knot,rad,type Input} from './sim.ts'

export type TrafficWind=Pick<Input,'from'|'wind'>
const prevailing:TrafficWind=defaults()

// The traffic circuit supplies the actual velocity and unit heading, not
// the player's course. Apparent wind is a FROM vector in east/south metres.
export function trafficTrim(dx:number,dz:number,vx:number,vz:number,wind:TrafficWind=prevailing){
  const x=vx+Math.sin(wind.from*rad)*wind.wind*knot
  const z=vz-Math.cos(wind.from*rad)*wind.wind*knot
  const side=-dz*x+dx*z,along=dx*x+dz*z
  const speed=Math.hypot(x,z),awa=Math.atan2(Math.abs(side),along)
  // Ease through the centreline at a tack, a gybe or a calm. Both sails
  // draw to leeward. The fixed itinerary does not simulate running by the lee.
  const lee=-side/Math.hypot(side,.085*speed+.08)
  const angle=lee*Math.min(43*rad,Math.max(0,awa-12*rad)*.59)
  const draft=lee*.085*Math.min(1,speed/3.3,awa/(40*rad))
  const roll=-lee*Math.min(.094,.0019*side*side)
  return {angle,draft,roll}
}

const rows=12,columns=8,ring=8
const panel=(rows+1)*(columns+1),count=2*panel+2*ring
type Grid={setXYZ:(index:number,x:number,y:number,z:number)=>void}

// Rotate around each sail's own luff. The jib stays pinned to the inclined
// forestay at every height, and the main foot follows the actual spar.
function shape(position:Grid,angle:number,draft:number){
  let index=0
  for(let k=0;k<2;k++){
    const main=k===0,rake=main?0:2.79/7.08
    const up=1/Math.hypot(1,rake),aft=rake*up
    for(let i=0;i<=rows;i++){
      const u=i/rows,y=main?2+7*u:1.19+6.81*u
      const start=main?-.8:-3.59+(y-1)*rake
      const chord=(main?3.49:2.41)*(1-.982*u)
      const theta=angle*(main?1:.79)*(1+.065*u)
      const sin=Math.sin(theta),cos=Math.cos(theta)
      // Flatten the head near the shrouds and pin the foot to the boom.
      const fullness=chord*draft*(main?Math.min(1,i/2)*(1-.68*u):1)
      for(let j=0;j<=columns;j++){
        const t=j/columns,depth=4*t*(1-t)*fullness,length=t*chord
        const lift=length*up*(1-cos)+depth*sin
        position.setXYZ(index++,length*up*sin+depth*cos,y+aft*lift,start+length-up*lift)
      }
    }
  }
  const sin=Math.sin(angle),cos=Math.cos(angle)
  for(let i=0;i<2;i++)for(let j=0;j<ring;j++){
    const a=j*2*Math.PI/ring,r=.055*Math.cos(a),length=3.55*i
    position.setXYZ(index++,sin*length+cos*r,1.95+.055*Math.sin(a),-.8+cos*length-sin*r)
  }
}

// One small dynamic mesh for two cloths and the boom. No geometry is rebuilt
// on a physics-only traffic tick or while the sail angles are unchanged.
export function trafficRig(boat:T.Group,stripe:number){
  const geometry=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const ink=new T.Color(),faces:number[]=[]
  function quad(a:number,b:number,c:number,d:number){faces.push(a,b,c,b,d,c)}
  for(let k=0;k<2;k++)for(let i=0;i<=rows;i++){
    ink.setHex(i===9||i===10?stripe:k===0?0xf0ede1:0xd7d9d1)
    for(let j=0;j<=columns;j++){
      const a=k*panel+i*(columns+1)+j
      color.setXYZ(a,ink.r,ink.g,ink.b)
      if(i<rows&&j<columns)quad(a,a+1,a+columns+1,a+columns+2)
    }
  }
  ink.setHex(0xb4b9b2)
  for(let j=0;j<ring;j++){
    const a=2*panel+j,b=2*panel+(j+1)%ring
    color.setXYZ(a,ink.r,ink.g,ink.b)
    color.setXYZ(a+ring,ink.r,ink.g,ink.b)
    quad(a,b,a+ring,b+ring)
  }
  geometry.setAttribute('position',position)
  geometry.setAttribute('color',color)
  geometry.setIndex(faces)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,5,-.6),6)
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8})
  const sail=new T.Mesh(geometry,material)
  sail.name='Mayor, foque y botavara'
  boat.add(sail)
  let previous=NaN,camber=NaN
  function trim(angle:number,draft:number){
    if(Math.abs(angle-previous)<.0001&&Math.abs(draft-camber)<.0001)return
    previous=angle
    camber=draft
    shape(position,angle,draft)
    position.needsUpdate=true
    geometry.computeVertexNormals()
  }
  trim(0,0)
  return trim
}
