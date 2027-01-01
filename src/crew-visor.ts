import * as T from 'three/webgpu'
import type {Body} from './crew-body.ts'

// The head is still on the boat, casting its usual shadow. The skipper
// sees the very same skinned vertices as everyone else, but from inside
// the collar. Only a second index buffer is needed for that viewpoint.
export const crewShadowLayer=7

export function fromCollar(mesh:T.SkinnedMesh,header:Body['header']){
  const source=mesh.geometry,view=new T.BufferGeometry()
  for(const [name,a] of Object.entries(source.attributes))view.setAttribute(name,a)
  const joint=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight')
  const p=source.getAttribute('position'),index=source.index!
  const show=new Uint8Array(p.count)
  const arms=header.bones.map(name=>/^(ua[12]|fa[12]|hand)\./.test(name))
  const neck=header.bones.map(name=>name==='neck'||name==='head')
  for(let i=0;i<p.count;i++){
    let sleeve=0,above=0
    for(let j=0;j<4;j++){
      const k=joint.getComponent(i,j),w=weight.getComponent(i,j)
      if(arms[k])sleeve+=w
      if(neck[k])above+=w
    }
    // Sleeves and a storm collar follow the neck as well as the chest.
    // Cutting below the clavicles lets the camera see inside the jacket.
    if(sleeve>.22||above<.32&&p.getY(i)<header.joints.neck[1]-.045)show[i]=1
  }
  const keep:number[]=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    if(show[a]&&show[b]&&show[c])keep.push(a,b,c)
  }
  view.setIndex(keep)
  const body=mesh.clone(false)
  body.name='A la rueda'
  body.geometry=view
  body.castShadow=false
  body.userData.lit=true
  return body
}
