type Anchor={x:number,y:number}
type Town=Anchor & {name:string,width:number}
export type Box=Anchor & {rx:number,ry:number}
const overlaps=(a:Box,b:Box)=>Math.abs(a.x-b.x)<a.rx+b.rx+3&&Math.abs(a.y-b.y)<a.ry+b.ry+3

// Screen pixels. Try positions on all sides of the named place. On a
// small chart omit a label rather than cover the boat or another town.
export function placeNames(w:number,h:number,towns:Town[],blocked:Box[]){
  const labels:(Town & {cx:number,cy:number})[]=[]
  const used:Box[]=[]
  for(const t of towns){
    if(t.x<0||t.y<0||t.x>w||t.y>h)continue
    const rx=t.width/2,ry=9
    for(const [dx,dy] of [[0,26],[0,-26],[rx+13,0],[-rx-13,0],[rx+12,-21],[-rx-12,21]]){
      const x=t.x+dx,y=t.y+dy
      if(x-rx<4||x+rx>w-4||y-ry<4||y+ry>h-4)continue
      const box={x,y,rx,ry}
      if(used.some(o=>overlaps(box,o))||blocked.some(o=>overlaps(box,o)))continue
      used.push(box)
      labels.push({...t,cx:x,cy:y})
      break
    }
  }
  return labels
}
