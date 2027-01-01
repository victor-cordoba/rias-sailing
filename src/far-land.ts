import * as T from 'three/webgpu'
import {fwidth,materialColor,max,mix,normalLocal,positionLocal,positionView,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl'
import {farField} from './far-field.ts'
import {cragMeshes} from './far-crags.ts'
import {cliffMeshes} from './cliffs.ts'
import {drawFine,loadFine} from './far-fine.ts'
import {dredge} from './formentera-site.ts'
import {landCover,landTile} from './land-cover.ts'
import {groundGrain,tuft} from './ground-grain.ts'
import {bentNormal,rockFace} from './rock-face.ts'
import {heathColour} from './martino-land.ts'
import {reliefShade} from './relief.ts'
import {ridgeScreen} from './ridge.ts'
import {stamped} from './assets.ts'
import {geodata,world,type Far} from './world.ts'
import type {Grid} from './height-field.ts'
import type {Photo} from './chart-view.ts'

const fetched=async(name:string)=>{
  const r=await fetch(stamped(geodata+name))
  if(!r.ok)throw Error('Sin '+name+' ('+r.status+')')
  return r
}

// Terrain of a map away from the Rías. Same contract as `loadTerrain`: a
// single surface for drawing, collisions and chart, whole map at once, with
// the photograph of each tile on approach.
export async function loadFar(scene:T.Scene,far:Far,sky:T.Color){
  const {bounds}=world,loader=new T.TextureLoader()
  const [relief,fine,atlas,...rock]=await Promise.all([
    fetched('relieve.bin').then(r=>r.arrayBuffer()),fetched('finos.txt').then(r=>r.text()),loader.loadAsync(geodata+'mapa.webp'),
    ...(far.crags??[]).map(n=>fetched(n.name+'.bin').then(r=>r.arrayBuffer()))])
  const field=await farField(new Uint8Array(relief),fine,rock.map(r=>new Uint8Array(r)))
  const {base,patches,crags}=field,cliffs=crags.filter((_,i)=>far.crags![i].stone),cragAt=(x:number,z:number)=>crags.some(c=>c.contains(x,z))
  if(far.id==='eivissa')dredge(patches)
  // Before anything reads the relief: the fine lands take their place in it.
  const close=await loadFine(far,field),{height,peak}=close,lands=drawFine(scene,close.lands,sky)
  const {width,rows,x0,z0,step,surface:heights}=base,span=4096/step
  if(x0!==bounds.x||z0!==bounds.z||(width-1)*step!==bounds.width||(rows-1)*step!==bounds.depth)throw Error('El mapa y su relieve no comparten extensión')
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const datum=uniform(0),photos:Photo[]=[{...bounds,image:atlas.image as HTMLImageElement}]
  // three 0.180 breaks materials that share a shader when one of their
  // textures is disposed: photographs are lent from tile to tile instead.
  type Sheet={map:T.Texture,free:boolean}
  const sheets:Sheet[]=[]
  function sheet(image:HTMLImageElement){
    let s=sheets.find(s=>s.free)
    if(!s)sheets.push(s={map:sheets[0].map.clone(),free:false})
    s.free=false
    s.map.source=new T.Source(image)
    s.map.needsUpdate=true
    return s
  }
  const shade=new T.DataTexture(reliefShade(base),width,rows,T.RedFormat)
  shade.magFilter=shade.minFilter=T.LinearFilter
  shade.unpackAlignment=1
  shade.needsUpdate=true
  const relieved=texture(shade,vec2(positionLocal.x.sub(x0).div(step).add(.5).div(width),positionLocal.z.sub(z0).div(step).add(.5).div(rows))).r
  const gain=mix(1,relieved,smoothstep(520,1380,positionView.length()))
  // Schist in Creus, pale limestone in Ibiza, both bare at the waterline.
  const bare=far.id==='creus'?vec3(.235,.20,.163):vec3(.41,.335,.24)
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
      .mul(smoothstep(.006,.022,rise).oneMinus()).mul(smoothstep(4,8,q.y).oneMinus())
    const foot=smoothstep(3.5,9,q.y.add(ragged)).oneMinus().mul(smoothstep(.004,.03,rise)).mul(green.mul(.6).oneMinus())
    // Hardly any tide: a narrow dark belt of weed at the very edge.
    const damp=smoothstep(.05,.75,q.y.sub(datum).add(ragged.mul(.07))).oneMinus()
    const wet=mix(vec3(1),vec3(.40,.39,.33),damp)
    const stone=bare.mul(broad.mul(.9).add(.45)).mul(fine.mul(1.05).add(.42)).mul(wet)
    const grain=fine.mul(.16).add(.92).add(ground.r.mul(.42))
    const beach=mix(vec3(.66,.575,.435),vec3(.40,.345,.26),damp).mul(grain).mul(smoothstep(.08,.34,light).mul(.42).add(.58))
    // Flown at noon, the photograph is paler than the hills seen from a boat.
    const deep=mix(vec3(light),cover.colour,.92).max(.004).mul(mix(.66,.90,smoothstep(.25,.6,light)))
    // Close by, the photograph only says what grows where: scrub and bare
    // rock come from scans, tinted to the stone of each coast.
    // Creus is dark foliated schist. The low coasts of Ibiza and Formentera
    // are flat beds of marès, grey on top and orange where they break.
    const creus=far.id==='creus',face=rockFace('esquisto',creus?{broad:23,fine:5.2,dip:.62,lean:true}:{broad:17,fine:4.6,dip:.03,lean:true})
    const rusty=smoothstep(.50,.72,face.blotch.add(face.mass.sub(.5).mul(.5)))
    const south=smoothstep(7500,10500,q.z),buff=mix(vec3(.325,.265,.190),vec3(.36,.195,.085),south.mul(.6).add(.2).mul(smoothstep(.02,.16,rise)).add(rusty.mul(.35)).min(1))
    const scan=(creus?mix(vec3(.155,.128,.102),vec3(.30,.19,.10),rusty.mul(.6)):buff).mul(face.tint)
    const steep=smoothstep(.05,.20,rise.add(ragged.mul(.02)))
    const wild=max(green,steep).max(smoothstep(.22,.10,light))
    const scrub=heathColour().mul(far.id==='creus'?vec3(1.05,1.12,.86):vec3(1.0,1.16,.80))
    const nearby=smoothstep(1500,260,positionView.length()).mul(wild)
    const showing=steep.max(smoothstep(.25,.38,light).mul(.7)).mul(green.mul(.45).oneMinus()),living=mix(scrub,scan,showing)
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
  const tiles:{cx:number,cz:number,update:(distance:number)=>void}[]=[]

  // One mesh for each 512 m, over the same vertices: what lies behind the
  // camera is not drawn. A whole tile at 8 m would be half a million triangles.
  const block=64
  function fineMeshes(p:Grid,material:T.Material){
    const pos=new Float32Array(p.surface.length*3),uv=new Float32Array(p.surface.length*2)
    const blocks=new Map<number,number[]>(),across=Math.ceil(p.width/block)
    let triangles:number[]=[]
    const face=(a:number,b:number,c:number)=>{if(p.surface[a]>0||p.surface[b]>0||p.surface[c]>0)triangles.push(a,b,c)}
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      const k=i+j*p.width,x=p.x0+i*p.step,z=p.z0+j*p.step
      if(i%block===0){
        const id=Math.floor(j/block)*across+i/block
        triangles=blocks.get(id)??[]
        blocks.set(id,triangles)
      }
      pos.set([x,p.surface[k],z],3*k)
      uv.set([(x-bounds.x)/bounds.width,1-(z-bounds.z)/bounds.depth],2*k)
      if(i+1<p.width&&j+1<p.rows&&!cragAt(x+4,z+4)&&!close.cut(x+p.step/2,z+p.step/2)){face(k,k+p.width,k+1);face(k+1,k+p.width,k+p.width+1)}
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setIndex([...blocks.values()].flat())
    g.computeVertexNormals()
    const point=new T.Vector3()
    return [...blocks.values()].filter(list=>list.length).map(list=>{
      const part=new T.BufferGeometry(),box=new T.Box3()
      for(const [key,attribute] of Object.entries(g.attributes))part.setAttribute(key,attribute)
      part.setIndex(list)
      for(const k of list)box.expandByPoint(point.fromArray(pos,3*k))
      part.boundingBox=box
      part.boundingSphere=box.getBoundingSphere(new T.Sphere())
      const mesh=new T.Mesh(part,material)
      mesh.name='Relieve de 8 m · '+p.x0+' '+p.z0
      return mesh
    })
  }
  function localUV(g:T.BufferGeometry,west:number,north:number){
    const xyz=g.getAttribute('position'),uv=g.getAttribute('uv')
    for(let i=0;i<xyz.count;i++)uv.setXY(i,(xyz.getX(i)-west)/4096,1-(xyz.getZ(i)-north)/4096)
    uv.needsUpdate=true
  }

  function tile(col:number,row:number){
    const west=x0+col*step,north=z0+row*step,name=col/span+'-'+row/span,stride=span+1,count=stride*stride
    const inserts=patches.filter(p=>p.x0>=west&&p.east<=west+4096&&p.z0>=north&&p.south<=north+4096)
    let present=false
    for(let j=0;j<=span&&!present;j++)for(let i=0;i<=span;i++)if(heights[(row+j)*width+col+i]>0){present=true;break}
    if(!present)return
    const pos=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2)
    for(let j=0;j<=span;j++)for(let i=0;i<=span;i++){
      const u=col+i,v=row+j,k=v*width+u,q=j*stride+i
      const dx=(heights[k+Number(u<width-1)]-heights[k-Number(u>0)])/(2*step)
      const dz=(heights[k+(v<rows-1?width:0)]-heights[k-(v>0?width:0)])/(2*step),len=Math.hypot(dx,1,dz)
      normals.set([-dx/len,1/len,-dz/len],3*q)
      pos.set([x0+u*step,heights[k],z0+v*step],3*q)
      uv.set([u/(width-1),1-v/(rows-1)],2*q)
    }
    // All levels keep the samples of the perimeter, fanned to the interior.
    function indices(d:number){
      const list:number[]=[]
      const tri=(a:number,b:number,c:number)=>{if(pos[a*3+1]>0||pos[b*3+1]>0||pos[c*3+1]>0)list.push(a,b,c)}
      for(let j=0;j<span;j+=d)for(let i=0;i<span;i+=d){
        if(d===1&&[...inserts,...crags].some(p=>p.contains(west+(i+.5)*step,north+(j+.5)*step)))continue
        // Cliffs are drawn from any distance, so nothing else may show there.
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
      return new T.Uint16BufferAttribute(list,1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    let material=common,level=0,requested=false,photo:{image:HTMLImageElement,near?:Sheet,far:T.Texture}|undefined
    const groups=new Map<number,T.Mesh>(),near:T.Mesh[]=[]
    function sharpen(distance:number){
      if(!photo||distance<6800===!!photo.near)return
      if(photo.near){photo.near.free=true;photo.near=undefined}
      else photo.near=sheet(photo.image)
      material.map=photo.near?.map??photo.far
    }
    function update(distance:number){
      sharpen(distance)
      const d=distance<4600?1:distance<10500?2:4
      if(level!==d){
        let next=groups.get(d)
        if(!next){
          const geometry=new T.BufferGeometry()
          for(const [key,attribute] of Object.entries(g.attributes))geometry.setAttribute(key,attribute)
          geometry.setIndex(indices(d))
          next=new T.Mesh(geometry,material)
          next.name='Terreno '+name+' · '+d*step+' m'
          scene.add(next)
          groups.set(d,next)
        }
        for(const mesh of groups.values())mesh.visible=mesh===next&&mesh.geometry.index!.count>0
        if(d===1&&!near.length)for(const p of inserts){
          const meshes=fineMeshes(p,material)
          if(material!==common&&meshes.length)localUV(meshes[0].geometry,west,north)
          near.push(...meshes)
          scene.add(...meshes)
        }
        for(const mesh of near)mesh.visible=d===1
        level=d
        levels.set(name,d*step)
      }
      if(requested||distance>4900||!far.tiles.includes(name))return
      requested=true
      void loader.loadAsync(geodata+name+'.webp').then(map=>{
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=4
        // As in the Rías: a new tile takes the sheet of one left behind before
        // the graphics card hears of its own, or a passage piles them up.
        const image=map.image as HTMLImageElement,lent=sheets.some(s=>s.free),own=lent?sheet(image):{map,free:false}
        if(!lent)sheets.push(own)
        localUV(g,west,north)
        // The blocks of a fine grid share their vertices.
        const seen=new Set<unknown>()
        for(const {geometry} of near)if(!seen.has(geometry.attributes.uv)){seen.add(geometry.attributes.uv);localUV(geometry,west,north)}
        material=ground(own.map)
        for(const mesh of [...groups.values(),...near])mesh.material=material
        const small=document.createElement('canvas')
        image.dataset.tile=name+'.webp'
        small.width=small.height=384
        small.getContext('2d')!.drawImage(image,0,0,384,384)
        const copy=new T.CanvasTexture(small)
        copy.colorSpace=T.SRGBColorSpace
        photo={image,near:own,far:copy}
        photos.push({x:west,z:north,width:4096,depth:4096,image})
        loaded++
      },()=>console.warn('Se conserva la foto general en '+name))
    }
    tiles.push({cx:west+2048,cz:north+2048,update})
  }
  for(let j=0;j<rows-1;j+=span)for(let i=0;i<width-1;i+=span)tile(i,j)
  const outcrops=crags.map((c,i)=>{const own=far.crags![i],{stone}=own;return stone?cliffMeshes(scene,c,own.name,stone,sky,loader):cragMeshes(scene,c,own,datum,loader)})
  let lastX=Infinity,lastZ=Infinity
  function updateTerrain(x:number,z:number,level:number){
    datum.value=level
    if(Math.abs(lastX-x)+Math.abs(lastZ-z)<64)return
    lastX=x;lastZ=z
    for(const t of tiles)t.update(Math.hypot(t.cx-x,t.cz-z))
    for(const o of outcrops)o(x,z)
    lands.update(x,z,level,(u,v)=>detailAt(u,v).step===8)
  }
  function detailAt(x:number,z:number):{tile:string,step:number|undefined,loaded:number}{
    if(cragAt(x,z))return {tile:'roca',step:2,loaded}
    const tile=Math.floor((x-x0)/4096)+'-'+Math.floor((z-z0)/4096),spacing=levels.get(tile)
    return {tile,step:spacing===32&&patches.some(p=>p.contains(x,z))?8:spacing,loaded}
  }
  function ridge(eye:T.Vector3){
    const patch=patches.find(p=>p.contains(eye.x,eye.z))
    if(patch)return ridgeScreen(patch,eye)
  }
  return {height,peak,updateTerrain,detailAt,ridge,photos,plates:photos.slice(0,1),loaded:()=>loaded}
}
