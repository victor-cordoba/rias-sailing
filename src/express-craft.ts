import * as T from 'three/webgpu'
import {batch} from './deck.ts'
import {model,repaint} from './models.ts'
import {patrolCraft} from './express-power.ts'
export {expressCraft,patrolCraft} from './express-power.ts'
export {deckCrane} from './express-freighter.ts'

const night=0x172331,rubber=0x111926,steel=0xa9bdc5,white=0xefeadd
const orange=0xfb4824,glass=0x15425a,brass=0xf4a936

// A fictional delivery crew in two Series III station wagons, one in the
// original green and one in sand. The roof racks take the actual cargo
// during the scoring animation, at `rack` in express-haul.ts.
export function landingParty(cars:T.Group){
  if(typeof document==='undefined'){boxCars(cars);return}
  for(const side of [-1,1]){
    model('land-rover').then(car=>{
      if(side===1)repaint(car,'base_material','land-rover-arena')
      car.position.x=side*4
      car.traverse(o=>{o.castShadow=o.receiveShadow=true})
      cars.add(car)
    },()=>{
      // No model: the earlier box cars, brought down to the same roof line.
      if(side===1)return
      const spare=new T.Group()
      spare.scale.set(.6,.75,.9)
      spare.position.x=0
      cars.add(spare)
      boxCars(spare)
    })
  }
}

function boxCars(cars:T.Group){
  const steelwork=batch(cars,.28,.44)
  for(const side of [-1,1]){
    const x=side*4,body=side===1?orange:brass
    steelwork.box(x,.59,0,2.93,.43,4.99,rubber)
    steelwork.box(x,1.06,0,2.87,.72,4.91,body)
    steelwork.box(x,1.87,-.45,2.65,1.01,3.21,glass)
    steelwork.box(x,2.4,-.45,2.79,.14,3.4,body)
    steelwork.box(x,1,2.49,1.6,.48,.12,night)
    steelwork.box(x,.6,2.57,3,.22,.3,steel)
    for(let j=-3;j<=3;j++){
      steelwork.box(x+.19*j,1,2.561,.056,.42,.05,steel)
      steelwork.box(x,2.56,-.4+.39*j,2.68,.08,.063,night)
    }
    for(const k of [-1,1]){
      for(const z of [-1.56,1.56]){
        steelwork.rod([x+k*1.19,.54,z],[x+k*1.69,.54,z],.548,rubber)
        steelwork.rod([x+k*1.67,.54,z],[x+k*1.71,.54,z],.316,steel)
        steelwork.box(x+k*1.49,1.15,z,.39,.16,1.44,body)
      }
      for(const z of [-2,-.32,1.1])steelwork.box(x+k*1.3,1.84,z,.12,1.06,.121,body)
      steelwork.box(x+k*1.28,2.61,-.45,.12,.15,3.34,rubber)
      steelwork.box(x+k*1.51,1.68,.95,.45,.25,.15,night)
      steelwork.rod([x+k*1.032,1.075,2.41],[x+k*1.032,1.075,2.57],.269,white)
      steelwork.rod([x+k*.98,.66,2.59],[x+k*.98,.66,2.84],.109,rubber)
    }
  }
  steelwork.finish()
}

// The run is made in a centre-console RIB with four outboards or on a
// three-seat water scooter. Each berth gives, in metres of the ship with
// the bow towards -Z and the origin on the waterline, where the skipper
// holds on, sits or stands, where his face ends up, and the cradle of each
// bale. `afloat` turns true when the model has landed: until then, and
// after a failed download, the drawn hull of express-power stays out.
type P3=[number,number,number]
export const afloat=[false,false]
export const berths=[{
  // Wheel on the aft face of the console, to port of the centreline.
  wheel:[-.29,1.48,1.22] as P3,rim:[.17,.148,-.085] as P3,
  hip:[-.29,1.31,1.86] as P3,foot:[.19,.46,1.9] as P3,face:2.19,
  speaker:[.5,.36,1.95] as P3,stern:4.65,
  bale:[.8,.42,.6] as P3,
  slot:(side:number,row:number):P3=>[side*.42,.4+.032*row,.02-row*.7]
},{
  grip:[.4,1.03,-.45] as P3,
  hip:[0,.85,.22] as P3,foot:[.48,.3,-.05] as P3,face:1.7,
  speaker:[-.5,.22,.45] as P3,stern:1.95,
  bale:[.44,.27,.31] as P3,
  // Four on the aft platform and two strapped on top of them.
  slot:(side:number,row:number):P3=>row<2?[side*.23,.34-.03*row,1.42+row*.32]:[side*.23,.6,1.58]
}] as const
const band='Banda',glow=.22
export function runabout(ship:T.Group,jet:boolean){
  const berth=new T.Group()
  ship.add(berth)
  if(typeof document==='undefined')return berth
  model(jet?'moto-agua':'planeadora').then(boat=>{
    boat.rotation.y=Math.PI
    boat.traverse(o=>{
      o.castShadow=o.receiveShadow=true
      const mat=(o as T.Mesh).material as T.Material|undefined
      if(mat?.transparent)mat.depthWrite=true
      // The rubbing band is fluorescent paint: it keeps some colour of its
      // own on a moonless run, on purpose, so the boat can be told apart.
      if(mat?.name===band){
        const paint=mat as T.MeshStandardMaterial
        paint.emissive.copy(paint.color)
        paint.emissiveIntensity=glow
      }
    })
    berth.add(boat)
    afloat[jet?1:0]=true
  },()=>{})
  return berth
}

// The two services that chase the run. Vigilancia Aduanera sends a 22 m
// patrol vessel in navy and white; the Guardia Civil, a cabin launch in
// green and white. Bow towards -Z, origin on the waterline. The lights,
// the mount and the wake of express-view.ts sit on `launchDecks`.
export const launchDecks=[
  {mount:[0,1.55,-7.2],arch:[0,3.74,.4],side:[.95,-.04],bow:[.9,1.72,-9.1],wake:[1.9,14.2]},
  {mount:[0,.8,-2.9],arch:[0,1.8,.68],side:[.62,-.04],bow:[.42,.95,-3.7],wake:[1.42,7]}
] as const
export function patrolLaunch(g:T.Group,green:boolean){
  if(typeof document==='undefined'){patrolCraft(g,green);return}
  model(green?'guardia-civil':'aduanas').then(boat=>{
    boat.rotation.y=Math.PI
    boat.traverse(o=>{
      o.castShadow=o.receiveShadow=true
      // The screen shares a blended material with solid parts.
      const mat=(o as T.Mesh).material as T.Material|undefined
      if(mat?.transparent)mat.depthWrite=true
    })
    g.add(boat)
  },()=>patrolCraft(g,green))
}
