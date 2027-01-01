import {noise} from '../noise.ts'
import type {Area as Plain,Site as Brushes} from './zone.ts'

// Pieces shared by the harbours of Sanxenxo, Portonovo and Raxó. Everything
// is laid from one point to another, as read on the photo. In a site turned
// from `a` to `b`, v runs along the line and u < 0 lies on its right hand.
type Kind='box'|'wall'|'balcony'|'pane'|'rubble'|'hull'|'car'|'house'|'hip'|'ashlar'|'tree'
export type Point=readonly [number,number]
/** Brushes of port.ts that the type of the zones leaves out. */
export type Site=Omit<Brushes,'put'>&{
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(c:number,a:[number,number,number],b:[number,number,number],width:number,kind?:Kind)=>void
}
export type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
export const wide=(area:Plain)=>area as unknown as Area
export type Ground=(x:number,z:number)=>number

export const white=0xf1efe6,concrete=0xc4c0b4,steel=0x7d8686,clay=0xb0684a,glass=0x23424a,granite=0xcabd9f
export const pick=<V>(list:readonly V[],r:number)=>list[Math.min(list.length-1,Math.floor(r*list.length))]
export const span=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export const turn=(a:Point,b:Point)=>Math.atan2(b[0]-a[0],b[1]-a[1])
export const along=(area:Area,a:Point,b:Point,floating=false)=>area(a[0],a[1],turn(a,b),floating)
export const legs=(line:readonly Point[])=>line.slice(1).map((b,i)=>[line[i],b] as const)
/** Evenly spaced points of a polyline, `off` metres to its left (u > 0). */
export function walk(line:readonly Point[],step:number,off=0,start=step/2){
  const out:{x:number,z:number,angle:number,s:number}[]=[]
  let rest=start,s=0
  for(const [a,b] of legs(line)){
    const long=span(a,b),angle=turn(a,b),sin=Math.sin(angle),cos=Math.cos(angle)
    for(;rest<long;rest+=step)out.push({x:a[0]+rest*sin+off*cos,z:a[1]+rest*cos-off*sin,angle,s:s+rest})
    rest-=long
    s+=long
  }
  return out
}

/** Vertical face along the line, with `depth` metres of paving on side `side`. */
export function quayside(area:Area,line:readonly Point[],side:1|-1,depth:number,top:number,bollards=14){
  for(const [a,b] of legs(line)){
    const site=along(area,a,b),long=span(a,b)
    site.quay(side*depth/2,long/2,depth,long,top)
    for(let v=bollards/2;v<long;v+=bollards)site.put(0x30363a,side*.8,top+.42,v,.4,.5,.4,'balcony')
  }
}

/** Boat of `size` metres, bow towards v < 0. */
export function craft(boat:Site,size:number,seed:number,fishing=false){
  const s=noise(seed*1.9,seed*.7+8)
  boat.moor(fishing?'pesca':size>7&&s<.16+.04*size?'vela':size<5.6?'barca':'motor',size,seed)
}

/** Boat of the inshore fleet. */
export function trawler(area:Area,x:number,z:number,angle:number,size:number,tint:number){
  const boat=area(x,z,angle,true)
  boat.solid(0,0,1.3+.24*size,size)
  boat.moor('pesca',size,tint%97+Math.round(Math.abs(x)))
}

/** Headings that fill the corner where the seaward side of a line opens. */
function wedge(line:readonly Point[],seaward:1|-1,radius:number,pitch:number){
  const out:ReturnType<typeof walk>=[]
  legs(line).forEach(([a,b],i,all)=>{
    if(!i)return
    const before=turn(...all[i-1]),delta=Math.atan2(Math.sin(turn(a,b)-before),Math.cos(turn(a,b)-before))
    if(delta*seaward>0)return
    const n=Math.floor(Math.abs(delta)*radius/pitch)
    for(let k=1;k<=n;k++)out.push({x:a[0],z:a[1],angle:before+delta*k/(n+1),s:0})
  })
  return out
}

/** Armour stone between the crest and the water. `seaward` is the side of it
 *  in u. The stones sit on the relief, which already carries the slope. */
export function armour(area:Area,height:Ground,line:readonly Point[],seaward:1|-1,width:number,crest:number,
  {pitch=2.5,cubes=false}:{pitch?:number,cubes?:boolean}={}){
  const rows=Math.round(width/(cubes?2.3:2.7))
  for(const [a,b] of legs(line)){
    const site=along(area,a,b),long=span(a,b)
    site.solid(seaward*width/2,long/2,width,long)
  }
  for(let j=0;j<rows;j++)for(const [i,p] of [...walk(line,pitch,0,pitch*(j%2?.25:.75)),...wedge(line,seaward,(j+.5)*width/rows,pitch)].entries()){
    const r=noise(i*5.3+p.x*.1,j*7.9),s=noise(i*2.9+1,j*4.3+p.z*.1),t=noise(i*8.1+6,j*1.7)
    const out=(j+.55+.5*(r-.5))*width/rows
    const q=area(p.x,p.z,p.angle).at(seaward*out,.9*(s-.5)*pitch)
    const fall=crest-(crest+.9)*((out/width)**1.15),y=Math.max(fall,Math.min(crest,height(q.x,q.z)+.25))
    const stone=area(q.x,q.z,6.28*t)
    if(cubes){
      const tone=pick([0xbcb6a8,0xaaa598,0xc6c0b1,0x9d998d],s),size=1.95+.35*r,tilt=1.7*(s-.5)
      stone.slope(y<.5?0x6b6a5f:tone,0,0,size,size,size*Math.cos(Math.atan(tilt)),y+tilt*.5*size,y-tilt*.5*size)
    }else stone.put(y<.5?0x6f6a5c:pick([0xb3a791,0xa09580,0xc0b49c,0x8f8674],s),0,y,0,2.8+1.4*r,2+s,2.7+1.3*t,'rubble')
  }
}

