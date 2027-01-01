import * as T from 'three/webgpu'
import {attribute,float,floor,fract,fwidth,max,mix,positionWorld,sin,smoothstep,step,texture,uniform,uv,vec2,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {awayFromTile,tileCorner} from './sheets.ts'
import {landTile} from './land-cover.ts'
import {nightfall,skyShare} from './daylight.ts'
import {far,galicia,geodata,world} from './world.ts'

// Every building of the coast, one body per roof in the LiDAR flight of the
// Xunta (scripts/costa/relieve/casas.py): place, plan, turn, height and the
// colour of its roof on the photograph. Doors and windows are scenery.
export type Home={x:number,z:number,w:number,d:number,a:number,h:number,roof:[number,number,number]}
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
  const n=Math.max(1,Math.round(p.w/pitch)),m=p.d>19?Math.round(p.d/13):1,c=Math.cos(p.a),s=Math.sin(p.a),houses:Home[]=[]
  if(n*m<2)return [p]
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=((i+.5)/n-.5)*p.w,v=((j+.5)/m-.5)*p.d,k=Math.abs(Math.sin(p.x*3.1+p.z*7.7+i*12.9+j*4.1)*43758.5)%1
    houses.push({...p,x:p.x+c*u-s*v,z:p.z+s*u+c*v,w:p.w/n,d:p.d/m,h:Math.max(5.5,high+(k-.6)*3.4),roof:[152+k*24,113+k*16,93+k*13]})
  }
  return houses
}
/** One mesh per cell. Large bodies come first, so that a distant cell draws
 *  only the opening range of its index. */
