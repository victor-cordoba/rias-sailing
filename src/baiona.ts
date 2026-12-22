// Monterreal and the town quay in the common ria.webp frame (16 m/px).
// Both the crests and the port traces are approximate. Piles, berths and
// the replica's berth are scenic, not current port records or hydrography.
export const pintaPier={x:-9646.6,z:13712.8,angle:-.41}
export const yachtClub={x:-9854,z:13237}

type Site={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,
    kind?:'ashlar'|'hip'|'pane'|'house'|'fitting')=>void
  solid:(x:number,z:number,w:number,d:number)=>void
  quay:(x:number,z:number,w:number,d:number,y?:number)=>void
  facing:(w:number,z:number,top:number)=>void
}
type Area=(x:number,z:number,a:number,floating?:boolean)=>Site
type Pier=(x:number,z:number,a:number,length:number,gap:number)=>void

export function buildBaiona(area:Area,pontoon:Pier){
  const granite=0xcac4b7,slate=0x49595a
  const arm=area(-9680,13241,-.06)
  arm.quay(0,0,304,14,3.15)
  arm.facing(304,-7,3.15)
  arm.put(0x969284,0,3.87,-6.5,305,1.32,1,'ashlar')
  const clubhouse=area(yachtClub.x,yachtClub.z,-.12)
  clubhouse.quay(0,0,70,46,3.05)
  clubhouse.put(0xf4f0df,0,6.78,0,43,7,21,'house')
  clubhouse.put(0xbf6c4a,0,11.89,0,46,3.5,23,'hip')
  clubhouse.put(granite,0,6.6,12,53,.54,7)
  for(let i=-6;i<=6;i++){
    clubhouse.put(0x243d48,3.2*i,8.4,10.6,2.98,2.4,.13,'pane')
    clubhouse.put(0xf6f4ee,i*4,4.8,14,.36,3.52,.36)
  }
  // Finger piers run south from the outer arm. Fleet geometry and fittings
  // reuse the Vigo generator. Run this last to leave its seeded fleet intact.
  for(const [x,length] of [[-9800,102],[-9756,111],[-9712,132],[-9668,112],[-9624,90]]){
    pontoon(x,13241+(x+9680)*.06,Math.PI,length,5.45)
  }
  const light=area(-9531,13249,0)
  light.put(0xfcf2d8,0,6.35,0,2.9,6.22,2.9)
  light.put(0x35836d,0,8.51,0,3,1.05,3)
  light.put(slate,0,9.77,0,3.5,.32,3.5)
  light.put(0x93dbaa,0,10.52,0,1.16,1.22,1.16)
  const town=area(-9690,13779,-.41)
  town.quay(0,0,13.2,185,2.82)
  for(let i=-4;i<=4;i++){
    town.put(slate,5.3,3.35,i*19,.75,.77,1.18,'fitting')
    town.put(0x363936,6.69,1.24,i*19,.28,3.13,1.28)
  }
  const landing=area(-9690,13779,-.41,true)
  landing.put(0x72583e,8,.51,-76,2.8,.56,34)
  landing.solid(8,-76,2.8,34)
}
