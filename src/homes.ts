import * as T from 'three/webgpu'
import {attribute,cameraPosition,float,floor,fract,fwidth,max,mix,normalLocal,positionWorld,round,sin,smoothstep,step,texture,uniform,uv,vec2,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {awayFromTile,tileAt,tileCorner} from './sheets.ts'
import {randeHouses,randePlinth} from './rande-contacto.ts'
import {salgueironWall} from './cangas-salgueiron-casas.ts'
import {shoreOrder,shoreRest} from './rias-horizonte.ts'
import {shoreRetries} from './rias-carga.ts'
import {arrivals} from './arrivals.ts'
import {landTile} from './land-cover.ts'
import {nightfall,skyShare,sunShare,sunward} from './daylight.ts'
import {far,galicia,geodata,world} from './world.ts'

// Every building of the coast, one body per roof in the LiDAR flight of the
// Xunta (scripts/costa/relieve/casas.py): place, plan, turn, height and the
// colour of its roof on the photograph. Doors and windows are scenery.
export type Home={x:number,z:number,w:number,d:number,a:number,h:number,roof:[number,number,number],facade?:{colour:number,pattern:number}}
type Height=(x:number,z:number)=>number
type Built={x:number,z:number,r:number}
const cell=1024

export function readHomes(data:ArrayBuffer,key:string):Home[]{
  const view=new DataView(data),n=view.getUint32(4,true)
  if(view.getUint32(0)!==0x43415331||view.byteLength!==8+10*n)throw Error('Casas de la tesela '+key)
  const {x:x0,z:z0}=tileCorner(key)
  return Array.from({length:n},(_,i)=>{
    const o=8+10*i,c=view.getUint16(o+8,true)
    return {x:x0+view.getUint16(o,true)/10,z:z0+view.getUint16(o+2,true)/10,w:view.getUint8(o+4)/2,d:view.getUint8(o+5)/2,
      a:view.getUint8(o+6)*Math.PI/256,h:view.getUint8(o+7)/4,roof:[(c>>11)*8.2,(c>>5&63)*4.05,(c&31)*8.2]}
  })
}

const large=(p:Home)=>p.h>9.5||p.w*p.d>420
// Blocks whose real front is known from the photograph: x, z, reach and wall.
const fronts=[{x:-4508,z:4759,r:46,wall:0x8d9398}]
const plaster=far?.walls??[0xe9e4d8,0xdfd6c4,0xefece4,0xd6c5a8,0xc9c4ba,0xe3d3bb,0xb9aea0,0xd9b99c,0xcfd3d0,0xc7a98a]
const tone=new T.Color(),linear=(v:number)=>Math.min(255,Math.max(0,Math.round(255*v)))

/** The heights merge the old town of Baiona in long blocks. Narrow houses
 *  wall to wall, each with its own height, stand on the same outline. */
export function terrace(p:Home):Home[]{
  // Behind the harbour of Cangas the same happens with whole street blocks.
  // The photograph of 2023 shows houses of four to six storeys under tile
  // where the flight gives single bodies of up to 23 m: split and lower them.
  if(!galicia)return [p]
  const cangas=p.x> -5060&&p.x< -4690&&p.z> -2060&&p.z< -1480&&p.w*p.d>=600
  if(!cangas&&(p.x< -10150||p.x> -9380||p.z<13650||p.z>14480||p.h>24||p.w*p.d<190))return [p]
  const pitch=cangas?13.5:10.5,high=cangas?Math.min(p.h,p.w*p.d>1500?16.5:19.5):p.h
  // Salgueirón, tesela 4-3. Sólo las dos divisiones granates del frente
  // de ocho plantas conservan la altura original de esta manzana.
  const salgueiron=cangas&&p.x===-4856.3&&p.z===-1513.2&&p.w===60.5&&p.d===52.5&&p.a===3*Math.PI/4&&p.h===23.25
  const n=Math.max(1,Math.round(p.w/pitch)),m=p.d>19?Math.round(p.d/13):1,c=Math.cos(p.a),s=Math.sin(p.a),houses:Home[]=[]
  if(n*m<2)return [p]
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=((i+.5)/n-.5)*p.w,v=((j+.5)/m-.5)*p.d,k=Math.abs(Math.sin(p.x*3.1+p.z*7.7+i*12.9+j*4.1)*43758.5)%1
    const house:Home={...p,x:p.x+c*u-s*v,z:p.z+s*u+c*v,w:p.w/n,d:p.d/m,h:Math.max(5.5,high+(k-.6)*3.4),roof:[152+k*24,113+k*16,93+k*13]}
    if(salgueiron&&i===0&&(j===1||j===2)){
      house.h=p.h
      // Ventanas individuales. Una galería corrida taparía el revoco.
      house.facade={colour:j===1?0xa84c50:0x9c4348,pattern:j===1?2:8}
    }
    houses.push(house)
  }
  return houses
}
/** One mesh per cell. Large bodies come first, so that a distant cell draws
 *  only the opening range of its index. */
