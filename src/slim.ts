import * as T from 'three/webgpu'

/** A geometry of its own with only the vertices that `list` uses, in order of
 *  first use. The levels of detail of a relief used to share one set of 2 m
 *  vertices: a hill drawn with one sample in four took sixteen times its
 *  weight of the graphics card, and nothing could be given back. */
export function slim(from:T.BufferGeometry,list:ArrayLike<number>){
  const parts=Object.entries(from.attributes),id=new Int32Array(parts[0][1].count).fill(-1),used:number[]=[]
  const index=new Uint32Array(list.length)
  for(let i=0;i<list.length;i++){
    const k=list[i]
    if(id[k]<0){id[k]=used.length;used.push(k)}
    index[i]=id[k]
  }
  const geometry=new T.BufferGeometry()
  for(const [name,{array,itemSize:n}] of parts){
    const own=new Float32Array(used.length*n)
    for(let i=0;i<used.length;i++)for(let c=0;c<n;c++)own[i*n+c]=array[used[i]*n+c]
    geometry.setAttribute(name,new T.BufferAttribute(own,n))
  }
  geometry.setIndex(new T.BufferAttribute(used.length>65535?index:new Uint16Array(index),1))
  return geometry
}

/** Takes out of the scene, and of the card, the levels that `gone` names. They
 *  are made again on the way back. Leave some margin between the distance that
 *  makes a level and the one that gives it back. */
export function release(scene:Pick<T.Scene,'remove'>,meshes:Map<number,T.Mesh>,gone:(level:number)=>boolean=()=>true){
  for(const [level,mesh] of meshes)if(gone(level)){
    scene.remove(mesh)
    mesh.geometry.dispose()
    meshes.delete(level)
  }
}
