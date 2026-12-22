import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// A clump of stiff leaves. A wider dark foot disappears into the sand
// and the two sections of each leaf tilt under the same prevailing wind.
// One shared instanced shape, without transparent planes or alpha sorting.
export function duneGrass(){
  const geometry=new T.BufferGeometry()
  const points:number[]=[],colors:number[]=[],indices:number[]=[]
  for(let i=0;i<10;i++){
    const angle=i*2.399963
    const ca=Math.cos(angle),sa=Math.sin(angle),base=.24*noise(16,i)
    const breadth=.051+.038*noise(i,71)
    const height=.64+.58*noise(12,i)
    const span=.16+.42*noise(i,3)
    const n=points.length/3
    for(const t of [0,.59,1]){
      const d=base+span*t*t
      const x=d*ca+.14*t*t,z=d*sa+.037*t
      const light=.69+.38*noise(i,11)
      for(const sign of t===1?[0]:[-1,1]){
        points.push(x+sign*sa*breadth*(1-t*.6),t*height-.17,z-sign*ca*breadth*(1-t*.6))
        colors.push((.32+.68*t)*light,(.42+.54*t)*light,(.29+.51*t)*light)
      }
    }
    indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
