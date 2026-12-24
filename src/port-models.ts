// Third-party models in the working port: trawlers alongside the fish
// quay of O Berbés, wooden boats on its apron, portal cranes on the
// shipyard quay and yard gantries over the container rows of Guixar.
// Illustrative berths and poses. Credits in ASSETS.md.
import * as T from 'three/webgpu'
import {model} from './models.ts'
import {fishApron,fromFrame,yards} from './berbes.ts'
import {guixarFrame,guixarPoint} from './guixar.ts'

// Along the seaward face of the fish quay, 57.5 m from its axis. U runs
// along the quay; a negative turn leaves the bow the other way.
const beam=5.5,length=15
export const trawlerBerths=[[-214,1],[-196,-1],[-58,1],[96,-1],[114,-1],[252,1]]
  .map(([u,way])=>({...fromFrame(fishApron,u,-57.5-1.1-beam/2),yaw:fishApron.angle+Math.PI/2*way,beam,length}))
// Legs in the lanes at 41.5 and 68.5 m from the berth line; the
// cantilever reaches the last row. Travel is along the rows.
export const yardGantries=[-210,-45,135,270]
  .map(u=>({...guixarPoint(u,65.6),y:guixarFrame.top,yaw:guixarFrame.angle+Math.PI}))

// Wooden boats hauled out on their chocks, 8 to 11 m behind the quay face.
export const hauledBoats=[[-150,-48.5,.35],[-141,-47,-2.7],[28,-48,1.9],[176,-47.5,-.4]]
  .map(([u,v,turn])=>({...fromFrame(fishApron,u,v),y:4.08,yaw:fishApron.angle+turn}))
// One portal crane per shipyard berth, on the quay top. The model has its
// jib towards +Z and the portal 10.86 m behind the origin: `slew` turns
// the whole crane about the portal, 0 with the jib square over the water.
const portal=10.86
export const quayCranes=[.1,-.12,.05,-.08]
  .map((slew,i)=>({...fromFrame(yards,i*105-166,12),y:4.08,yaw:yards.angle+Math.PI+slew}))

// `afloat` follows the tide. Both groups hide beyond sight of the docks.
export function portModels(port:T.Group){
  const afloat=new T.Group(),ashore=new T.Group(),hauled=new T.Group()
  port.add(afloat,ashore,hauled)
  if(typeof document!=='undefined'){
    const shade=(o:T.Object3D)=>o.traverse(m=>{m.castShadow=m.receiveShadow=true})
    for(const [i,b] of trawlerBerths.entries())model('pesquero').then(boat=>{
      boat.position.set(b.x,0,b.z)
      boat.rotation.set(0,b.yaw,(i%3-1)*.012)
      shade(boat)
      afloat.add(boat)
    },()=>{})
    for(const b of hauledBoats)model('barca').then(boat=>{
      boat.position.set(b.x,b.y,b.z)
      boat.rotation.y=b.yaw
      shade(boat)
      hauled.add(boat)
    },()=>{})
    for(const c of quayCranes)model('grua-muelle').then(crane=>{
      const base=new T.Group()
      base.position.set(c.x,c.y,c.z)
      base.rotation.y=c.yaw
      crane.position.z=portal
      shade(crane)
      base.add(crane)
      hauled.add(base)
    },()=>{})
    for(const g of yardGantries)model('grua').then(crane=>{
      crane.position.set(g.x,g.y,g.z)
      crane.rotation.y=g.yaw
      shade(crane)
      ashore.add(crane)
    },()=>{})
  }
  const near=(x:number,z:number,f:{x:number,z:number},reach:number)=>Math.hypot(f.x-x,f.z-z)<reach
  return (x:number,z:number,magnified:boolean,level:number)=>{
    afloat.position.y=level
    afloat.visible=near(x,z,fishApron,magnified?5200:1900)
    hauled.visible=near(x,z,fishApron,magnified?9000:4200)
    ashore.visible=near(x,z,guixarFrame,magnified?9000:4200)
  }
}
