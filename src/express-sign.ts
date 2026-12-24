import * as T from 'three/webgpu'
import {vec3} from 'three/tsl'
import {crewSign,signWidth} from './crew-sign.ts'
import {pilots,type PilotId} from './express-crew.ts'

// The racing bands of the crew selector, behind the boat. The sign hangs from
// the camera and is painted over the night and under the boat, whatever
// lies between them: no freighter, wave or fog cuts the name.
const away=10,front=9
export function pilotSign(cam:T.PerspectiveCamera,boat:T.Object3D){
  const signs=new Map<PilotId,ReturnType<typeof crewSign>>()
  function make(id:PilotId){
    const sign=crewSign(pilots.find(p=>p.id===id)!.name)
    sign.object.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const m=o.material as T.MeshBasicNodeMaterial
      // Solid paint goes before the boat. Glass and spray still come later.
      m.transparent=m.depthTest=m.depthWrite=false
      m.alphaTest=.5
      m.colorNode=vec3(m.colorNode as unknown as ReturnType<typeof vec3>).mul(.57)
      o.renderOrder=1+(o.position.z+.1)*10
      o.frustumCulled=false
    })
    cam.add(sign.object)
    signs.set(id,sign)
    return sign
  }
  // `room` is the free part of the screen, in pixels. The boat waits `drop`
  // below its middle, so the name can stand clear above her.
  function draw(id:PilotId|undefined,since:number,room:{width:number,height:number,drop:number}){
    if(id&&!signs.has(id))make(id)
    for(const [who,sign] of signs)sign.update(since,who===id?1:0)
    if(!id)return
    boat.traverse(o=>{if(o instanceof T.Mesh)o.renderOrder=front})
    const {object,height}=signs.get(id)!,unit=2*away*Math.tan(cam.fov*Math.PI/360)/innerHeight
    const size=Math.min(room.width*.86/signWidth,room.height*.56/height)
    object.scale.setScalar(size*unit)
    object.position.set(0,(room.drop+room.height*.5-size*height*.56)*unit,-away)
  }
  return {draw,dispose(){for(const s of signs.values()){cam.remove(s.object);s.dispose()}}}
}