export function homesGeometry(list:Home[],height:Height){
  const sorted=list.flatMap(terrace).sort((p,q)=>+large(q)-+large(p))
  const pos:number[]=[],nor:number[]=[],col:number[]=[],st:number[]=[],idx:number[]=[]
  let far=0
  for(const p of sorted){
    const c=Math.cos(p.a),s=Math.sin(p.a),w=p.w/2,d=p.d/2
    const at=(u:number,v:number)=>[p.x+c*u-s*v,p.z+s*u+c*v]
    const ring=[at(-w,-d),at(w,-d),at(w,d),at(-w,d)],ground=height(p.x,p.z)
    if(!(ground>.5))continue
    const low=Math.min(ground,...ring.map(q=>height(q[0],q[1])))-.6
    if(!Number.isFinite(low))continue
    const [r,g,b]=p.roof,warm=r-b,light=(r+g+b)/3
    const tiled=p.h<16&&p.d<22&&(warm>16||light<96&&p.w*p.d<300),shed=galicia&&!tiled&&p.w*p.d>520&&p.h<13
    const seed=Math.abs(Math.sin(p.x*12.9898+p.z*78.233)*43758.5453)%1
    const eaves=ground+(tiled?Math.max(2.5,p.h-Math.min(1.5,p.d*.12)):p.h)
    // Walls: bays across and storeys up, so windows are never cut.
    tone.setHex(shed?[0xd2cfc4,0xe0ddd2,0xb8b6ab,0xc9bfa8,0xa9b1ad][Math.floor(seed*5)]:plaster[Math.floor(seed*plaster.length)])
    const front=p.h>12?fronts.find(f=>Math.hypot(p.x-f.x,p.z-f.z)<f.r):undefined
    if(front)tone.setHex(front.wall)
    const wall=[linear(tone.r),linear(tone.g),linear(tone.b),shed?40:255]
    const floors=Math.max(1,Math.round((eaves-ground)/3))
    const push=(q:number[],n:number[],colour:number[],u:number,v:number)=>{
      pos.push(q[0],q[1],q[2]);nor.push(n[0],n[1],n[2]);col.push(...colour);st.push(u,v)
      return pos.length/3-1
    }
    // Which house and which side a wall belongs to travels in whole bays:
    // 128 for each house, 64 for its short sides.
    const id=128*Math.floor(seed*64)
    for(let i=0;i<4;i++){
      const lead=id+(i%2&&p.w>p.d*1.2?64:0)
      const q=ring[i],e=ring[(i+1)%4],length=i%2?p.d:p.w,n=[(e[1]-q[1])/length,0,(q[0]-e[0])/length]
      const bays=Math.max(1,Math.round(length/3.3)),v0=(low-ground)/(eaves-ground)*floors
      const k=push([q[0],low,q[1]],n,wall,lead,v0)
      push([e[0],low,e[1]],n,wall,lead+bays,v0);push([e[0],eaves,e[1]],n,wall,lead+bays,floors);push([q[0],eaves,q[1]],n,wall,lead,floors)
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
  g.setIndex(idx)
  return {geometry:pos.length?g:undefined,far}
}

export function homesMaterial(sky:T.Color){
  const material=new T.MeshStandardNodeMaterial({roughness:.93})
  const tint=attribute('tint','vec4'),at=uv(),kind=tint.a
  const wall=step(.9,kind),tiled=step(.4,kind).mul(wall.oneMinus()),shed=step(.12,kind).mul(step(kind,.2))
  const u=fract(at.x),v=fract(at.y),soft=fwidth(at).add(.012)
  type Value=ReturnType<typeof float>
  const rise=(edge:number,x:Value,s:Value)=>smoothstep(float(edge).sub(s),float(edge).add(s),x)
  const bar=(a:number,b:number,x:Value,s:Value)=>rise(a,x,s).mul(rise(b,x,s).oneMinus())
  const near=smoothstep(.22,.7,soft.x.max(soft.y)).oneMinus()
  // Openings, their pale surround and the slab line. All blend into one
  // even tone before they get thinner than a pixel.
  const above=step(0,at.y),storey=floor(at.y),bay=floor(at.x)
  const hash=(a:Value,b:number)=>fract(sin(a.mul(12.98).add(b)).mul(4375.5))
  const seed=fract(sin(bay.mul(12.98).add(storey.mul(78.23))).mul(4375.5))
  const house=floor(at.x.div(128)),flank=step(64,fract(at.x.div(128)).mul(128))
  const style=hash(house,3.7),taste=hash(house,41.3),column=hash(bay,7.9)
  // Blind bays: few in a front, most of them in a party wall or gable.
  const open=step(mix(.10,.62,flank),column)
  const ground=step(storey,.5),upper=ground.oneMinus()
  // Four fronts: plain windows, French windows on a balcony, wide panes of
  // a flat, and the white glazed gallery of the old Galician waterfronts.
  const balcony=step(.42,style).mul(step(style,.70)).mul(upper).mul(flank.oneMinus())
  const wide=step(.70,style).mul(step(style,.87)).mul(flank.oneMinus())
  const gallery=galicia?step(.87,style).mul(upper).mul(flank.oneMinus()):float(0)
  const door=ground.mul(step(.70,hash(bay,19.1))).mul(flank.oneMinus())
  const half=mix(mix(.12,.17,taste),.33,max(wide,door.mul(taste))),middle=u.sub(.5).abs()
  const sill=mix(mix(.30,.36,taste),.03,max(balcony,door)),lintel=mix(.74,.80,taste)
  const across=smoothstep(float(half).sub(soft.x),float(half).add(soft.x),middle).oneMinus()
  const upright=smoothstep(sill.sub(soft.y),sill.add(soft.y),v).mul(smoothstep(lintel.sub(soft.y),lintel.add(soft.y),v).oneMinus())
  const grid=bar(.10,.90,fract(u.mul(4)),soft.x.mul(4)).mul(bar(.16,.88,fract(v.mul(2)),soft.y.mul(2)))
  const pane=mix(across.mul(upright).mul(open),grid,gallery)
  const jamb=float(half).add(.055),reveal=smoothstep(jamb.sub(soft.x),jamb.add(soft.x),middle).oneMinus()
    .mul(smoothstep(sill.sub(.05).sub(soft.y),sill.sub(.05).add(soft.y),v)).mul(smoothstep(lintel.add(.05).sub(soft.y),lintel.add(.05).add(soft.y),v).oneMinus()).mul(open)
  const rail=balcony.mul(bar(.03,.34,v,soft.y)).mul(smoothstep(.36,.44,middle).oneMinus()).mul(open)
  const glass=mix(vec3(uniform(sky)).mul(.055).add(vec3(.020,.022,.024)),tint.rgb.mul(vec3(.62,.60,.55)),step(.72,seed))
  const slab=bar(.0,.06,v,soft.y).mul(mix(.25,.7,step(.42,style)))
  const p=positionWorld,stain=texture(landTile('roca'),vec2(p.x.add(p.z),p.y.mul(.7)).div(19)).b
  // Warm lime against the blue of the open shade.
  const lime=tint.rgb.mul(vec3(1.05,.985,.87)).mul(stain.mul(.34).add(.80))
  // One house in eight is bare granite, and most stand on a course of it.
  // In Ibiza the plinth and the bare wall are pale limestone.
  const granite=(far?.id==='eivissa'?vec3(.56,.50,.41):vec3(.30,.265,.215)).mul(stain.mul(.9).add(.45))
  const plinth=smoothstep(.16,.24,at.y).oneMinus().mul(step(.3,taste)).max(step(.88,taste).mul(step(style,.42)))
  const plaster=mix(lime,granite,plinth).mul(smoothstep(-.4,.6,at.y).mul(.2).add(.80))
  // White, bare stone or painted wood round the openings.
  const trim=mix(vec3(.72,.70,.64),mix(vec3(.12,.20,.15),vec3(.30,.19,.12),step(.5,hash(house,77.7))),step(.72,taste))
  const front=mix(mix(mix(mix(plaster,trim,reveal.mul(.8)),vec3(.66,.66,.62),gallery),glass,pane),vec3(.17,.17,.165),rail.mul(.55))
  const detailed=mix(front,plaster.mul(.70),slab)
  const facade=mix(plaster.mul(mix(.86,.72,max(gallery,wide))),mix(plaster,detailed,above),near)
  // Rows of clay tile, 0.24 m wide, and weathering in patches.
  const course=sin(at.x.mul(26)).mul(.5).add(.5),fine=smoothstep(.02,.12,fwidth(at.x)).oneMinus()
  const moss=texture(landTile('monte'),p.xz.div(27)).b
  const clay=tint.rgb.mul(mix(1,course.mul(.5).add(.75),fine)).mul(moss.mul(.7).add(.62))
  const flat=tint.rgb.mul(moss.mul(.4).add(.8))
  // Sheds: ribbed sheet on a concrete base, a strip of skylight under the
  // eaves, roller doors in pairs of bays, and rust running from the gutter.
  const sheet=tint.rgb.mul(vec3(1.03,.985,.90)).mul(mix(1,sin(at.x.mul(60)).mul(.12).add(.94),near)).mul(stain.mul(.42).add(.74))
  const streak=texture(landTile('roca'),vec2(p.x.add(p.z).div(7),p.y.div(90))).b
  const rusty=mix(sheet,sheet.mul(vec3(.74,.55,.40)),smoothstep(.52,.80,streak).mul(.6))
  const pair=at.x.div(2),gate=hash(floor(pair),5.3),reach=soft.x.mul(.5)
  const roller=bar(.14,.86,fract(pair),reach).mul(smoothstep(float(1.35).sub(soft.y),float(1.35).add(soft.y),at.y).oneMinus()).mul(step(.45,gate))
  const slats=sin(at.y.mul(75)).mul(.10).mul(near).add(.92)
  const paint=mix(mix(vec3(.30,.31,.29),vec3(.13,.21,.20),step(.65,gate)),vec3(.33,.13,.075),step(.86,gate)).mul(slats)
  const strip=bar(.35,.72,v,soft.y).mul(bar(.04,.96,u,soft.x)).mul(step(2,at.y)).mul(step(at.y,3)).mul(step(.4,taste))
  const base=smoothstep(.16,.24,at.y).oneMinus()
  const ribs=mix(mix(mix(rusty,vec3(.31,.29,.255).mul(stain.mul(.7).add(.6)),base),vec3(.10,.115,.115),strip),paint,roller)
  material.colorNode=mix(mix(mix(flat,clay,tiled),facade,wall),ribs,shed)
  // Warm light bounced off streets and gardens. The open sky alone turns
  // every wall in the shade blue.
  const bounced=mix(facade,ribs,shed).mul(vec3(.20,.145,.075)).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(wall.max(shed)).mul(skyShare)
  material.roughnessNode=mix(float(.93),float(.28),pane.mul(above).mul(wall).mul(near).mul(step(.72,seed).oneMinus()))
  // After dark one open window in three has its lamp on. Where the openings
  // blend, the wall keeps their average glow, so a town never goes out.
  const lit=seed.mul(7).fract(),bulb=mix(vec3(1,.53,.2),vec3(1,.8,.52),seed.mul(41).fract()).mul(seed.mul(17).fract().mul(.7).add(.3))
  const rooms=pane.mul(step(.64,lit)).mul(step(.72,seed).oneMinus())
  material.emissiveNode=mix(vec3(.015,.0105,.006),bulb.mul(rooms),near).mul(above).mul(wall).mul(nightfall).add(bounced)
  return material
}

/** `taken` leaves out the places with their own list of houses. */
export function homes(scene:T.Scene,height:Height,sky:T.Color,tiles:readonly string[],built:readonly Built[],taken?:(x:number,z:number)=>boolean){
  const cells:{x:number,z:number,list:Home[],mesh?:T.Mesh,far:number,all:number,seen:number}[]=[],asked=new Set<string>()
  let material:T.Material|undefined
  async function load(key:string){
    asked.add(key)
    try{
      const r=await fetch(stamped(geodata+'casas-'+key+'.bin'))
      if(!r.ok)throw Error(String(r.status))
      const groups=new Map<number,Home[]>(),{x:west,z:north}=tileCorner(key)
      for(const p of readHomes(await r.arrayBuffer(),key)){
        if(taken?.(p.x,p.z))continue
        const id=Math.floor((p.x-west)/cell)+64*Math.floor((p.z-north)/cell),g=groups.get(id)
        g?g.push(p):groups.set(id,[p])
      }
      for(const [id,list] of groups)cells.push({x:west+cell*(id%64+.5),z:north+cell*(Math.floor(id/64)+.5),list,far:0,all:0,seen:0})
    }catch{console.warn('Sin edificios en la tesela '+key)}
  }
  let total=0
  const clear=(c:typeof cells[number])=>{
    // A wide disc reaches cells that its centre does not touch.
    const by=built.slice(c.seen).filter(q=>Math.max(Math.abs(q.x-c.x),Math.abs(q.z-c.z))<Math.max(cell*.6,cell*.5+q.r+40))
    return by.length?c.list.filter(p=>!by.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<q.r+.32*(p.w+p.d))):c.list
  }
  return (x:number,z:number,magnified:boolean)=>{
    const reach=magnified?9000:6500,detail=magnified?6000:3000
    for(const key of tiles)if(!asked.has(key)&&awayFromTile(x,z,key)<reach-900)void load(key)
    let busy=false
    // Samil, Toralla and the islands are modelled on approach: give way.
    if(built.length!==total){
      total=built.length
      for(const c of cells)if(c.mesh&&clear(c).length<c.list.length){
        scene.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=undefined
      }
    }
    cells.sort((p,q)=>+!!p.mesh-+!!q.mesh||Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))
    for(const c of cells){
      const away=Math.hypot(c.x-x,c.z-z)
      if(!c.mesh&&away<reach&&!busy){
        // Quays, markets and streets modelled one by one keep their place.
        c.list=clear(c)
        c.seen=built.length
        const {geometry,far}=homesGeometry(c.list,height)
        busy=true
        if(!geometry){cells.splice(cells.indexOf(c),1);break}
        c.mesh=new T.Mesh(geometry,material??=homesMaterial(sky))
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
  }
}
