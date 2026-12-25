import * as T from 'three/webgpu'
import {joinTangent,ropeRadius,samplesOf} from './sheet-route.ts'

const sides=8
export const ring=sides+1
const cos=Array.from({length:ring},(_,i)=>Math.cos(i*2*Math.PI/sides))
const sin=Array.from({length:ring},(_,i)=>Math.sin(i*2*Math.PI/sides))

// One tube per tack, in a single fixed-capacity buffer. Both sides share
// an index layout and a physical cover pitch with the static winch turns.
export function sheetTube(port:number,starboard:number,cruiser:boolean){
  const samplesPerSheet=samplesOf(cruiser)
  const end=new T.Vector3(...joinTangent((cruiser ? .073 : .067)+.00645)).normalize()
  const geometry=new T.BufferGeometry()
  const count=2*samplesPerSheet*ring
  function attribute(n:number){
    return new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage)
  }
  const position=attribute(3),normal=attribute(3),uv=attribute(2)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const faces:number[]=[],paint=new T.Color()
  for(let row=0;row<2;row++){
    paint.setHex(row===0?port:starboard)
    for(let j=0;j<samplesPerSheet;j++)for(let i=0;i<ring;i++){
      const k=(row*samplesPerSheet+j)*ring+i
      color.setXYZ(k,paint.r,paint.g,paint.b)
      if(j&&i<sides)faces.push(k-ring,k-ring+1,k,k,k-ring+1,k+1)
    }
  }
  geometry.setAttribute('position',position)
  geometry.setAttribute('normal',normal)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('color',color)
  geometry.setIndex(faces)
  const axis=new T.Vector3(),along=new T.Vector3(),across=new T.Vector3()
  const radial=new T.Vector3(),next=new T.Vector3()
  function write(row:number,points:T.Vector3[]){
    // Transport the frame back from the drum. Unstretch the texture as
    // the windward side pays out instead of repeating per segment.
    // The braid is laid from the clew, so it runs through the drum as the
    // sheet comes in, and the fixed turns take up the same phase.
    let length=0,whole=0
    for(let j=1;j<points.length;j++)whole+=points[j].distanceTo(points[j-1])
    const phase=whole/(8*ropeRadius)%1
    along.set(0,1,0)
    for(let j=points.length-1;j>=0;j--){
      const p=points[j]
      if(j===points.length-1)axis.copy(end)
      else if(j)axis.subVectors(p,points[j-1]).normalize()
      else axis.set(0,0,0)
      if(j<points.length-1){
        next.subVectors(points[j+1],p)
        length+=next.length()
        axis.add(next.normalize()).normalize()
      }
      across.crossVectors(axis,along).normalize()
      along.crossVectors(across,axis).normalize()
      for(let i=0;i<ring;i++){
        const k=(row*samplesPerSheet+j)*ring+i
        radial.copy(along).multiplyScalar(cos[i]).addScaledVector(across,sin[i])
        normal.setXYZ(k,radial.x,radial.y,radial.z)
        position.setXYZ(k,p.x+radial.x*ropeRadius,p.y+radial.y*ropeRadius,p.z+radial.z*ropeRadius)
        uv.setXY(k,i/sides,phase-length/(8*ropeRadius))
      }
    }
    if(row===1)position.needsUpdate=normal.needsUpdate=uv.needsUpdate=true
    return whole
  }
  return {geometry,write}
}
