import * as T from 'three/webgpu'
import {fwidth,materialColor,max,mix,normalLocal,positionLocal,positionView,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl'
import {farField} from './far-field.ts'
import {cragMeshes} from './far-crags.ts'
import {cliffMeshes} from './cliffs.ts'
import {stripView} from './poniente-view.ts'
import {blockTriangles} from './block-triangles.ts'
import {drawFine,loadFine} from './far-fine.ts'
import {dredge} from './formentera-site.ts'
import {landCover,landTile} from './land-cover.ts'
import {groundGrain,tuft} from './ground-grain.ts'
import {bentNormal,rockFace} from './rock-face.ts'
import {heathColour} from './martino-land.ts'
import {reliefShade} from './relief.ts'
import {ridgeScreen} from './ridge.ts'
import {stamped} from './assets.ts'
import {tileAt} from './sheets.ts'
import {release,slim} from './slim.ts'
import {geodata,world,type Far} from './world.ts'
import {unbundle,type Grid} from './height-field.ts'
import type {Photo} from './chart-view.ts'
import {PhotoLoader,packed,sheetOf,tilePrinter,type TilePrint} from './photo-pack.ts'

const fetched=async(name:string)=>{
  const r=await fetch(stamped(geodata+name))
  if(!r.ok)throw Error('Sin '+name+' ('+r.status+')')
  return r
}

/** The patches of 8 m: one file in the published game, its text in development. */
const finer=async()=>import.meta.env.DEV?(await fetched('finos.txt')).text():unbundle(await (await fetched('finos.bin')).arrayBuffer())

// Terrain of a map away from the Rías. Same contract as `loadTerrain`: a
// single surface for drawing, collisions and chart, whole map at once, with
// the photograph of each tile on approach.
export async function loadFar(scene:T.Scene,far:Far,sky:T.Color){
  const {bounds}=world,loader=new PhotoLoader()
  // The whole coast from Begur to Barcelona is pale granite with pines.
  // From the Tordera on, its rivers leave coarse tawny sand.
  const tawny=far.id==='maresme'||far.id==='barcelona'||far.id==='garraf'||far.id==='daurada'||far.id==='dauradasur'||far.id==='delta'
  const granite=far.id!=='creus'&&far.id!=='eivissa'
  const [strips,relief,fine,atlas,...rock]=await Promise.all([
    Promise.all((far.strips??[]).map(async name=>({name,bytes:new Uint8Array(await (await fetched(name)).arrayBuffer())}))),fetched('relieve.bin').then(r=>r.arrayBuffer()),finer(),loader.loadAsync(geodata+'mapa.webp'),
    ...(far.crags??[]).map(n=>fetched(n.name+'.bin').then(r=>r.arrayBuffer()))])
  const field=await farField(new Uint8Array(relief),fine,rock.map(r=>new Uint8Array(r)),strips)
  const {base,patches,crags,strip}=field,cliffs=crags.filter((_,i)=>far.crags![i].stone),cragAt=(x:number,z:number)=>!!strip?.find(x,z)||crags.some(c=>c.contains(x,z))
  if(far.id==='eivissa')dredge(patches)
  // Before anything reads the relief: the fine lands take their place in it.
  const close=await loadFine(far,field),{height,peak}=close,lands=drawFine(scene,close.lands,sky)
  const {width,rows,x0,z0,step,surface:heights}=base,span=4096/step
  if(x0!==bounds.x||z0!==bounds.z||(width-1)*step!==bounds.width||(rows-1)*step!==bounds.depth)throw Error('El mapa y su relieve no comparten extensión')
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const datum=uniform(0),photos:Photo[]=[{...bounds,image:sheetOf(atlas).picture as HTMLImageElement}]
  // three 0.180 breaks materials that share a shader when one of their
  // textures is disposed: photographs are lent from tile to tile instead.
  const print=tilePrinter()
  const shade=new T.DataTexture(reliefShade({...base,land:heights.map(h=>Math.max(0,h))}),width,rows,T.RedFormat)
  shade.magFilter=shade.minFilter=T.LinearFilter
  shade.unpackAlignment=1
  shade.needsUpdate=true
  const relieved=texture(shade,vec2(positionLocal.x.sub(x0).div(step).add(.5).div(width),positionLocal.z.sub(z0).div(step).add(.5).div(rows))).r
  const gain=mix(1,relieved,smoothstep(520,1380,positionView.length()))
  // Schist in Creus, pale limestone in Ibiza, both bare at the waterline.
  // South of L'Escala the Montgrí is limestone again.
  const montgri=smoothstep(17900,18900,positionLocal.z)
  const bare=granite?vec3(.40,.30,.215):far.id==='creus'?mix(vec3(.235,.20,.163),vec3(.43,.385,.31),montgri):vec3(.41,.335,.24)
  function ground(map:T.Texture){
    const m=new T.MeshStandardNodeMaterial({map,roughness:1}),q=positionLocal
    const photo=materialColor.rgb,cover=landCover(photo),light=photo.dot(vec3(.3,.6,.1))
    const broad=texture(landTile('roca'),q.xz.div(61)).b,fine=texture(landTile('roca'),q.xz.div(13)).b
    const ragged=broad.sub(.5).mul(5),rise=normalLocal.y.oneMinus()
    // The photograph was filled in over the sea with the dull tone of its
    // edge. Low ground by the water is shore, never scrub: sand where it
    // lies flat, as dark as it was seen, and bare rock where it climbs.
    const awash=smoothstep(1.3,3.4,q.y.add(ragged.mul(.35))).oneMinus().mul(smoothstep(.05,.10,light))
    const green=smoothstep(-.004,.022,photo.g.sub(max(photo.r,photo.b))).mul(awash.oneMinus())
    const {broad:stain,fine:speck,grain:ground}=groundGrain()
    // Flat pale ground by the water is a beach and keeps its own white.
    const sand=smoothstep(.30,.42,light.add(stain.r.mul(.10))).max(awash)
      .mul((tawny?smoothstep(.05,.14,rise):smoothstep(.006,.022,rise)).oneMinus()).mul(smoothstep(4,8,q.y).oneMinus())
    const foot=smoothstep(3.5,9,q.y.add(ragged)).oneMinus().mul(smoothstep(.004,.03,rise)).mul(green.mul(.6).oneMinus())
    // Hardly any tide: a narrow dark belt of weed at the very edge.
    const damp=smoothstep(.05,.75,q.y.sub(datum).add(ragged.mul(.07))).oneMinus()
    const wet=mix(vec3(1),vec3(.40,.39,.33),damp)
    const stone=bare.mul(broad.mul(.9).add(.45)).mul(fine.mul(1.05).add(.42)).mul(wet)
    const grain=fine.mul(.16).add(.92).add(ground.r.mul(.42))
    const beach=mix(tawny?vec3(.53,.405,.265):vec3(.66,.575,.435),tawny?vec3(.32,.235,.15):vec3(.40,.345,.26),damp).mul(grain).mul(smoothstep(.08,.34,light).mul(.42).add(.58))
    // Flown at noon, the photograph is paler than the hills seen from a boat.
    // The plain at the foot of the Montsià is groves and orchards on pale earth:
    // from the bay only the trees are seen, so its far ground goes darker.
    const seen=mix(vec3(light),cover.colour,.92).max(.004).mul(mix(.66,.90,smoothstep(.25,.6,light)))
    const deep=far.id==='delta'?seen.mul(mix(vec3(1),vec3(.56,.64,.60),smoothstep(.10,.30,light).mul(smoothstep(500,1500,positionView.length())))):seen
    // Close by, the photograph only says what grows where: scrub and bare
    // rock come from scans, tinted to the stone of each coast.
    // Creus is dark foliated schist. The low coasts of Ibiza and Formentera
    // are flat beds of marès, grey on top and orange where they break.
    const creus=far.id==='creus',face=rockFace('esquisto',creus?{broad:23,fine:5.2,dip:.62,lean:true}:{broad:17,fine:4.6,dip:.03,lean:true})
    const rusty=smoothstep(.50,.72,face.blotch.add(face.mass.sub(.5).mul(.5)))
    const south=smoothstep(7500,10500,q.z),buff=mix(vec3(.325,.265,.190),vec3(.36,.195,.085),south.mul(.6).add(.2).mul(smoothstep(.02,.16,rise)).add(rusty.mul(.35)).min(1))
    const scan=(creus?mix(mix(vec3(.155,.128,.102),vec3(.30,.19,.10),rusty.mul(.6)),mix(vec3(.36,.325,.265),vec3(.36,.25,.15),rusty.mul(.4)),montgri):granite?mix(vec3(.36,.275,.20),vec3(.34,.20,.115),rusty.mul(.6)):buff).mul(face.tint)
    // Pine woods climb the steep slopes of the Costa Brava.
    const steep=smoothstep(.05,.20,rise.add(ragged.mul(.02)))
    const wild=max(green,steep).max(smoothstep(.22,.10,light))
    const scrub=heathColour().mul(far.id==='creus'?vec3(1.05,1.12,.86):vec3(1.0,1.16,.80))
    const nearby=smoothstep(1500,260,positionView.length()).mul(wild)
    const showing=steep.max(smoothstep(.25,.38,light).mul(.7)).mul(green.mul(granite?.96:.45).oneMinus()),living=mix(scrub,scan,showing)
    // Roads and roofs smear on steep ground; joints of the rock hide it.
    const close=smoothstep(.5,2.2,fwidth(q.x).add(fwidth(q.z))).oneMinus()
    // Open earth: gravel and dry tufts that the photograph melts together.
    const clump=smoothstep(.03,.13,speck.g.add(stain.g.mul(1.2)).add(green.mul(.1))).mul(smoothstep(.004,.03,rise)).mul(smoothstep(900,200,positionView.length()))
    const soil=deep.mul(mix(1,fine.mul(.5).add(.75),close.mul(green.oneMinus()))).mul(mix(ground.b,ground.g,green).mul(1.5).add(1))
    const textured=mix(soil,tuft.mul(ground.g.add(1)),clump.mul(.55))
    const body=mix(mix(textured,living,nearby.mul(.82)),mix(stone,scan.mul(wet),smoothstep(1500,350,positionView.length())),foot)
    // The flight left the walls of the south of Formentera in their own shade:
    // ochre limestone, furrowed from top to bottom, as its cliffs have.
    let rock:typeof body=body
    if(far.id==='eivissa'){
      const along=q.x.mul(.8).add(q.z.mul(.6)),flute=texture(landTile('roca'),vec2(along.div(37),q.y.div(130))).b
      const ochre=mix(vec3(.47,.37,.25),vec3(.36,.235,.125),smoothstep(.3,.7,broad)).mul(flute.mul(1.15).add(.45)).mul(fine.mul(.5).add(.75)).mul(wet)
      const wall=smoothstep(.10,.24,rise.add(ragged.mul(.012))).mul(smoothstep(20600,21400,q.z)).mul(green.mul(.75).oneMinus())
      rock=mix(body,ochre,wall.mul(.85))
    }
    const rocky=showing.mul(nearby).max(foot).mul(sand.oneMinus())
    m.colorNode=mix(rock,beach,sand).mul(gain)
    m.normalNode=bentNormal(cover.push.mul(rocky.mul(.8).oneMinus()).add(face.bend.mul(rocky)))
    m.roughnessNode=damp.mul(foot).mul(.5).oneMinus()
    return m
  }
  const common=ground(atlas)
  let loaded=0
  const levels=new Map<string,number>()
  const tiles:{cx:number,cz:number,update:(distance:number,x:number,z:number)=>void}[]=[]

  // One mesh for each 512 m, over the same vertices: what lies behind the
  // camera is not drawn. A whole tile at 8 m would be half a million triangles.
  // A block far from the boat takes one sample in two or four, keeps every
  // vertex of its rim and of any hole, and so meets its neighbours unbroken.
  const block=64
  type Block={update:(x:number,z:number,shown:boolean)=>void,free:()=>void,dress:(material:T.Material)=>void,uv:T.BufferAttribute,geometry:T.BufferGeometry}
  function fineBlocks(p:Grid,first:T.Material):Block[]{
    const {surface:y,width:w,rows:h}=p,hole=new Uint8Array(w*h),id=new Int32Array(w*h).fill(-1),from:number[]=[]
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=p.x0+i*p.step,z=p.z0+j*p.step
      if(i+1===w||j+1===h||cragAt(x+4,z+4)||close.cut(x+p.step/2,z+p.step/2))hole[j*w+i]=1
    }
    const triangles=(a:number,b:number,d:number)=>blockTriangles(p,hole,a,b,block,d,id)
    const plots:{a:number,b:number,list:number[]}[]=[]
    for(let b=0;b<h-1;b+=block)for(let a=0;a<w-1;a+=block){const list=triangles(a,b,1);if(list.length)plots.push({a,b,list})}
    // Only the vertices in use: most of these grids is sea.
    for(const {list} of plots)for(const k of list)if(id[k]<0){id[k]=from.length;from.push(k)}
    const pos=new Float32Array(from.length*3),st=new Float32Array(from.length*2)
    from.forEach((k,n)=>{
      const x=p.x0+k%w*p.step,z=p.z0+Math.floor(k/w)*p.step
      pos.set([x,y[k],z],3*n);st.set([(x-bounds.x)/bounds.width,1-(z-bounds.z)/bounds.depth],2*n)
    })
    const Index=from.length>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
    const g=new T.BufferGeometry(),uv=new T.BufferAttribute(st,2),point=new T.Vector3()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('uv',uv)
    g.setIndex(plots.flatMap(q=>q.list.map(k=>id[k])))
    g.computeVertexNormals()
    return plots.map(({a,b,list})=>{
      const box=new T.Box3(),meshes=new Map<number,T.Mesh>()
      for(const k of list)box.expandByPoint(point.fromArray(pos,3*id[k]))
      const sphere=box.getBoundingSphere(new T.Sphere()),{x:cx,z:cz}=sphere.center
      let material=first,shown=0
      return {uv,geometry:g,
        dress(next){material=next;for(const mesh of meshes.values())mesh.material=next},
        free(){release(scene,meshes)},
        update(x,z,wanted){
          const away=Math.hypot(cx-x,cz-z),d=!wanted?0:away<1500?1:away<3400?2:4
          if(d===shown)return
          if(d&&!meshes.has(d)){
            const part=new T.BufferGeometry()
            for(const [key,attribute] of Object.entries(g.attributes))part.setAttribute(key,attribute)
            part.setIndex(new Index(triangles(a,b,d).map(k=>id[k]),1))
            part.boundingBox=box
            part.boundingSphere=sphere
            const mesh=new T.Mesh(part,material)
            mesh.name='Relieve de '+d*p.step+' m · '+p.x0+' '+p.z0
            scene.add(mesh)
            meshes.set(d,mesh)
          }
          for(const [key,mesh] of meshes)mesh.visible=key===d
          shown=d
        }}
    })
  }
  function localUV(g:T.BufferGeometry,west:number,north:number){
    const xyz=g.getAttribute('position'),uv=g.getAttribute('uv')
    for(let i=0;i<xyz.count;i++)uv.setXY(i,(xyz.getX(i)-west)/4096,1-(xyz.getZ(i)-north)/4096)
    uv.needsUpdate=true
  }

  function tile(col:number,row:number){
    const west=x0+col*step,north=z0+row*step,name=tileAt(west,north),stride=span+1,count=stride*stride
    const inserts=patches.filter(p=>p.x0>=west&&p.east<=west+4096&&p.z0>=north&&p.south<=north+4096)
    let present=false
    for(let j=0;j<=span&&!present;j++)for(let i=0;i<=span;i++)if(heights[(row+j)*width+col+i]>0){present=true;break}
    if(!present)return
    // Every sample of the tile, only while one of its levels is made.
    function vertices(){
      const pos=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2)
      for(let j=0;j<=span;j++)for(let i=0;i<=span;i++){
        const u=col+i,v=row+j,k=v*width+u,q=j*stride+i
        const dx=(heights[k+Number(u<width-1)]-heights[k-Number(u>0)])/(2*step)
        const dz=(heights[k+(v<rows-1?width:0)]-heights[k-(v>0?width:0)])/(2*step),len=Math.hypot(dx,1,dz)
        normals.set([-dx/len,1/len,-dz/len],3*q)
        pos.set([x0+u*step,heights[k],z0+v*step],3*q)
        uv.set([u/(width-1),1-v/(rows-1)],2*q)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(pos,3))
      g.setAttribute('normal',new T.BufferAttribute(normals,3))
      g.setAttribute('uv',new T.BufferAttribute(uv,2))
      return g
    }
    const high=(q:number)=>heights[(row+Math.floor(q/stride))*width+col+q%stride]
    // All levels keep the samples of the perimeter, fanned to the interior.
    function indices(d:number){
      const list:number[]=[]
      const tri=(a:number,b:number,c:number)=>{if(high(a)>0||high(b)>0||high(c)>0)list.push(a,b,c)}
      for(let j=0;j<span;j+=d)for(let i=0;i<span;i+=d){
        if(d===1&&(strip?.find(west+(i+.5)*step,north+(j+.5)*step)||[...inserts,...crags].some(p=>p.contains(west+(i+.5)*step,north+(j+.5)*step))))continue
        // Cliffs are drawn from any distance, so nothing else may show there.
        if(d>1&&strip?.find(west+(i+d/2)*step,north+(j+d/2)*step))continue
        if(d>1&&cliffs.some(p=>p.contains(west+i*step,north+j*step)&&p.contains(west+(i+d)*step,north+(j+d)*step)))continue
        const a=j*stride+i,b=a+d,c=a+d*stride,e=c+d
        if(d===1||(i>0&&j>0&&i+d<span&&j+d<span)){tri(a,c,b);tri(b,c,e);continue}
        const mid=(a+e)/2
        const side=(p:number,delta:number,edge:boolean)=>{
          if(!edge){tri(mid,p,p+d*delta);return}
          for(let n=0;n<d;n++)tri(mid,p+delta*n,p+delta*(n+1))
        }
        side(a,stride,i===0);side(c,1,j+d===span);side(e,-stride,i+d===span);side(b,-1,j===0)
      }
      return list
    }
    let material=common,level=0,requested=false,photo:{image:HTMLImageElement,near?:TilePrint,far:T.Texture}|undefined,wanted=false,asked=false
    const groups=new Map<number,T.Mesh>(),near:Block[]=[]
    function sharpen(distance:number){
      wanted=distance<6800
      if(!photo||wanted===!!photo.near||asked)return
      if(photo.near){
        photo.near.free=true
        photo.near=undefined
        material.map=photo.far
        return
      }
      asked=true
      void packed(photo.image).then(sheet=>{
        asked=false
        if(photo&&wanted)material.map=(photo.near=print(sheet)).map
      })
    }
    function update(distance:number,x:number,z:number){
      sharpen(distance)
      const d=distance<4600?1:distance<10500?2:4
      if(level!==d){
        let next=groups.get(d)
        if(!next){
          const geometry=slim(vertices(),indices(d))
          if(material!==common)localUV(geometry,west,north)
          next=new T.Mesh(geometry,material)
          next.name='Terreno '+name+' · '+d*step+' m'
          scene.add(next)
          groups.set(d,next)
        }
        for(const mesh of groups.values())mesh.visible=mesh===next&&mesh.geometry.index!.count>0
        if(d===1&&!near.length)for(const p of inserts){
          const blocks=fineBlocks(p,material)
          if(material!==common&&blocks.length)localUV(blocks[0].geometry,west,north)
          near.push(...blocks)
        }
        level=d
        levels.set(name,d*step)
      }
      for(const b of near)b.update(x,z,d===1)
      // Left well behind, the tile gives back its finest levels.
      if(distance>6000){
        for(const b of near)b.free()
        near.length=0
        release(scene,groups,level=>level===1)
      }
      if(requested||distance>4900||!far.tiles.includes(name))return
      requested=true
      void loader.loadAsync(geodata+name+'.webp').then(map=>{
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=4
        const image=sheetOf(map).picture as HTMLImageElement
        const small=document.createElement('canvas')
        image.dataset.tile=name+'.webp'
        small.width=small.height=384
        small.getContext('2d')!.drawImage(image,0,0,384,384)
        const copy=new T.CanvasTexture(small)
        copy.colorSpace=T.SRGBColorSpace
        // A late arrival still belongs on the chart, even if it is far away.
        const own=wanted?print(map):undefined
        for(const mesh of groups.values())localUV(mesh.geometry,west,north)
        // The blocks of a fine grid share their vertices.
        const seen=new Set<unknown>()
        for(const {geometry,uv} of near)if(!seen.has(uv)){seen.add(uv);localUV(geometry,west,north)}
        material=ground(own?.map??copy)
        for(const mesh of groups.values())mesh.material=material
        for(const b of near)b.dress(material)
        photo={image,near:own,far:copy}
        photos.push({x:west,z:north,width:4096,depth:4096,image})
        loaded++
      },()=>console.warn('Se conserva la foto general en '+name))
    }
    tiles.push({cx:west+2048,cz:north+2048,update})
  }
  for(let j=0;j<rows-1;j+=span)for(let i=0;i<width-1;i+=span)tile(i,j)
  const outcrops=crags.map((c,i)=>{const own=far.crags![i],{stone}=own;return stone?cliffMeshes(scene,c,own.name,stone,sky,loader,own.small):cragMeshes(scene,c,own,datum,loader)})
  if(strip){
    const show=stripView(scene,strip.pieces,sky,common)
    outcrops.push((x,z)=>{strip.settle();show(x,z)})
  }
  let lastX=Infinity,lastZ=Infinity
  function updateTerrain(x:number,z:number,level:number){
    datum.value=level
    if(Math.abs(lastX-x)+Math.abs(lastZ-z)<64)return
    lastX=x;lastZ=z
    for(const t of tiles)t.update(Math.hypot(t.cx-x,t.cz-z),x,z)
    for(const o of outcrops)o(x,z)
    lands.update(x,z,level,(u,v)=>detailAt(u,v).step===8)
  }
  function detailAt(x:number,z:number):{tile:string,step:number|undefined,loaded:number,ground?:number}{
    const tile=tileAt(x,z),spacing=levels.get(tile)
    if(cragAt(x,z))return {tile:'roca',step:2,loaded,ground:spacing}
    return {tile,step:spacing===32&&patches.some(p=>p.contains(x,z))?8:spacing,loaded}
  }
  function ridge(eye:T.Vector3){
    const patch=patches.find(p=>p.contains(eye.x,eye.z))
    if(patch)return ridgeScreen(patch,eye)
  }
  return {height,peak,updateTerrain,detailAt,ridge,photos,plates:photos.slice(0,1),loaded:()=>loaded}
}