export function homesGeometry(list:Home[],height:Height,redondela=false){
  const sorted=list.flatMap(terrace).sort((p,q)=>+large(q)-+large(p))
  const pos:number[]=[],nor:number[]=[],col:number[]=[],st:number[]=[],shape:number[]=[],idx:number[]=[]
  let far=0
  for(const p of sorted){
    const c=Math.cos(p.a),s=Math.sin(p.a),w=p.w/2,d=p.d/2
    const at=(u:number,v:number)=>[p.x+c*u-s*v,p.z+s*u+c*v]
    const ring=[at(-w,-d),at(w,-d),at(w,d),at(-w,d)],ground=height(p.x,p.z)
    if(!(ground>.5))continue
    const corners=ring.map(q=>height(q[0],q[1])),low=Math.min(ground,...corners)-.6
    if(!Number.isFinite(low))continue
    const [r,g,b]=p.roof,warm=r-b,light=(r+g+b)/3
    const tiled=p.h<16&&p.d<22&&(warm>16||light<96&&p.w*p.d<300),shed=galicia&&!tiled&&p.w*p.d>520&&p.h<13
    const seed=Math.abs(Math.sin(p.x*12.9898+p.z*78.233)*43758.5453)%1
    const eaves=ground+(tiled?Math.max(2.5,p.h-Math.min(1.5,p.d*.12)):p.h)
    // Walls: bays across and storeys up, so windows are never cut.
    tone.setHex(shed?[0xd2cfc4,0xe0ddd2,0xb8b6ab,0xc9bfa8,0xa9b1ad][Math.floor(seed*5)]:plaster[Math.floor(seed*plaster.length)])
    const front=p.h>12?fronts.find(f=>Math.hypot(p.x-f.x,p.z-f.z)<f.r):undefined
    if(front)tone.setHex(front.wall)
    if(p.facade)tone.setHex(p.facade.colour)
    const wall=[linear(tone.r),linear(tone.g),linear(tone.b),shed?40:255]
    const foot=redondela?randePlinth(p,wall,ground,low,eaves,corners):undefined
    const floors=Math.max(1,Math.round((eaves-ground)/3))
    // What the openings need in metres: storeys, width of a bay and height
    // of a storey; then whether it is a block of flats and has a tiled roof.
    const block=floors>=4||p.w*p.d>420,storey=(eaves-ground)/floors
    let bay=3.3
    const push=(q:number[],n:number[],colour:number[],u:number,v:number)=>{
      shape.push(floors,Math.min(255,Math.round(bay*40)),Math.min(255,Math.round(storey*40)),(block?170:0)+(tiled?85:0))
      pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);col.push(...colour);st.push(u,v)
      return pos.length/3-1
    }
    // Which house and which side a wall belongs to travels in whole bays:
    // 128 for each house, 64 for its short sides.
    const id=128*(p.facade?.pattern??Math.floor(seed*64))
    for(let i=0;i<4;i++){
      const lead=id+(i%2&&p.w>p.d*1.2&&!(block&&p.d>13)?64:0)
      const q=ring[i],e=ring[(i+1)%4],length=i%2?p.d:p.w,n=[(e[1]-q[1])/length,0,(q[0]-e[0])/length]
      const bays=Math.max(1,Math.round(length/3.3)),v0=(low-ground)/(eaves-ground)*floors
      bay=length/bays
      if(p.facade&&salgueironWall(p.facade.pattern,i,{origin:q,normal:n,length,low,ground,storey,lead,paint:wall,push,idx}))continue
      const k=push([q[0],low,q[1]],n,foot?.[i]??wall,lead,v0)
      push([e[0],low,e[1]],n,foot?.[(i+1)%4]??wall,lead+bays,v0)
      push([e[0],eaves,e[1]],n,wall,lead+bays,floors);push([q[0],eaves,q[1]],n,wall,lead,floors)
      idx.push(k,k+2,k+1,k,k+3,k+2)
    }
    const shade=light<20?90:light,k=shade>150?150/shade:1
    tone.setRGB(r*k/255,g*k/255,b*k/255,T.SRGBColorSpace)
    if(tiled){
      // Galician tile: lift the red that haze and shade took from the photo.
      if(galicia){tone.r=tone.r*.62+.115;tone.g=tone.g*.52+.028;tone.b=tone.b*.45+.012}
      else{tone.r=tone.r*.60+.085;tone.g=tone.g*.55+.042;tone.b=tone.b*.52+.024}
    }
    const top=[linear(tone.r),linear(tone.g),linear(tone.b),tiled?120:80]
    if(tiled){
      const o=.45,W=w+o,D=d+o,rise=Math.min(3.4,D*.42),y=eaves-.12,ridge=Math.max(0,W-D*(seed>.35?1:.02))
      const e=[at(-W,-D),at(W,-D),at(W,D),at(-W,D)],m=at(-ridge,0),n=at(ridge,0)
      const slope=Math.hypot(D,rise),face=(corners:number[][],nx:number,nz:number,ny:number,lengths:number[][])=>{
        const f=corners.map((q,i)=>push(q,[c*nx-s*nz,ny,s*nx+c*nz],top,lengths[i][0],lengths[i][1]))
        for(let i=2;i<f.length;i++)idx.push(f[0],f[i],f[i-1])
      }
      const up=(q:number[],h:number)=>[q[0],h,q[1]],ny=D/slope,side=rise/slope
      face([up(e[0],y),up(e[1],y),up(n,y+rise),up(m,y+rise)],0,-side,ny,[[0,0],[2*W,0],[W+ridge,slope],[W-ridge,slope]])
      face([up(e[2],y),up(e[3],y),up(m,y+rise),up(n,y+rise)],0,side,ny,[[0,0],[2*W,0],[W+ridge,slope],[W-ridge,slope]])
      const run=Math.max(.1,W-ridge),long=Math.hypot(run,rise)
      face([up(e[1],y),up(e[2],y),up(n,y+rise)],rise/long,0,run/long,[[0,0],[2*D,0],[D,long]])
      face([up(e[3],y),up(e[0],y),up(m,y+rise)],-rise/long,0,run/long,[[0,0],[2*D,0],[D,long]])
    }else{
      const f=ring.map(q=>push([q[0],eaves,q[1]],[0,1,0],top,q[0]%64,q[1]%64))
      idx.push(f[0],f[2],f[1],f[0],f[3],f[2])
      if(p.h>11&&p.w>11&&p.d>9){
        // Lift housing on the flat roofs of the blocks.
        const o=(seed-.5)*p.w*.4,b=[at(o-2.6,-2),at(o+2.6,-2),at(o+2.6,2),at(o-2.6,2)],plain=[...wall.slice(0,3),20]
        for(let i=0;i<4;i++){
          const q=b[i],e=b[(i+1)%4],l=i%2?4:5.2,n=[(e[1]-q[1])/l,0,(q[0]-e[0])/l]
          // El cuerpo retranqueado de Salgueirón tiene ventanas sobre la
          // terraza. Conservar el volumen y abrir sus dos caras al puerto.
          if(p.facade&&(i===0||i===3)){
            const end=id+(i===0?2:1)
            const k=push([q[0],eaves,q[1]],n,wall,id,floors)
            push([e[0],eaves,e[1]],n,wall,end,floors)
            push([e[0],eaves+2.7,e[1]],n,wall,end,floors+1)
            push([q[0],eaves+2.7,q[1]],n,wall,id,floors+1)
            idx.push(k,k+2,k+1,k,k+3,k+2)
            continue
          }
          const k=push([q[0],eaves,q[1]],n,plain,0,0)
          push([e[0],eaves,e[1]],n,plain,0,0);push([e[0],eaves+2.7,e[1]],n,plain,0,0);push([q[0],eaves+2.7,q[1]],n,plain,0,0)
          idx.push(k,k+2,k+1,k,k+3,k+2)
        }
        const f=b.map(q=>push([q[0],eaves+2.7,q[1]],[0,1,0],plain,0,0))
        idx.push(f[0],f[2],f[1],f[0],f[3],f[2])
      }
    }
    if(large(p))far=idx.length
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('tint',new T.BufferAttribute(new Uint8Array(col),4,true))
  g.setAttribute('front',new T.BufferAttribute(new Uint8Array(shape),4,true))
  g.setIndex(idx)
  return {geometry:pos.length?g:undefined,far}
}

