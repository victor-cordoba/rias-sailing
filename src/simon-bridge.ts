import * as T from 'three/webgpu'
import {passageLength,passageWidth} from './simon-site.ts'

// Game-scale masonry arcade, +X along the footway. The arched soffits
// continue all the way through. Do not turn their apertures into routes.
export const openings=[-10,0,10]
export const radius=4.25,spring=.72,rise=2.55,deckTop=3.92
export function bridgeMasonry(){
  const half=passageLength/2,foot=-1.8
  const shape=new T.Shape()
  shape.moveTo(-half,foot)
  for(const u of openings){
    shape.lineTo(u-radius,foot)
    shape.lineTo(u-radius,spring)
    shape.absellipse(u,spring,radius,rise,Math.PI,0,true,0)
    shape.lineTo(u+radius,foot)
  }
  shape.lineTo(half,foot)
  shape.lineTo(half,deckTop)
  shape.lineTo(-half,deckTop)
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:passageWidth,curveSegments:12,bevelEnabled:false})
  g.translate(0,0,-passageWidth/2)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/12,(p.getY(i)-foot)/(deckTop-foot))
  return g
}
