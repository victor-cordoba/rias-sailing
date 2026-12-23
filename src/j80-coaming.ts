import * as T from 'three/webgpu'
import mould from './j80-mould.json' with {type:'json'}

// Reuse the single right-hand Blender mould for both sides, reversing
// triangle winding on the port side. Coordinates are quantised at 0.1 mm.
export function coamings(){
  const pos:number[]=[],normals:number[]=[],grip:number[]=[],rgb:number[]=[],faces:number[]=[]
  const tint=new T.Color(),n=new T.Vector3()
  for(const side of [1,-1]){
    const offset=pos.length/3
    for(const [x,y,z,a,b,c,ao,pad] of mould.points){
      pos.push(side*x/10000,y/10000,z/10000)
      n.set(side*a,b,c).normalize().toArray(normals,normals.length)
      grip.push(pad/255)
      tint.setHex(pad?0xb9c6c2:0xeeede3).multiplyScalar(ao/255).toArray(rgb,rgb.length)
    }
    for(let i=0;i<mould.faces.length;i+=3){
      faces.push(offset+mould.faces[i],offset+mould.faces[i+(side>0?1:2)],offset+mould.faces[i+(side>0?2:1)])
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('deckGrip',new T.Float32BufferAttribute(grip,1))
  g.setIndex(faces)
  const both=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.02,roughness:.31}))
  both.name='Brazolas · J/80'
  both.userData.fromBlender=true
  return both
}