/** `measured` is for walls with the `front` attribute of `homesGeometry`.
 *  The rest (Dalt Vila, Sant Antoni) have round bays and real balconies. */
export function homesMaterial(sky:T.Color,measured=false){
  const material=new T.MeshStandardNodeMaterial({roughness:.93})
  const tint=attribute('tint','vec4'),at=uv(),kind=tint.a
  const wall=step(.9,kind),tiled=step(.4,kind).mul(wall.oneMinus()),shed=step(.12,kind).mul(step(kind,.2))
  const u=fract(at.x),v=fract(at.y),soft=fwidth(at).add(.012)
  type Value=ReturnType<typeof float>
  const rise=(edge:number|Value,x:Value,s:Value)=>{const e=typeof edge==='number'?float(edge):edge;return smoothstep(e.sub(s),e.add(s),x)}
  const bar=(a:number|Value,b:number|Value,x:Value,s:Value)=>rise(a,x,s).mul(rise(b,x,s).oneMinus())
  const near=smoothstep(.22,.7,soft.x.max(soft.y)).oneMinus()
  const storey=floor(at.y),bay=floor(at.x)
  const hash=(a:Value,b:number)=>fract(sin(a.mul(12.98).add(b)).mul(4375.5))
  const seed=fract(sin(bay.mul(12.98).add(storey.mul(78.23))).mul(4375.5))
  const house=floor(at.x.div(128)),flank=step(64,fract(at.x.div(128)).mul(128)),front=flank.oneMinus()
  const style=hash(house,3.7),taste=hash(house,41.3),column=hash(bay,7.9),whim=hash(house,23.9)
  const shape=measured?round(attribute('front','vec4').mul(255)):undefined
  const block=shape?step(160,shape.w):float(0),bw=shape?shape.y.div(40):float(3.3),sh=shape?shape.z.div(40):float(3)
  const ground=step(storey,.5),upper=ground.oneMinus(),above=step(-.02,at.y)

  // Five fronts: plain windows, French windows with a railing, wide panes,
  // the white glazed gallery of the old Galician waterfronts and, in blocks
  // of flats, a terrace in every bay, sunk into the building.
  const deep=measured?block.mul(step(galicia?.55:.28,whim)).mul(front).mul(upper):float(0)
  const plain=deep.oneMinus().mul(front)
  const balcony=step(.42,style).mul(step(style,.70)).mul(upper).mul(plain)
  const wide=step(.70,style).mul(step(style,.87)).mul(plain)
  const gallery=galicia?step(.87,style).mul(upper).mul(plain):float(0)
  const door=ground.mul(step(.70,hash(bay,19.1))).mul(front)
  // Blind bays: few in a front, most of them in a party wall or gable.
  const open=max(step(mix(.10,.62,flank),column),deep)
  const shop=ground.mul(step(.55,hash(bay,67.1))).mul(block).mul(front).mul(above).mul(open)
  // The opening in metres, from the middle of the bay and the floor up.
  const x=u.sub(.5).mul(bw),y=v.mul(sh),sx=soft.x.mul(bw),sy=soft.y.mul(sh)
  const half=mix(mix(mix(.42,.56,taste),1.10,max(max(wide,shop),door.mul(taste))),bw.mul(.5).sub(.10),deep)
  const sill=mix(mix(.95,.10,max(max(balcony,shop),door)),.12,deep),top=mix(sh.mul(mix(.74,.80,taste)),sh.sub(.24),deep)
  const depth=mix(.24,1.45,deep)
  const inside=(px:Value,py:Value,grow:number)=>rise(half.add(grow),px.abs(),sx).oneMinus()
    .mul(rise(sill.sub(grow),py,sy)).mul(rise(top.add(grow),py,sy).oneMinus())
  const mouth=inside(x,y,0).mul(open)
  // Where the sight line meets the back of the opening: what gives a wall
  // drawn flat its depth when the boat goes by. No triangle is spent.
  const n=normalLocal,eye=positionWorld.sub(cameraPosition).normalize(),along=(d:typeof eye)=>d.z.mul(n.x).sub(d.x.mul(n.z))
  const into=eye.dot(n).negate().max(.10),bx=x.add(along(eye).div(into).mul(depth)),by=y.add(eye.y.div(into).mul(depth))
  const back=inside(bx,by,0),jamb=mouth.mul(back.oneMinus())
  // And back towards the sun, for the shadow of the lintel and the jamb.
  const face=sunward.dot(n as unknown as Parameters<typeof sunward.dot>[0]),out=face.max(.08),key=smoothstep(0,.12,face).mul(sunShare)
  const sunX=along(sunward as unknown as typeof eye).div(out),drop=sunward.y.div(out)
  const lit=inside(bx.add(sunX.mul(depth)),by.add(drop.mul(depth)),0)

  const p=positionWorld,stain=texture(landTile('roca'),vec2(p.x.add(p.z),p.y.mul(.7)).div(19)).b
  // Rain runs down the walls, and no paint is even.
  const run=texture(landTile('roca'),vec2(p.x.add(p.z).div(5.3),p.y.div(47))).b
  // Warm lime against the blue of the open shade.
  const lime=tint.rgb.mul(vec3(1.05,.985,.87)).mul(stain.mul(.30).add(.72)).mul(run.mul(.26).add(.90))
  // One house in eight is bare granite, and most stand on a course of it.
  // In Ibiza the plinth and the bare wall are pale limestone.
  const granite=(far?.id==='eivissa'?vec3(.56,.50,.41):vec3(.30,.265,.215)).mul(stain.mul(.9).add(.45))
  const bare=step(.88,taste).mul(step(style,.42)).mul(block.oneMinus())
  const plinth=smoothstep(.16,.24,at.y).oneMinus().mul(above).mul(step(.3,taste)).max(bare).max(above.oneMinus().mul(block.oneMinus()))
  const plaster=mix(lime,granite,plinth).mul(smoothstep(-.4,.6,at.y).mul(.2).add(.80))

  // The back of the opening. A window: frame, two leaves, and a roller
  // blind let down as each neighbour likes it. A terrace: a wall with a
  // sliding door, in the shade of the floor above.
  const panes=mix(half,float(1.05),deep),leaf=bx.abs(),lintel=mix(top,sh.mul(.74),deep)
  const framed=rise(panes.sub(.055),leaf,sx).oneMinus().mul(rise(.028,leaf,sx)).mul(rise(sill.add(.06),by,sy)).mul(rise(lintel.sub(.06),by,sy).oneMinus())
  const hole=rise(panes,leaf,sx).oneMinus().mul(rise(lintel,by,sy).oneMinus())
  const blind=step(.30,seed).mul(hash(storey.add(bay.mul(3.1)),61.7).pow(1.6)).mul(mix(.9,.55,deep)),shut=rise(lintel.sub(lintel.sub(sill).mul(blind)),by,sy).mul(hole)
  const slats=mix(1,sin(by.mul(70)).mul(.10).add(.93),smoothstep(.03,.012,sy))
  const wood=mix(vec3(.25,.145,.075),mix(vec3(.085,.15,.11),vec3(.11,.21,.33),step(far?.id==='creus'?.45:.88,hash(house,77.7))),step(.45,hash(house,77.7)))
  const blinds=mix(vec3(.62,.60,.54),mix(wood,vec3(.42,.38,.31),.25),step(.62,hash(house,57.1))).mul(slats)
  const sash=mix(vec3(.66,.65,.61),wood,step(.66,taste).mul(block.oneMinus()))
  const room=vec3(uniform(sky)).mul(seed.mul(13).fract().mul(.07).add(.035)).add(vec3(.018,.020,.021)).add(vec3(.16,.15,.13).mul(step(.80,hash(bay.add(storey.mul(5.3)),31.3))))
  const casement=mix(mix(sash,room,framed),blinds,shut)
  const inner=mix(plaster.mul(.86),casement,hole)
  const shade=mix(float(1),lit.mul(.52).add(.48),key)
  const lid=rise(top,by,sy),reveal=plaster.mul(mix(mix(.74,.46,lid),float(.62),key.mul(lid.oneMinus()).mul(.4)))
  const sunk=mix(inner.mul(shade).mul(mix(.90,mix(.60,.92,lit.mul(key)),deep)),reveal,jamb)

  // On the face of the wall: surround, sill, shutters thrown open and the
  // shade of whatever stands out above.
  const trim=mix(vec3(.70,.68,.62),mix(plaster,vec3(.40,.365,.31),galicia?1:0),step(.5,taste))
  const around=inside(x,y,.11).mul(open).mul(deep.oneMinus())
  const shuttered=step(galicia?.84:.50,hash(house,13.3)).mul(block.oneMinus()).mul(wide.oneMinus()).mul(door.oneMinus()).mul(open).mul(front)
  const louvre=bar(half.add(.03),half.add(.50),x.abs(),sx).mul(bar(sill,top,y,sy)).mul(shuttered)
  const ledge=bar(sill.sub(.10),sill,y,sy).mul(rise(half.add(.12),x.abs(),sx).oneMinus()).mul(open).mul(deep.oneMinus()).mul(door.oneMinus())
  const beneath=bar(sill.sub(.10).sub(drop.mul(.10).clamp(.06,.5)),sill.sub(.10),y,sy).mul(rise(half.add(.12),x.abs(),sx).oneMinus()).mul(open).mul(deep.oneMinus()).mul(key)
  // A slab stands a metre out under each French window.
  const shelf=balcony.mul(open).mul(rise(half.add(.42),x.abs(),sx).oneMinus())
  const slab=shelf.mul(bar(0,.12,y,sy)),next=step(.42,style).mul(step(style,.70)).mul(plain).mul(open).mul(rise(half.add(.42),x.add(sunX.mul(.3)).abs(),sx.add(.05)).oneMinus())
  const hang=next.mul(rise(sh.sub(drop.mul(.5).clamp(.25,1.25)),y,sy.add(.04))).mul(measured?step(at.y,shape!.x.sub(1)):1)
  // Eaves and copings draw the top line of every house.
  const down=shape?shape.x.sub(at.y).mul(sh):float(9),pitched=shape?step(40,shape.w.sub(block.mul(170))):float(0)
  const eaves=shape?rise(mix(drop.mul(.22).clamp(.10,.5).add(.24),drop.mul(.45).clamp(.25,1.3),pitched),down,sy.add(.03)).oneMinus().mul(mix(rise(.24,down,sy),1,pitched)):float(0)
  const coping=rise(.24,down,sy).oneMinus().mul(pitched.oneMinus())
  const dark=max(max(hang,beneath).mul(mix(.10,.42,key)),eaves.mul(mix(.26,.48,key)))

  const grid=bar(.10,.90,fract(u.mul(4)),soft.x.mul(4)).mul(bar(.16,.88,fract(v.mul(2)),soft.y.mul(2))).mul(gallery)
  const skin=mix(mix(mix(mix(plaster,trim,max(around.mul(.75),max(ledge,slab))),wood.mul(slats),louvre),plaster.mul(1.10),coping).mul(dark.oneMinus()),vec3(.66,.66,.62),gallery)
  const holed=mix(mix(skin,sunk,mouth.mul(gallery.oneMinus())),room,grid)
  // Railings: bars, a white parapet or a sheet of glass, one for each house.
  const railing=hash(house,91.7),sheer=max(deep,shelf).mul(bar(.10,1.06,y,sy)),hand=bar(.99,1.06,y,sy)
  const bars=mix(.34,bar(.34,.66,fract(x.mul(8)),sx.mul(8)),smoothstep(.05,.02,sx)).max(hand)
  const masonry=step(.58,railing).mul(deep),glazed=step(.34,railing).mul(step(railing,.58)).mul(deep)
  const rail=sheer.mul(mix(mix(bars.mul(.8),.34,glazed.mul(hand.oneMinus())),1,masonry))
  const railed=mix(holed,mix(mix(vec3(.10,.10,.095),vec3(.30,.37,.38),glazed),plaster.mul(1.04),masonry),rail)
  // An awning half out over one terrace in five, and over shops.
  const cloth=max(deep.mul(step(.80,hash(bay.mul(1.7).add(storey.mul(9.1)),83.1))),shop)
  const canvas=mix(mix(vec3(.50,.43,.30),vec3(.60,.57,.50),step(.3,whim)),mix(vec3(.10,.22,.14),vec3(.42,.16,.08),step(.5,taste)),step(.62,hash(house,49.3)))
  const stripe=mix(1,bar(.0,.5,fract(x.mul(2.4)),sx.mul(2.4)).mul(.45).add(.78),step(.5,hash(house,35.9)))
  const awning=cloth.mul(bar(top.sub(.95),top,y,sy)).mul(rise(half.add(.1),x.abs(),sx).oneMinus())
  const detailed=mix(railed,canvas.mul(stripe).mul(rise(top.sub(.95),y,sy.add(.4)).mul(.25).add(.80)),awning)
  const buried=step(-1.02,storey).oneMinus().max(above)
  // All of it melts into one even tone before it gets thinner than a pixel.
  const facade=mix(plaster.mul(mix(mix(.84,.72,max(gallery,wide)),.60,deep)),mix(plaster,detailed,buried),near)
  const pane=mix(mouth.mul(back).mul(hole).mul(framed).mul(shut.oneMinus()),grid,gallery).mul(rail.oneMinus()).mul(awning.oneMinus())
  // Rows of clay tile, 0.24 m wide, and weathering in patches.
  const course=sin(at.x.mul(26)).mul(.5).add(.5),fine=smoothstep(.02,.12,fwidth(at.x)).oneMinus()
  const moss=texture(landTile('monte'),p.xz.div(27)).b
  const clay=tint.rgb.mul(mix(1,course.mul(.5).add(.75),fine)).mul(moss.mul(.7).add(.62))
  const flat=tint.rgb.mul(moss.mul(.4).add(.8))
  // Sheds: ribbed sheet on a concrete base, a strip of skylight under the
  // eaves, roller doors in pairs of bays, and rust running from the gutter.
  const sheet=tint.rgb.mul(vec3(1.03,.985,.90)).mul(mix(1,sin(at.x.mul(60)).mul(.12).add(.94),near)).mul(stain.mul(.42).add(.74))
  const streak=run
  const rusty=mix(sheet,sheet.mul(vec3(.74,.55,.40)),smoothstep(.52,.80,streak).mul(.6))
  const pair=at.x.div(2),gate=hash(floor(pair),5.3),reach=soft.x.mul(.5)
  const roller=bar(.14,.86,fract(pair),reach).mul(smoothstep(float(1.35).sub(soft.y),float(1.35).add(soft.y),at.y).oneMinus()).mul(step(.45,gate))
  const ribbed=sin(at.y.mul(75)).mul(.10).mul(near).add(.92)
  const paint=mix(mix(vec3(.30,.31,.29),vec3(.13,.21,.20),step(.65,gate)),vec3(.33,.13,.075),step(.86,gate)).mul(ribbed)
  const strip=bar(.35,.72,v,soft.y).mul(bar(.04,.96,u,soft.x)).mul(step(2,at.y)).mul(step(at.y,3)).mul(step(.4,taste))
  const base=smoothstep(.16,.24,at.y).oneMinus()
  const ribs=mix(mix(mix(rusty,vec3(.31,.29,.255).mul(stain.mul(.7).add(.6)),base),vec3(.10,.115,.115),strip),paint,roller)
  material.colorNode=mix(mix(mix(flat,clay,tiled),facade,wall),ribs,shed)
  // Warm light bounced off streets and gardens. The open sky alone turns
  // every wall in the shade blue.
  const bounced=mix(facade,ribs,shed).mul(vec3(.20,.145,.075)).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(wall.max(shed)).mul(skyShare)
  material.roughnessNode=mix(float(.93),float(.22),pane.mul(buried).mul(wall).mul(near))
  // After dark one open window in three has its lamp on. Where the openings
  // blend, the wall keeps their average glow, so a town never goes out.
  const lamp=seed.mul(7).fract(),bulb=mix(vec3(1,.53,.2),vec3(1,.8,.52),seed.mul(41).fract()).mul(seed.mul(17).fract().mul(.7).add(.3))
  const rooms=pane.mul(step(.64,lamp))
  material.emissiveNode=mix(vec3(.015,.0105,.006),bulb.mul(rooms),near).mul(above).mul(wall).mul(nightfall).add(bounced)
  return material
}

