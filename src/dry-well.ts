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
