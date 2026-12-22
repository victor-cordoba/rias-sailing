import {rande} from './navigation.ts'

// Visually picked centres of a subset of rafts in the PNOA bridge crop.
// The left and top edges correspond to UTM 526300 E, 4683600 N (25829).
// Local first-order conversion at the bridge, with grid convergence.
// Layout at the date of the image only. Not an aquaculture inventory.
const pixels=[
  [513,360],[529,325],[536,347],[552,318],[561,292],[564,338],[574,307],
  [579,304],[581,277],[587,326],[595,250],[595,298],[606,270],[608,316],
  [619,290],[633,258],[642,305],[643,279],[655,249],[667,267],[680,289],
  [445,491],[445,509],[463,504],[466,483],[482,504],[485,476],[501,493],
  [509,475],[251,644],[268,628],[287,611],[303,594],[321,577],[774,292],
  [779,315],[784,334],[786,354],[792,285],[796,308],[800,330],[806,346],
  [808,278],[813,301],[821,321],[822,348],[821,268],[831,294],[839,316],
  // West of the span, PNOA bridge crop. Partial selection.
  [125,515],[130,492],[107,525],[86,560],[87,539],[89,519],[89,500],
  [69,532],[67,555],[68,571],[50,587],[51,567],[49,546],[46,525]
]
export function bridgePoint(u:number,v:number){
  const east=u-422.8,south=v-437.5
  return {
    x:rande.x+3.989*east-.016*south,
    z:rande.z+.016*east+4.006*south
  }
}

export const randeRafts=pixels.map(([u,v])=>{
  return {
    ...bridgePoint(u,v),
    angle:(u%11-5)*.074
  }
})