/** Low building: walls with windows, eaves and a pitched roof. */
export function house(area:Area,x:number,z:number,angle:number,w:number,d:number,y:number,eaves:number,
  {wall=white,roof=clay,storeys=1,pitch=.2}:{wall?:number,roof?:number,storeys?:number,pitch?:number}={}){
  const site=area(x,z,angle),rise=Math.min(w,d)*pitch
  site.put(wall,0,y+eaves/2-.5,0,w,eaves+1,d,'house',storeys)
  site.put(0xe7e2d5,0,y+eaves+.06,0,w+.7,.22,d+.7)
  if(rise)site.put(roof,0,y+eaves+.16,0,w+1,rise,d+1,'hip')
  return site
}

/** Industrial hall with a roof of two slopes. Its ridge runs along v. */
export function hall(area:Area,x:number,z:number,angle:number,w:number,d:number,y:number,eaves:number,wall:number,roof:number,doors:number){
  const site=area(x,z,angle),across=area(x,z,angle+Math.PI/2),rise=w*.09
  site.put(wall,0,y+eaves/2-.4,0,w,eaves+.8,d)
  for(const k of [-1,1])across.slope(roof,0,k*w/4,d+.8,.18,w/2+.3,y+eaves+(k<0?.1:rise),y+eaves+(k<0?rise:.1))
  for(const k of [-1,1])for(let j=0;j<4;j++)
    site.put(wall,0,y+eaves+rise*(j+.5)/4,k*(d/2-.1),w*(1-(j+.5)/4),rise/4+.05,.2)
  for(let v=-d/2+5;v<d/2-3;v+=9)for(const k of [-1,1]){
    site.put(doors,k*(w/2+.04),y+1.8,v,.1,3.6,3.6,'balcony')
    site.put(0x33454c,k*(w/2+.04),y+eaves-.9,v+4.5,.1,.9,3,'pane')
  }
}

/** Parapet or railing that follows the ground or a level. */
export function parapet(area:Area,line:readonly Point[],thick:number,tall:number,level:number|Ground,tint=concrete,kind:Kind='wall',bury=1){
  for(const [a,b] of legs(line)){
    const long=span(a,b),parts=typeof level==='number'?1:Math.max(1,Math.round(long/7)),site=along(area,a,b)
    for(let i=0;i<parts;i++){
      const v=(i+.5)*long/parts,p=site.at(0,v),y=typeof level==='number'?level:level(p.x,p.z)
      site.put(tint,0,y+(tall-bury)/2,v,thick,tall+bury,long/parts+.1,kind)
    }
  }
}

/** Light tower on the head of a mole. */
export function lamp(area:Area,x:number,z:number,foot:number,top:number,tint:number){
  const {put}=area(x,z,.4)
  put(0xd8d5ca,0,foot+.3,0,2.4,1.4,2.4)
  put(tint,0,(foot+1+top-.8)/2,0,1.1,top-foot-1.8,1.1,'wall')
  put(white,0,foot+2.2,0,1.16,.9,1.16)
  put(0x2a2f2e,0,top-.7,0,1.7,.2,1.7)
  put(0xf3e5df,0,top-.2,0,.55,.8,.55)
  put(tint,0,top+.35,0,.8,.3,.8)
}

/** Parasols on dry sand, between `near` and `far` metres from the line. */
export function parasols(area:Area,height:Ground,line:readonly Point[],near:number,far:number,count:number,seed:number){
  const spots=walk(line,1)
  // Without the sheet of the north there is no beach to read.
  if(!spots.length)return
  for(let i=0;i<count;i++){
    const p=spots[Math.floor(noise(i*3.1+seed,2.7)*spots.length)],out=near+(far-near)*noise(i*1.7,seed+4.4)
    const q=area(p.x,p.z,p.angle).at(out,0),y=height(q.x,q.z)
    if(y<.9)continue
    const r=noise(i*7.7,seed),site=area(q.x,q.z,6*r)
    site.put(0xe9e7df,0,y+1,0,.06,2,.06,'balcony')
    site.put(pick([0xd8452f,0x2f6fb0,0xf0c33c,0xf3efe2,0x2f9a86,0xe98a3a,0x7a4fa0],r),0,y+1.85,0,2,.5,2,'hip')
    if(i%2)site.put(pick([0xe9dcc0,0x3f86b8,0xd96a52],noise(i,seed+.3)),1.3,y+.1,.5,.8,.08,1.8,'balcony')
  }
}