const pendingHomes=new WeakMap<T.Scene,(canBuild:()=>boolean)=>boolean>()
export function idleHomes(scene:T.Scene,canBuild:()=>boolean){
  if(pendingHomes.get(scene)?.(canBuild))arrivals.count++
}
const requested=(key:string,x:number,z:number,magnified:boolean)=>
  awayFromTile(x,z,key)<(magnified?9000:6500)-900

/** `taken` leaves out the places with their own list of houses. */
export function homes(scene:T.Scene,height:Height,sky:T.Color,tiles:readonly string[],built:readonly Built[],taken?:(x:number,z:number)=>boolean){
  const cells:{x:number,z:number,list:Home[],mesh?:T.Mesh,far:number,all:number,seen:number}[]=[],asked=new Set<string>()
  const order=galicia?shoreOrder(height,large,cell):undefined
  const rest=galicia?shoreRest(build,requested):undefined
  const retries=galicia?shoreRetries(asked,requested,load):undefined
  if(rest)pendingHomes.set(scene,canBuild=>{
    retries?.tick(canBuild)
    return rest.idle(canBuild)
  })
  let material:T.Material|undefined
  async function load(key:string,attempt=0){
    asked.add(key)
    rest?.request(key)
    let response:Response|undefined,decoded=false
    try{
      response=await fetch(stamped(geodata+'casas-'+key+'.bin'),attempt?{cache:'reload'}:undefined)
      if(!response.ok)throw Error(String(response.status))
      const rows=readHomes(await response.arrayBuffer(),key)
      decoded=true
      const groups=new Map<number,Home[]>(),{x:west,z:north}=tileCorner(key)
      for(const p of rows){
        if(taken?.(p.x,p.z))continue
        const id=Math.floor((p.x-west)/cell)+64*Math.floor((p.z-north)/cell),g=groups.get(id)
        g?g.push(p):groups.set(id,[p])
      }
      for(const [id,list] of groups)cells.push({x:west+cell*(id%64+.5),z:north+cell*(Math.floor(id/64)+.5),list,far:0,all:0,seen:0})
    }catch{
      if(decoded||!retries?.failed(key,attempt,response))console.warn('Sin edificios en la tesela '+key)
    }finally{rest?.ready(key)}
  }
  let total=0
  const clear=(c:typeof cells[number])=>{
    // A wide disc reaches cells that its centre does not touch.
    const by=built.slice(c.seen).filter(q=>Math.max(Math.abs(q.x-c.x),Math.abs(q.z-c.z))<Math.max(cell*.6,cell*.5+q.r+40))
    return by.length?c.list.filter(p=>!by.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<q.r+.32*(p.w+p.d))):c.list
  }
  function build(x:number,z:number,magnified:boolean){
    const reach=magnified?9000:6500,detail=magnified?6000:3000
    let created:T.Mesh|undefined
    let busy=false
    // Samil, Toralla and the islands are modelled on approach: give way.
    if(built.length!==total){
      total=built.length
      for(const c of cells)if(c.mesh&&clear(c).length<c.list.length){
        scene.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=undefined
      }
    }
    cells.sort((p,q)=>+!!p.mesh-+!!q.mesh||Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))
    const next=order?.(cells,x,z,detail+cell*.7,reach)
    if(next){
      const chosen=cells[next]
      cells[next]=cells[0]
      cells[0]=chosen
    }
    for(const c of cells){
      const away=Math.hypot(c.x-x,c.z-z)
      if(!c.mesh&&away<reach&&!busy){
        // Quays, markets and streets modelled one by one keep their place.
        c.list=clear(c)
        c.seen=built.length
        const redondela=galicia&&tileAt(c.x,c.z)==='6-2'
        const {geometry,far}=homesGeometry(c.list,height,redondela)
        if(redondela)randeHouses(scene,c)
        busy=true
        if(!geometry){cells.splice(cells.indexOf(c),1);break}
        c.mesh=new T.Mesh(geometry,material??=homesMaterial(sky,true))
        created=c.mesh
        c.mesh.name='Casas · Xunta'
        c.far=far;c.all=geometry.index!.count
        c.mesh.matrixAutoUpdate=false
        scene.add(c.mesh)
      }
      if(!c.mesh)continue
      if(away>reach+3000){
        scene.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=undefined
        continue
      }
      const count=away<detail+cell*.7?c.all:c.far
      c.mesh.visible=away<reach&&count>0
      if(c.mesh.visible)c.mesh.geometry.setDrawRange(0,count)
    }
    return !busy?'empty':created?.visible?'shown':'hidden'
  }
  return (x:number,z:number,magnified:boolean)=>{
    retries?.view(x,z,magnified)
    for(const key of tiles)if(!asked.has(key)&&requested(key,x,z,magnified))void load(key)
    const result=build(x,z,magnified)
    rest?.frame(x,z,magnified,result)
  }
}
