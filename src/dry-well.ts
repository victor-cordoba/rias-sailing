import * as T from 'three/webgpu'

/**
 * Keeps the sea out of the way below. The sole of the cabin lies under the
 * waterline and the sea is one surface that knows nothing about hulls, so it
 * would show inside. A cover nobody sees goes over the opening once the
 * cabin is painted, and leaves the sea behind it.
 */
type Opening={door:number,sill:number,top:number,face:number,roof:number}
export function dryWell(boat:T.Group,cabin:readonly T.Object3D[],{door:x,sill,top,face,roof}:Opening){
  // One sheet across the bulkhead and another one over the notch of the roof.
  const sheets=[[[-x,sill,face],[x,sill,face],[x,top,face],[-x,top,face]],
    [[-x,top,face],[x,top,face],[x,top,roof],[-x,top,roof]]]
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(sheets.flat(2),3))
  geometry.setIndex(sheets.flatMap((_,i)=>[0,1,2,0,2,3].map(k=>4*i+k)))
  geometry.computeVertexNormals()
  const cover=new T.Mesh(geometry,new T.MeshBasicMaterial({colorWrite:false}))
  cover.name='Entrada al camarote · tapa del agua'
  // The cabin first, then the cover, and the sea with everything else.
  for(const o of cabin)o.renderOrder=-3
  cover.renderOrder=-2
  cover.raycast=()=>{}
  boat.add(cover)
}

/**
 * The same for an open cockpit. Heeled in a seaway, the lee side of the sole
 * dips under the level of the sea outside, and the sea would be drawn in the
 * tub. An unseen lid at the height of the rim goes on after the boat and
 * whoever sails her, and before the sea. `rim` gives its edges from bow to
 * stern as [z, half width, height].
 */
export function dryTub(boat:T.Group,rim:readonly (readonly [number,number,number])[]){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(rim.flatMap(([z,x,y])=>[-x,y,z,x,y,z]),3))
  geometry.setIndex(rim.slice(1).flatMap((_,i)=>[2*i,2*i+2,2*i+1,2*i+1,2*i+2,2*i+3]))
  geometry.computeVertexNormals()
  const lid=new T.Mesh(geometry,new T.MeshBasicMaterial({colorWrite:false}))
  lid.name='Bañera · tapa del agua'
  lid.renderOrder=seaOrder-1
  lid.raycast=()=>{}
  lid.castShadow=lid.receiveShadow=false
  boat.add(lid)
}
// The sea is painted after the lids and after everything they wait for.
export const seaOrder=2
