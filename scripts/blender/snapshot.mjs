// Export geometry from the same builders, with their real UVs and line
// routing. No WebGL context, injected debug hooks or public export service.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const target=resolve(process.argv[2]||'art/j80/build')
const id=process.argv[3]||'j80'
assert.ok(['j80','ilca','oceanis','cat16'].includes(id),'Modelo desconocido')
await mkdir(target,{recursive:true})
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen()
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome'})
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  await page.route('**/astillero',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>J/80</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'astillero')
  const report=await page.evaluate(async id=>{
    const {fleet}=await import('/src/fleet.ts')
    const {lettering}=await import('/src/hull-names.ts')
    const [{boatLocker},{start,defaults}]=await Promise.all([import('/src/player-boat.ts'),import('/src/sim.ts')])
    const {prepareSole}=await import('/src/teak.ts')
    const {prepareWeave}=await import('/src/sailcloth.ts')
    await Promise.all([prepareSole(),prepareWeave()])
    const pose=boatLocker({add(){}})
    const state={...start(id),time:1.2,boom:-33,speed:0}
    const wind=(angle,speed)=>({...defaults(),from:(state.heading+angle)%360,wind:speed*3600/1852})
    const set=(load,angle,speed)=>pose(state,0,load,0,'nemo',false,false,wind(angle,speed))
    const {group,mainsail,foresail,tiller}=set(0,23,5.2)
    const positions=mesh=>Array.from(mesh.geometry.attributes.position.array)
    const slack=new Map()
    for(const panel of [mainsail,foresail])panel?.traverse(mesh=>{
      if(mesh.isMesh)slack.set(mesh,positions(mesh))
    })
    set(.76,82,8.4)
    group.updateMatrixWorld(true)
    const parts=[],images={},sources=new Map()
    // Three's data textures start at the foot. Canvas images use top-left.
    function image(tex){
      if(!tex)return
      const id=tex.source.uuid
      if(sources.has(id))return sources.get(id)
      const {width:w,height:h,data}=tex.image
      const name='map-'+sources.size+'.png'
      let canvas=tex.image
      if(data){
        canvas=document.createElement('canvas')
        canvas.width=w;canvas.height=h
        const context=canvas.getContext('2d'),pixels=context.createImageData(w,h)
        for(let i=0;i<w*h;i++){
          const j=i%w+(h-1-Math.floor(i/w))*w
          for(let c=0;c<3;c++)pixels.data[4*j+c]=data.length===w*h?data[i]:data[4*i+c]
          pixels.data[4*j+3]=data.length===w*h?255:data[4*i+3]
        }
        context.putImageData(pixels,0,0)
      }
      sources.set(id,name)
      images[name]=canvas.toDataURL().split(',')[1]
      return name
    }
    group.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.userData.fromBlender)return
      const g=mesh.geometry,m=mesh.material
      if(!m.isMeshStandardMaterial&&!m.isMeshStandardNodeMaterial)return // local fake shadows do not belong in the studio
      const sail=mesh===mainsail?'Mayor':mesh===foresail?'Foque':''
      const wood=!sail&&!!m.roughnessMap&&!!m.normalMap
      const rig=mesh.parent===mainsail.parent||mesh.parent===mainsail?'Botavara':mesh.parent===tiller?'Timón':''
      const shell=!!mesh.userData.topsides
      const parent=mesh.parent
      const role=parent===group?'':parent?.name||
        (id==='oceanis'?(parent.position.y>1?'Rueda':'Pala'):
          id==='ilca'?(parent.parent===tiller?'Prolongador':'Carro'):
          id==='cat16'?'Timón':'')
      const name=sail||(shell?'Casco · '+(id==='j80'?'gelcoat, cinta y regala':fleet[id].name):'')||
        mesh.name||rig||role||(g.hasAttribute('deckGrip')?'Cubierta y cabina':
        mesh.isInstancedMesh?'Aparejo de mayor':m.metalness>.4?'Herrajes':
        m.metalness>.2?'Jarcia':id==='j80'?'Quilla':'Cubierta')
      const attr=k=>g.attributes[k]?Array.from(g.attributes[k].array):undefined
      const matrix=mesh.matrixWorld.clone(),instances=[],tints=[]
      if(mesh.isInstancedMesh){
        const single=matrix.clone()
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,single)
          if(mesh.instanceColor)tints.push(Array.from(mesh.instanceColor.array.slice(i*3,i*3+3)))
          instances.push(matrix.multiplyMatrices(mesh.matrixWorld,single).toArray())
        }
      }else instances.push(matrix.toArray())
      parts.push({name,sail,rig,wood,instances,tints,slack:slack.get(mesh),p:positions(mesh),
        tri:g.index?Array.from(g.index.array):undefined,n:attr('normal'),uv:attr('uv'),
        rgb:attr('color'),glass:attr('acrylic'),grip:attr('deckGrip'),plank:attr('plank'),laminate:attr('laminate'),
        albedo:m.color.toArray(),metallic:m.metalness,rough:m.roughness,
        through:sail?image(m.emissiveMap):undefined,normal:sail?image(m.normalMap):undefined,
        map:wood?undefined:image(m.map),bump:wood?undefined:image(m.bumpMap),repeat:m.map?.repeat.toArray()})
    })
    // Compact intermediate, recording sub-millimetre detail at model scale.
    window.source=JSON.stringify(parts,(_k,v)=>typeof v==='number'?Math.round(v*1e6)*1e-6:v)
    window.images=images
    const {name,beam,draft,length}=fleet[id]
    return {model:{id,name,beam,draft,length,mark:lettering[id]},files:Object.keys(images),size:window.source.length,parts:parts.map(p=>[p.name,p.p.length/3,p.instances.length])}
  },id)
  await writeFile(join(target,'model.json'),JSON.stringify(report.model))
  console.table(report.parts)
  assert.ok(report.parts.some(([k])=>k==='Mayor')&&(id==='ilca'||report.parts.some(([k])=>k==='Foque')))
  for(const key of report.files){
    const b64=await page.evaluate(k=>window.images[k],key)
    await writeFile(join(target,key),Buffer.from(b64,'base64'))
  }
  const source=await page.evaluate(()=>window.source)
  assert.equal(source.length,report.size)
  await writeFile(join(target,'boat.json'),source)
}finally{
  await browser?.close()
  await server.close()
}
