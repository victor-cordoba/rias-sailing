// Node 24: node --experimental-strip-types scripts/geo/passage.mjs
// Static connectivity followed by an automated exercise of the game physics.
import assert from 'node:assert/strict'
import {localHarbour} from './passage-homes.mjs'
import {readFile} from 'node:fs/promises'
import {buildFerry} from '../../src/ferry.ts'
import {coastField,joinSheets,sheetField} from '../../src/height-field.ts'
import {sheets} from '../../src/sheets.ts'
import * as T from 'three/webgpu'
import {manualTide} from '../../src/tide.ts'
import {innerArm,outerArm,promenade} from '../../src/harbour-arms.ts'
import {alongDike,dikeCangas,marketPoint,cangasHead} from '../../src/cangas.ts'
import {apronPoint} from '../../src/domaio.ts'
import {fromFrame,fishApron,marketHalls,workshops,yards} from '../../src/berbes.ts'
import {onQuay} from '../../src/waterfront.ts'
import {pierPoint} from '../../src/nosa.ts'
import {causewayPoint} from '../../src/rodas.ts'
import {fleet} from '../../src/fleet.ts'
import {coach} from '../../src/assistance.ts'
import {contact,departureState,starts,nearbyObstacles} from '../../src/navigation.ts'
import {
  toVigo,returnToVigo,inlet,beyondVigo,beyondSimon,atlantic,beyondRodas,homeward,beyondFaro,
  crossing,departure,passage as gates,breeze,createGuide,continueAt,remainingTour,vigoBaiona,rodasBaiona
} from '../../src/guide.ts'
import {start,defaults,step as advance,knot} from '../../src/sim.ts'
import {randeRafts} from '../../src/rafts.ts'
import {buildPort,portObstacles} from '../../src/port.ts'
import {buildRande} from '../../src/rande.ts'
import {torallaWatch,westWatch,onSpan} from '../../src/toralla-site.ts'
import {coruxoWatch} from '../../src/coruxo-site.ts'
import {vaoWatch,vaoEdge} from '../../src/vao-site.ts'
import {samilWatch,sandEdge} from '../../src/samil-site.ts'
import {museumWatch,alongMuseum} from '../../src/alcabre-site.ts'
import {bouzasPoint,terminal,carrier,bouzasWatch} from '../../src/bouzas-site.ts'
import {fairleads} from '../../src/bouzas.ts'
import {crossing as footbridge,islesWatch} from '../../src/simon-site.ts'
import {footprints,departureProblem} from '../../src/chart-travel.ts'

// The connectivity graph covers Vigo. The fleet now starts on all the
// Galician sheets, so collision probes need the same relief as terrain.ts.
const read=name=>readFile(new URL('../../src/'+name+'.b64',import.meta.url),'utf8')
const detail=await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))
const vigo=await coastField(await read('vigo'),detail.join('\n'))
const {base,patches}=vigo
async function gridFile(name){
  const bytes=await readFile(new URL('../../public/geodata/'+name,import.meta.url))
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}
const height=joinSheets([vigo,...await Promise.all(sheets.filter(s=>s.relief).map(async s=>
  sheetField(await gridFile(s.relief),await Promise.all(s.patches.map(gridFile)))))])
const {width:w,rows:h,x0,z0,land,step}=base
const count=w*h
const col=x=>(x-x0)/step, row=z=>(z-z0)/step
const nearest=({x,z})=>Math.round(col(x))+w*Math.round(row(z))

const scene=new T.Scene()
const harbour=localHarbour(buildPort(scene,height),sheets.flatMap(s=>s.homes),gridFile)
assert.equal(scene.getObjectByName('Samil · wall'),undefined)
// Keep the original Vigo to Cíes LOD counts independent of the new
// southern districts. Test their hulls, tides and culling separately.
const southern=m=>m.boundingSphere?.center.z>9000
const visiblePort=()=>{
  let n=0
  scene.traverseVisible(mesh=>{if(mesh.isInstancedMesh&&!southern(mesh))n+=mesh.count})
  return n
}
// Toralla. Only the tower is needed at long range, but masts must
// meet the entire span before the forest and the road have been loaded.
{
  assert.equal(scene.getObjectByName('Toralla · wall'),undefined)
  for(const id of Object.keys(fleet)){
    const s=start(id)
    for(const watch of [torallaWatch,westWatch]){
      assert.equal(departureProblem(watch,id,height,1.2,portObstacles),'')
    }
    // The low mainland ramp crosses several empty cells in the 25 m DTM.
    // Preserve the contact there as well, even before the LOD is requested.
    for(let v=-227;v<270;v+=.5){
      const centre=onSpan(0,v)
      assert.equal(contact({...s,...centre,heading:30},()=>0,portObstacles),'Colisión')
    }
    for(let v=-130;v<130;v++){
      const centre=onSpan(0,v)
      assert.equal(contact({...s,...centre,heading:30},height,portObstacles),'Colisión')
      if(v%5)continue
      assert.match(departureProblem(centre,id,height,0,portObstacles),/Toralla/)
      for(const u of [-34,-12,12,34]){
        const lateral=onSpan(u,v)
        if(height(lateral.x,lateral.z)===0){
          assert.notEqual(contact({...s,...lateral,heading:30},height,portObstacles),'Colisión')
        }
      }
    }
  }
}
const all=visiblePort()
const positions=structuredClone(portObstacles)
const elevations=[]
scene.traverse(node=>{if(node.isInstancedMesh)elevations.push(node)})
harbour.update(150,-60,false,1.2)
const moving=elevations.filter(m=>m.position.y===1.2)
// The browser streams the models by camera. Node sees the berth records
// and the two groups that carry their transforms, even before a GLB loads.
const moored=scene.getObjectByName('Barcos amarrados')
assert.ok(moored?.isGroup)
const [afloat,ashore]=moored.children,camera=new T.PerspectiveCamera()
function checkFleet(x,z,level){
  camera.position.set(x,2+level,z)
  harbour.moored.update(camera,level)
  assert.equal(afloat.position.y,level)
  assert.equal(ashore.position.y,0)
}
checkFleet(150,-60,1.2)
const hulls=harbour.moored.boats.filter(b=>!b.dry)
assert.ok(hulls.length&&hulls.every(b=>b.y===0&&b.length>0))
const berths=[]
for(const {x,z} of hulls){
  if(!(x>=0&&x<=660)&&!(x>=-4800&&x<=-4400&&z>=-2000&&z<=-1500))continue
  assert.equal(height(x,z),0,'Amarre sobre tierra')
  assert.ok(positions.some(p=>Math.hypot(x-p.x,z-p.z)<=p.radius+1.35),'Casco sin colisión')
  assert.equal(contact({...start(),x,z},height,positions),'Colisión')
  assert.ok(!berths.some(p=>Math.hypot(x-p.x,z-p.z)<3.3),'Amarre duplicado')
  berths.push({x,z})
}
const vigoBerths=berths.filter(p=>p.x>0).length
assert.ok(vigoBerths>0&&berths.length>vigoBerths)
console.log('Amarres con flotación y contacto · Vigo',vigoBerths,'· Cangas',berths.length-vigoBerths)
for(const side of [-1,1])for(let z=-44;z<=44;z+=2){
  const angle=Math.atan2(180,5)+Math.PI/2
  const x=1435.73+side*11*Math.cos(angle)+z*Math.sin(angle)
  const south=-502.56-side*11*Math.sin(angle)+z*Math.cos(angle)
  assert.equal(height(x,south),0,'Costado de Guixar sobre tierra')
  assert.equal(contact({...start(),x,z:south},height,positions),'Colisión','Falta contacto en el carguero')
}
assert.ok(moving.some(m=>m.name==='Puerto · box'))
assert.ok(elevations.some(m=>m.name==='Puerto · box'&&m.position.y===0))
assert.ok(elevations.filter(m=>m.name==='Puerto · rock').every(m=>m.position.y===0))
assert.deepEqual(portObstacles,positions)
harbour.update(150,-60,false,0)
checkFleet(150,-60,0)
assert.ok(elevations.every(m=>m.position.y===0))
console.log('Marea manual ·',moving.length,'lotes flotantes de',elevations.length,'sin mover obstáculos')
harbour.update(-16200,3840,false)
const distant=visiblePort()
assert.ok(distant<all&&distant>0)
harbour.update(-16200,3840,true)
assert.ok(visiblePort()>distant)
// The new Cíes breakwater has its own rock batch, beyond even the
// binocular detail range from Vigo. Check both directions independently.
// Keep Panxón out of Baiona's count. The visible floating fittings on the
// pontoons exercise near/far switching without assuming a loaded hull mesh.
const slips=hulls.filter(b=>b.x< -9000&&b.z>13000)
assert.ok(slips.length>=24,'Faltan barcos en Baiona')
const pedestals=elevations.filter(m=>southern(m)&&m.name==='Puerto · pedestal')
assert.ok(pedestals.length&&pedestals.every(m=>moving.includes(m)&&!m.visible))
const pinta=scene.getObjectByName('La Pinta · Baiona')
assert.ok(pinta&&!pinta.visible)
const balconies=elevations.filter(m=>!southern(m)&&m.name==='Puerto · balcony')
const fittings=elevations.filter(m=>!southern(m)&&m.name==='Puerto · fitting')
const quayGear=fittings.filter(m=>!moving.includes(m))
assert.ok(fittings.length>1&&fittings.every(m=>!m.visible))
assert.ok(quayGear.some(m=>m.boundingSphere.center.x>1400))
assert.ok(quayGear.every(m=>{
  const {x,z}=m.boundingSphere.center
  return m.position.y===0&&(x>1400||Math.hypot(x+5950,z-5520)<150) // Guixar and Canido
}))
assert.ok(fittings.filter(m=>moving.includes(m)).length>1)
const pontoonGear=elevations.filter(m=>!southern(m)&&['Puerto · cleat','Puerto · pedestal'].includes(m.name))
const aldan=elevations.filter(m=>m.name.startsWith('Aldán · '))
const jettyRail=scene.getObjectByName('Torre de Toralla · balcony')
const hiddenGear=()=>[...fittings,...pontoonGear,...aldan,jettyRail].reduce((n,m)=>n+(m.visible?0:m.count),0)
assert.ok(balconies.length>0&&balconies.every(m=>!m.visible))
const lagoonRocks=[],armour=[]
scene.traverse(node=>{
  if(node.isInstancedMesh&&node.name==='Puerto · rock'&&node.boundingSphere.center.x< -13000)lagoonRocks.push(node)
  if(node.isInstancedMesh&&node.name==='Puerto · rubble')armour.push(node)
})
assert.ok(lagoonRocks.length>0)
harbour.update(150,-60,true)
assert.ok(lagoonRocks.every(mesh=>!mesh.visible))
const detailsCangas=balconies.filter(m=>m.boundingSphere.center.x< -3800)
const detailsVigo=balconies.filter(m=>m.boundingSphere.center.x>=-3800)
const ramps=scene.getObjectByName('Cangas · pasarelas articuladas')
assert.ok(detailsVigo.length&&detailsVigo.every(m=>m.visible))
assert.ok(detailsCangas.length&&detailsCangas.every(m=>!m.visible))
assert.ok(ramps&&!ramps.visible)
assert.ok(armour.length>0&&armour.every(mesh=>!mesh.visible))
assert.ok(fittings.some(m=>m.visible)&&fittings.every(m=>!m.visible||m.boundingSphere.center.x>0))
assert.ok(pontoonGear.some(m=>m.visible)&&pontoonGear.every(m=>!m.visible||m.boundingSphere.center.x>0))
assert.ok(aldan.length&&aldan.every(m=>m.visible===(m.name==='Aldán · box')))
assert.ok(jettyRail&&!jettyRail.visible)
const museum=elevations.filter(m=>m.name.startsWith('Alcabre · '))
const railings=museum.filter(m=>m.name==='Alcabre · rubble'||m.name==='Alcabre · balcony')
assert.ok(railings.length>=2&&railings.every(m=>!m.visible))
assert.ok(museum.length>railings.length&&museum.every(m=>m.visible||railings.includes(m)))
assert.equal(visiblePort()+hiddenGear()+[...railings,...lagoonRocks,...armour,...detailsCangas,ramps].reduce((n,mesh)=>n+mesh.count,0),all)
harbour.update(-4380,-1730,false,1.2)
assert.ok(armour.every(m=>m.visible&&m.position.y===0))
assert.ok(ramps.visible&&detailsCangas.every(m=>m.visible))
assert.ok(detailsVigo.every(m=>!m.visible))
harbour.update(-4490,-1905,false,1.2)
assert.ok(fittings.some(m=>m.visible)&&fittings.every(m=>!m.visible||m.boundingSphere.center.x< -4000&&m.position.y===1.2))
harbour.update(-14972,2072,false)
assert.ok(lagoonRocks.every(mesh=>mesh.visible))
// Magnification reaches the closest workshop shutters (3.1 km to
// the bounding sphere), but not the fish market or city balconies.
const yardsOnly=detailsVigo.filter(m=>m.boundingSphere.center.x< -1200)
const city=detailsVigo.filter(m=>!yardsOnly.includes(m))
assert.ok(yardsOnly.length>0&&city.length>0)
harbour.update(-4600,0,false)
assert.ok(detailsVigo.every(m=>!m.visible))
harbour.update(-4600,0,true)
assert.ok(yardsOnly.every(m=>m.visible)&&city.every(m=>!m.visible))
assert.ok(ramps.visible&&detailsCangas.every(m=>m.visible))
assert.ok(fittings.every(m=>!m.visible))
assert.ok(pontoonGear.every(m=>!m.visible)&&!jettyRail.visible)
assert.ok(aldan.every(m=>m.visible===/ · (box|boards|pile|wall|pane)$/.test(m.name)))
assert.ok(museum.every(m=>m.visible))
// From here the binoculars reach the silhouette of Toralla. Count
// only the expected new groups on top of the original Vigo frame.
// The residential roofs now belong to the streamed house tiles.
const profile=['tree','wall','box'].map(k=>scene.getObjectByName('Toralla · '+k))
assert.ok(profile.every(m=>m?.visible))
assert.ok(scene.getObjectByName('Torre de Toralla · gallery')?.visible)
assert.equal(visiblePort()+hiddenGear()+city.reduce((n,m)=>n+m.count,0),all+profile.reduce((n,m)=>n+m.count,0))
harbour.update(150,-60,false)
assert.ok(balconies.some(m=>m.visible)&&balconies.some(m=>!m.visible))
assert.deepEqual(portObstacles,positions)
console.log('Puerto desde el Atlántico',distant,'instancias de',all)
harbour.update(-9562,13668,false,1.2)
checkFleet(-9562,13668,1.2)
assert.ok(pinta.visible&&pinta.position.y===1.2)
assert.ok(pedestals.every(m=>m.visible&&m.position.y===1.2))
assert.equal(contact({...start(),x:pinta.position.x,z:pinta.position.z},height,portObstacles),'Colisión')
for(const {x,z} of slips){
  assert.equal(height(x,z),0,'Barco de Baiona en tierra')
  assert.equal(contact({...start(),x,z},height,portObstacles),'Colisión')
}
harbour.update(150,-60,false)
checkFleet(150,-60,0)
assert.ok(!pinta.visible&&pedestals.every(m=>!m.visible&&m.position.y===0))
console.log('Baiona ·',slips.length,'amarres con contacto, La Pinta y detalle de los pantalanes')
const portCount=portObstacles.length

// Bouzas. No terrain wedge under the berth and no invisible line before
// reaching the car carrier. The chart and the narrow phase share outlines.
{
  const nearby=portObstacles.filter(o=>Math.hypot(o.x-terminal.x,o.z-terminal.z)<460)
  const shapes=[...footprints(nearby)]
  const pads=shapes.filter(o=>o.radius<2)
  assert.equal(pads.length,47)
  assert.equal(shapes.length,49)
  const heading=270-terminal.angle*180/Math.PI
  for(const id of Object.keys(fleet)){
    const s={...start(id),heading}
    assert.equal(departureProblem(bouzasWatch,id,height,1.2,portObstacles),'')
    assert.ok(departureProblem(carrier,id,height,0,nearby))
    for(let u=-457;u<=457;u++){
      assert.equal(contact({...s,...bouzasPoint(u,-41)},height,nearby),'')
    }
    for(let u=-137;u<=-53;u++){
      assert.equal(contact({...s,...bouzasPoint(u,-36)},height,nearby),'')
      assert.equal(contact({...s,...bouzasPoint(u,-33)},height,nearby),'Colisión')
    }
  }
  for(const pad of pads){
    const touch={...start('ilca'),x:pad.x,z:pad.z,heading}
    assert.equal(contact(touch,height,nearby),'Colisión')
  }
  const lines=scene.getObjectByName('Bouzas · largos y esprines')
  const vessel=scene.getObjectByName('Bouzas · carrier')
  const cable=lines.geometry.attributes.position
  const count=cable.count/fairleads.length
  for(const level of [0,.44,1.2,0]){
    harbour.update(bouzasWatch.x,bouzasWatch.z,true,level)
    assert.ok(lines.visible&&vessel.visible&&vessel.position.y===level)
    for(let j=0;j<fairleads.length;j++){
      assert.ok(Math.abs(cable.getY(j*count)-9.5-level)<1e-5)
      assert.ok(Math.abs(cable.getY((j+1)*count-6)-terminal.top-.6)<1e-5)
    }
  }
  harbour.update(150,-60,false)
  assert.ok(!lines.visible)
  assert.deepEqual(positions,portObstacles)
  console.log('Bouzas · 47 defensas, costado del portacoches y cinco amarras a tres niveles')
}

// Bridge, two arms of the western landing and the eastern and northern quays.
{
  const islands=portObstacles.filter(p=>Math.hypot(p.x-footbridge.x,p.z-footbridge.z)<250)
  const sites=Array.from(footprints(islands))
  assert.equal(sites.length,5)
  assert.ok(sites.every(p=>p.polygon))
  for(const id of Object.keys(fleet)){
    assert.equal(departureProblem(islesWatch,id,height,1.2,portObstacles),'')
    for(const p of sites){
      assert.equal(contact({...start(id),x:p.x,z:p.z},height,portObstacles),'Colisión')
      for(const level of [0,1.2])assert.ok(departureProblem(p,id,height,level,portObstacles))
    }
  }
  const arcade=()=>scene.getObjectByName('Puerto · arcade')
  assert.ok(!arcade())
  harbour.update(islesWatch.x,islesWatch.z,false,1.2)
  const original=arcade()
  assert.ok(original?.visible&&original.count===1)
  // Magnifying the view may also stream new raft sectors.
  const portBatches=()=>original.parent.children.filter(m=>m.name.startsWith('Puerto · ')).length
  const batches=portBatches()
  harbour.update(150,-60,true)
  assert.ok(!original.visible)
  harbour.update(islesWatch.x,islesWatch.z,true)
  assert.ok(arcade()===original&&original.visible)
  assert.equal(portBatches(),batches)
  assert.equal(portObstacles.length,portCount)
  harbour.update(150,-60,false)
}
// Alcabre. The east face is solid even at high water. The other side
// is a sloping breakwater. Probe both with the longitudinal axis parallel.
{
  harbour.update(museumWatch.x,museumWatch.z,false)
  assert.ok(museum.every(m=>m.visible))
  const contacts=new Set(portObstacles.filter(o=>Math.hypot(o.x+3374,o.z-2088)<110).map(o=>o.hull))
  assert.equal(contacts.size,2)
  for(const id of Object.keys(fleet)){
    assert.equal(departureProblem(museumWatch,id,height,1.2,portObstacles),'')
    const hit=(u,v)=>contact({...start(id),...alongMuseum(u,v),heading:45},height,portObstacles)
    for(let u=32;u<=115;u+=.5){
      assert.equal(hit(u,17),'Colisión')
      assert.equal(hit(u,24),'')
      assert.equal(hit(u,-8),'Encallado')
    }
    for(let u=130;u<=146;u+=.5){
      assert.equal(hit(u,23.5),'Colisión')
      assert.equal(hit(u,31),'')
    }
  }
  harbour.update(150,-60,false)
  assert.equal(portObstacles.length,portCount)
  console.log('Alcabre · contacto de muro, escollera y ensanche del faro')
}
{
  harbour.update(torallaWatch.x,torallaWatch.z,false)
  const district=[]
  scene.traverse(m=>{if(m.name.startsWith('Toralla · ')||m.name.startsWith('Torre de Toralla · '))district.push(m)})
  assert.ok(district.length<=13&&district.length>=8)
  assert.ok(district.every(m=>m.visible&&m.isInstancedMesh))
  const triangles=district.reduce((n,m)=>n+m.count*(m.geometry.index??m.geometry.attributes.position).count/3,0)
  assert.ok(triangles<32000)
  harbour.update(samilWatch.x,samilWatch.z,false)
  for(const m of profile)assert.ok(m.visible,'Perfil ausente desde Samil · '+m.name)
  assert.equal(scene.getObjectByName('Toralla · balcony').visible,false)
  harbour.update(150,-60,false)
  assert.ok(district.every(m=>m.visible===(m.name.startsWith('Torre de Toralla · ')&&m!==jettyRail)))
  harbour.update(westWatch.x,westWatch.z,true,1.2)
  assert.ok(district.every(m=>m.visible&&m.position.y===0))
  assert.equal(portObstacles.length,portCount)
  harbour.update(150,-60,false)
  console.log('Toralla ·',district.length,'lotes y',triangles,'triángulos con la torre')
}
// Samil. A visit can also be triggered by approaching from Alcabre.
// Its boardwalk stays on shore, without adding hidden contacts at sea.
{
  harbour.update(samilWatch.x,samilWatch.z,false,1.2)
  const district=[]
  scene.traverse(m=>{if(m.name.startsWith('Samil · '))district.push(m)})
  assert.ok(district.length>=6&&district.length<=12)
  // The Lagares bank has its own rock batch, beyond the beach view.
  const rocks=scene.getObjectByName('Samil · rock')
  assert.ok(rocks?.count&&!rocks.visible)
  assert.ok(district.every(m=>m.isInstancedMesh&&m.visible===(m!==rocks)&&m.position.y===0))
  const tris=m=>m.count*(m.geometry.index??m.geometry.attributes.position).count/3
  const triangles=district.reduce((n,m)=>n+tris(m),0)
  assert.ok(triangles-tris(rocks)<35000&&tris(rocks)<13000)
  for(const id of Object.keys(fleet)){
    assert.equal(departureProblem(samilWatch,id,height,1.2,portObstacles),'')
    const s=start(id)
    for(let z=3216;z<=4336;z+=8){
      const x=sandEdge(z)
      assert.equal(contact({...s,x:x-60,z,heading:90},height,portObstacles),'')
      assert.equal(contact({...s,x:x+2,z,heading:90},height,portObstacles),'Encallado')
    }
  }
  harbour.update(150,-60,true)
  assert.ok(district.every(m=>!m.visible))
  harbour.update(samilWatch.x,samilWatch.z,true)
  assert.ok(district.every(m=>m.visible))
  let count=0
  scene.traverse(m=>{if(m.name.startsWith('Samil · '))count++})
  assert.equal(count,district.length)
  assert.equal(portObstacles.length,portCount)
  harbour.update(150,-60,false)
  console.log('Samil ·',count,'lotes y',triangles,'triángulos en tierra')
}
{
  harbour.update(vaoWatch.x,vaoWatch.z,true,1.2)
  const local=[]
  scene.traverse(m=>{if(m.name.startsWith('O Vao · '))local.push(m)})
  assert.deepEqual(local.map(m=>m.name.split(' · ')[1]).sort(),['balcony','box','grass','pane','tree'])
  assert.ok(local.every(m=>m.visible&&m.isInstancedMesh&&m.position.y===0))
  const grass=scene.getObjectByName('O Vao · grass')
  assert.ok(grass.count>200)
  const triangles=local.reduce((n,m)=>n+m.count*(m.geometry.index??m.geometry.attributes.position).count/3,0)
  assert.ok(triangles<36000)
  for(const id of Object.keys(fleet)){
    assert.equal(departureProblem(vaoWatch,id,height,1.2,portObstacles),'')
    const s=start(id)
    for(let x=-5536;x<=-5120;x+=4){
      const z=vaoEdge(x)
      assert.equal(contact({...s,x,z:z-75,heading:180},height,portObstacles),'')
      assert.equal(contact({...s,x,z:z+2,heading:180},height,portObstacles),'Encallado')
    }
  }
  harbour.update(vaoWatch.x,vaoWatch.z,false)
  assert.ok(!grass.visible)
  harbour.update(150,-60,true)
  assert.ok(local.every(m=>!m.visible))
  harbour.update(vaoWatch.x,vaoWatch.z,true)
  assert.ok(local.every(m=>m.visible))
  assert.equal(portObstacles.length,portCount)
  harbour.update(150,-60,false)
  console.log('O Vao ·',local.length,'lotes y',triangles,'triángulos con vegetación de duna')
}
{
  const {tiles,buildings}=await harbour.checkHomes()
  assert.ok(tiles>=35&&buildings>=111234,'Faltan casas o paradas de la travesía')
  // Mostrar el caserío en la escena real, además de comprobar los archivos.
  for(const [place,x,z] of [['Vigo',150,-60],['Cangas',-4380,-1730]]){
    for(let i=0;i<12;i++)harbour.update(x,z,false)
    const visible=scene.children.filter(o=>o.name==='Casas · Xunta'&&o.visible)
    const triangles=visible.reduce((sum,o)=>sum+o.geometry.drawRange.count/3,0)
    assert.ok(visible.length&&triangles>0&&Number.isFinite(triangles),place+' sin caserío')
    console.log(place,'·',visible.length,'celdas de casas ·',triangles,'triángulos')
  }
  console.log('Casas de la Xunta ·',tiles,'teselas ·',buildings,'registros')
}
for(let i=0;i<=32;i++){
  const p=causewayPoint(i/32)
  assert.ok(portObstacles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<=o.radius+1.35),'Hueco en la defensa del Lago')
}
for(let u=-260;u<=260;u+=.5){
  const p=onQuay(u,0)
  assert.equal(height(p.x,p.z),0)
  assert.ok(portObstacles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<o.radius+1.35),'Hueco del muelle en '+u)
}
for(const site of ['Marina · Vigo','Trasatlánticos · Vigo']){
  const p=starts.find(s=>s.name===site)
  assert.equal(contact({...start(),...p},height,portObstacles),'',site)
}
// Test the swept hull at the breakwater heads and on both sides of
// the entrance. A clear interpolated centreline alone is insufficient.
let wallChecks=0,entryChecks=0
function sampleLine(points,test){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const dx=b.x-a.x,dz=b.z-a.z
    const steps=Math.ceil(Math.hypot(dx,dz)*2)
    for(let j=0;j<=steps;j++){
      test({x:a.x+j*dx/steps,z:a.z+j*dz/steps,heading:Math.atan2(dx,-dz)*180/Math.PI})
    }
  }
}
const assertProtected=p=>{
  assert.ok(portObstacles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<=o.radius+1.35),'Falta contacto en '+[p.x,p.z])
  wallChecks++
}
sampleLine([apronPoint(-77,0),apronPoint(77,0),apronPoint(77,18)],assertProtected)
sampleLine([promenade.start,promenade.end],assertProtected)
sampleLine(innerArm,assertProtected)
sampleLine([outerArm,{x:outerArm.endX,z:outerArm.endZ}],assertProtected)
sampleLine([onQuay(278,0),onQuay(278,56)],assertProtected)
// O Berbés and the shipyards. Sample each industrial footprint and
// the face of the quay with the narrowest player hull. Keep the
// channel where the old misplaced platform used to sit navigable.
const localPort=nearbyObstacles(portObstacles,portObstacles.length)
let roofsChecked=0,edgeChecks=0,laneChecks=0
for(const plot of [...marketHalls,...workshops]){
  for(let u=-plot.w/2;u<=plot.w/2;u+=.5)for(let v=-plot.d/2;v<=plot.d/2;v+=.5){
    const p=fromFrame(plot,u,v)
    assert.ok(height(p.x,p.z)>0,'Nave sobre el agua en '+[p.x,p.z])
    roofsChecked++
  }
}
for(let u=-368;u<=368;u+=.5){
  const p=fromFrame(fishApron,u,-57.5)
  assert.equal(height(p.x,p.z),0,'El terreno oculta la pared en '+u)
  assert.ok(localPort(p).some(o=>Math.hypot(p.x-o.x,p.z-o.z)<=o.radius+fleet.ilca.radius),'Hueco en la lonja '+u)
  edgeChecks++
}
for(const sign of [-1,1])for(let v=-57.5;v<=57.5;v+=.5){
  const p=fromFrame(fishApron,368*sign,v)
  assert.ok(height(p.x,p.z)>0||localPort(p).some(o=>Math.hypot(p.x-o.x,p.z-o.z)<=o.radius+fleet.ilca.radius))
}
for(const [frame,span,v] of [[{x:-1510,z:922,angle:.39},246,37],[fishApron,368,-90],[yards,240,-61]]){
  sampleLine([fromFrame(frame,-span,v),fromFrame(frame,span,v)],p=>{
    assert.equal(contact({...p,boat:'oceanis'},height,localPort(p)),'','Canal cerrado en '+[p.x,p.z])
    laneChecks++
  })
}
console.log('O Berbés ·',roofsChecked,'puntos en tierra,',edgeChecks,'en el cantil y',laneChecks,'en las vías de agua')
const access=[{x:274,z:124},{x:342,z:151},{x:388,z:155},{x:420,z:170},{x:430,z:216}]
for(const path of [access,access.slice().reverse()]){
  sampleLine(path,p=>{
    assert.equal(contact({...start(),...p},height,portObstacles),'','Bocana cerrada en '+JSON.stringify(p))
    entryChecks++
  })
}
const nearHead={...start(),x:399.6,z:176,heading:270}
assert.equal(contact(nearHead,height,[]),'')
assert.equal(contact(nearHead,height,portObstacles),'Colisión')
console.log('Náutico ·',wallChecks,'muestras protegidas y',entryChecks,'posiciones del casco en ambos sentidos')
let outerChecks=0
for(const [i,leg] of dikeCangas.entries()){
  // The southern arm is attached to the shore for its first 53 m.
  for(let u=i?2:66;u<leg.length-2;u+=.5){
    const p=alongDike(i,u,5)
    assert.equal(height(p.x,p.z),0,'Relieve cubre la escollera '+JSON.stringify(p))
    assert.ok(portObstacles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<o.radius+1.35))
    const sea=alongDike(i,u,16)
    assert.equal(contact({...start(),...sea,heading:0},height,portObstacles),'','Paso por fuera de Cangas '+u)
    outerChecks++
  }
}
assert.ok(portObstacles.some(o=>o.x===cangasHead.x&&o.z===cangasHead.z&&o.radius>2.9))
assert.equal(contact({...start(),...cangasHead},height,portObstacles),'Colisión')
console.log('Cangas ·',outerChecks,'secciones de escollera y paso exterior')
let marketChecks=0
for(let v=-63;v<=63;v+=.5){
  const p=marketPoint(53,v)
  assert.equal(height(p.x,p.z),0,'Relieve sobre el cantil de la lonja '+v)
  assert.ok(portObstacles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<=o.radius+1.35))
  const q=marketPoint(63,v)
  for(const heading of [11,191])assert.equal(contact({...start(),...q,heading},height,portObstacles),'','Paso por la lonja '+v)
  marketChecks++
}
console.log('Lonja de Cangas ·',marketChecks,'secciones y paso en ambos sentidos')
const cove=starts.find(p=>p.name==='Nosa Señora · Cala')
assert.equal(contact({...start(),...cove},height,portObstacles),'')
for(let i=0;i<=40;i++){
  const p=pierPoint(i/40)
  assert.ok(portObstacles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<=o.radius+1.35),'Hueco en Carracido')
}
const bow={...start(),x:-14638,z:3351,heading:0}
assert.equal(contact(bow,height,[]),'','Proa fuera del agua')
assert.equal(contact(bow,height,portObstacles),'Colisión','Sin contacto en la cara de Carracido')
assert.equal(contact({...bow,z:3358},height,portObstacles),'','Carracido ocupa la ensenada')
const cliff=starts.find(p=>p.name==='Cantil · Oeste do Lago')
assert.equal(contact({...start(),...cliff},height,portObstacles),'')
const lagoon=starts.find(p=>p.name==='Lago dos Nenos · Oeste')
assert.equal(contact({...start(),...lagoon},height,portObstacles),'')
// West face of the landing, with all three hull centres in water.
const landing={...start(),x:-14127.6,z:1952,heading:90}
assert.equal(contact(landing,height,[]),'')
assert.equal(contact(landing,height,portObstacles),'Colisión','Peirao de Rodas sin envolvente')
assert.equal(contact({...landing,x:-14160,z:2010},height,portObstacles),'','Paso de Rodas obstruido')
for(const {x,z} of randeRafts){
  assert.equal(height(x,z),0,'Batea de Rande en tierra')
  assert.equal(contact({...start(),x,z},height,portObstacles),'Colisión','Batea de Rande sin colisión')
}
console.log('Bateas de Rande probadas en la carta de obstáculos',randeRafts.length)
assert.ok(portCount>0,'No hay obstáculos de puerto')
buildRande(scene,portObstacles)
assert.ok(portObstacles.length>portCount,'Faltan los soportes del puente')
const bridge=scene.getObjectByName('Rande · recreación aproximada')
assert.ok(bridge,'No hay referencia al centro del vano')
console.log('Discos estáticos',portCount,'de puerto y',portObstacles.length-portCount,'de Rande')

// Test the channel across both edges of the deck on the actual game grid.
let swept=0,edgeHits=0
const probe=new T.Vector3()
for(let u=-175;u<=175;u+=2.5)for(let v=-30;v<=30;v+=2.5){
  const {x,z}=bridge.localToWorld(probe.set(u,0,v))
  assert.ok(patches.some(p=>p.contains(x,z)),'Vano fuera del recorte')
  const reason=contact({...start(),x,z,heading:95},height,portObstacles)
  // Keep the dry patch near the north foundation in the actual game.
  // Reject obstructions in the central 300 m or on the south side.
  if(u>=-150){
    assert.equal(height(x,z),0,'El MDT05 obstruye la sección central')
    assert.equal(reason,'','Vano central obstruido')
    swept++
  }else if(reason){
    assert.equal(reason,'Encallado')
    edgeHits++
  }
}
assert.ok(edgeHits>0,'Se perdió el resalte del MDT en la base norte')
const ledge=bridge.localToWorld(probe.set(-175,0,-30))
assert.ok(height(ledge.x,ledge.z)>3)
assert.equal(contact({...start(),x:ledge.x,z:ledge.z,heading:95},height,portObstacles),'Encallado')
console.log('Resalte junto al apoyo norte',edgeHits,'contactos')
for(const u of [-200,200]){
  const {x,z}=bridge.localToWorld(probe.set(u,0,0))
  assert.equal(contact({...start(),x,z},height,portObstacles),'Colisión','Pilonos sin contacto')
}
console.log('Vano de Rande',swept,'muestras de paso en la malla fina y contacto con las dos bases')

// Moving traffic is not permanent land.
const withTraffic=portObstacles.slice()
const tide=manualTide(height)
const ferry=buildFerry(scene,height,withTraffic,tide.surface)
const cat=scene.getObjectByName('Vigo–Cangas · tráfico simulado')
const sternWash=scene.children.at(-1).geometry.attributes.position
ferry(77)
const beforeRise={y:cat.position.y,foam:sternWash.getY(5),discs:structuredClone(withTraffic.slice(-3))}
tide.set(1.2)
ferry(77)
assert.ok(Math.abs(cat.position.y-beforeRise.y-1.2)<1e-9)
assert.ok(Math.abs(sternWash.getY(5)-beforeRise.foam-1.2)<1e-5)
for(const chop of [0,.4,1.4]){
  ferry(77,true,chop)
  const [a,,b]=withTraffic.slice(-3)
  const dx=(b.x-a.x)*10/16,dz=(b.z-a.z)*10/16
  const y=sign=>tide.surface(cat.position.x+sign*dx,cat.position.z+sign*dz,77,chop)
  assert.ok(Math.abs(cat.position.y-(y(-1)+y(1))*.5)<1e-8)
  for(let i=0;i<sternWash.count;i++){
    const h=tide.surface(sternWash.getX(i),sternWash.getZ(i),77,chop)
    assert.ok(Math.abs(sternWash.getY(i)-h-.055)<.001)
  }
}
assert.deepEqual(withTraffic.slice(-3),beforeRise.discs)
tide.set(0)
ferry(0)
console.log('Discos móviles excluidos solo de la red estática',withTraffic.length-portObstacles.length)

// Free sailing adds moving vessels without changing the rehearsed tours.
{
  const fleetScene=new T.Scene(),all=portObstacles.slice()
  const move=buildFerry(fleetScene,height,all,tide.surface,true)
  const dynamic=all.slice(portObstacles.length)
  assert.equal(dynamic.length,18,'Dos ferris, dos patrulleras y dos veleros')
  move(0,true,1,true)
  for(const site of starts)for(const id of Object.keys(fleet)){
    assert.equal(contact(departureState(id,site),height,all),'',id+' · '+site.name)
  }
  // A clear spawn alone missed the collision 29 s after casting off at Vigo.
  // Exercise the live hull, wind, leeway and both ferries, without steering.
  const scan=nearbyObstacles(all,portObstacles.length)
  const launches=[starts[0],starts[11],starts[12],islesWatch,bouzasWatch,museumWatch,samilWatch,torallaWatch,westWatch,vaoWatch,coruxoWatch]
  for(const site of launches)for(const id of Object.keys(fleet))for(const auto of [false,true]){
    const s=departureState(id,site),input=defaults()
    const label=site.name+' · '+id+' · '+(auto?'Paseo':'manual')
    move(0,true,1,true)
    for(let tick=0;tick<120*60;tick++){
      if(auto)input.sheet=coach(s,input).sheet
      advance(s,input,1/60)
      move(s.time,false,1,true)
      const reason=contact(s,height,scan(s))
      if(reason)assert.fail(label+' · '+reason+' a los '+s.time+' s')
    }
    assert.ok(Math.hypot(s.x-site.x,s.z-site.z)>140,'Sin arrancada en '+label)
    if(site===starts[11])assert.ok(s.x>410&&s.z<68,'Fuera de la bocana en '+label)
  }
  move(0,true,1,true)
  console.log('Con tráfico ·',launches.length*Object.keys(fleet).length*2,'salidas sin timón durante 120 s')
  const calls=[{x:132,z:65},{x:-4447,z:-1817}]
  const closest=calls.map(()=>Infinity)
  const last=dynamic.map(({x,z})=>({x,z}))
  for(let t=0;t<=2400;t+=2){
    move(t,false)
    const cat=dynamic.at(-2)
    for(const [j,call] of calls.entries())
      closest[j]=Math.min(closest[j],Math.hypot(cat.x-call.x,cat.z-call.z))
    for(let i=1;i<dynamic.length;i+=3){
      const p=dynamic[i]
      assert.equal(height(p.x,p.z),0,'Tráfico fuera del agua '+[t,i,p.x,p.z])
      const yacht=i===10||i===13
      const gap=Math.hypot(p.x-last[i].x,p.z-last[i].z)
      if(t)assert.ok(gap<=(yacht?6.45:16.1)&&gap>2,'Salto o detención del tráfico '+[t,i,gap])
      last[i]={x:p.x,z:p.z}
      for(let j=1;j<i;j+=3){
        const q=dynamic[j]
        assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>26,'Tráfico sin separación en '+t)
      }
    }
  }
  assert.ok(closest.every(d=>d<5),'El ferri debe visitar ambos extremos del circuito interior')
  move(71,false)
  const contacts=structuredClone(dynamic)
  move(71,true)
  assert.deepEqual(dynamic,contacts)
  const names=['Guardia Civil','Aduanas','Cangas–Vigo','Velero rojo','Velero azul']
  const crew=names.map(name=>fleetScene.getObjectByName(name+' · tráfico simulado'))
  assert.ok(crew.every(o=>o?.visible))
  const trails=fleetScene.children.filter(o=>o.name==='Estela · Vigo–Cangas')
  assert.equal(trails.length,2)
  assert.ok(trails.every(o=>o.visible))
  for(const o of trails){
    const {position,uv,color}=o.geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    assert.equal(uv.count,position.count)
    assert.ok(color.getW(0)>.4)
    assert.equal(color.getW(position.count-1),0)
  }
  assert.notEqual(trails[0].geometry,trails[1].geometry)
  const passenger=fleetScene.getObjectByName('Vigo–Cangas · tráfico simulado')
  assert.equal(passenger.children.length,1)
  assert.equal(passenger.children[0].geometry,crew[2].children[0].geometry)
  const bounds=new T.Box3().setFromBufferAttribute(passenger.children[0].geometry.attributes.position)
  assert.ok(bounds.max.z-bounds.min.z<=26&&bounds.max.x-bounds.min.x<9)
  move(0,true,1,false)
  assert.ok(crew.every(o=>!o.visible))
  assert.equal(trails.filter(o=>o.visible).length,1)
  assert.ok(dynamic.slice(0,-3).every(o=>o.x===1e6))
  move(-1)
  assert.ok(trails.every(o=>!o.visible))
  assert.ok(dynamic.every(o=>o.x===1e6))
  console.log('Tráfico libre · 6 embarcaciones,',Object.keys(fleet).length*starts.length,'salidas y modo escuela sin tráfico')
}

// Keep a one-cell water ring around every accepted node. For a cardinal
// 32 m edge, every point lies within 16 m of an endpoint. Even the corners
// of its adjacent triangles are checked by the ring. Keep a radius of 4 m
// for the hull (2.6 + 1.35 m in navigation.ts), including at turns.
const clear=new Uint8Array(count)
for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const k=j*w+i
  if(!land[k]&&!land[k-1]&&!land[k+1]&&!land[k-w]&&!land[k+w]&&
    !land[k-w-1]&&!land[k-w+1]&&!land[k+w-1]&&!land[k+w+1])clear[k]=1
}
// Include dry fine vertices in the clearance ring of the coarse graph.
for(const p of patches){
  for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
    if(p.surface[j*p.width+i]<=0)continue
    const u=col(p.x0+i*p.step),v=row(p.z0+j*p.step)
    for(let a=Math.ceil(u-1);a<=u+1;a++)for(let b=Math.ceil(v-1);b<=v+1;b++)clear[b*w+a]=0
  }
}
// A waypoint can be up to half a cell diagonal away from its grid node.
// Inflate every disc to protect that complete connector as well as each edge.
const margin=4+step/Math.SQRT2
for(const {x,z,radius} of portObstacles){
  const r=radius+margin
  assert.ok(Number.isFinite(x+z+r)&&radius>0)
  for(let j=Math.max(0,Math.ceil(row(z-r)));j<=Math.min(h-1,row(z+r));j++){
    for(let i=Math.max(0,Math.ceil(col(x-r)));i<=Math.min(w-1,col(x+r));i++){
      if((x0+i*step-x)**2+(z0+j*step-z)**2<=r*r)clear[j*w+i]=0
    }
  }
}

const queue=new Int32Array(count),distance=new Int32Array(count)
function passage(from,to){
  distance.fill(-1)
  let head=0,tail=0
  distance[from]=0
  queue[tail++]=from
  while(head<tail){
    const p=queue[head++]
    if(p===to)return distance[p]
    for(const q of [p-w,p+w,p-1,p+1]){
      if(clear[q]&&distance[q]===-1){
        distance[q]=distance[p]+1
        queue[tail++]=q
      }
    }
  }
  return -1
}

function anchor(name){
  const p=starts.find(s=>s.name===name)
  assert.ok(p,'Falta la salida '+name)
  assert.equal(height(p.x,p.z),0,'Salida en tierra o fuera del mapa '+name)
  return {name,k:nearest(p)}
}
const center=bridge.position
assert.equal(height(center.x,center.z),0,'Centro del vano bloqueado por el relieve')
const west=Math.floor(col(center.x))+w*Math.round(row(center.z))
const east=west+1
// Cross the exact span centre between its two adjacent water nodes.
for(const [k,sign] of [[east,-1],[west,1]]){
  const node=new T.Vector3(x0+(k%w)*step,0,z0+Math.floor(k/w)*step)
  const local=bridge.worldToLocal(node)
  // Only the nearest node is necessarily within half a diagonal. The
  // other may be a full column away on the same nearest row.
  const limit=k===nearest(center)?step/Math.SQRT2:Math.hypot(step,step/2)
  assert.ok(local.z*sign>0 && local.length()<=limit,'Cruce del vano fuera de tolerancia')
}
const route=[anchor('San Simón'),{name:'Vano este',k:east},{name:'Vano oeste',k:west},
  anchor('Puente de Rande'),anchor('Vigo · Náutico'),anchor('Cangas'),anchor('Cíes · Rodas'),
  anchor('Monteferro'),anchor('Baiona · Monterreal'),anchor('Baiona · La Pinta'),anchor('Vigo · Náutico'),
  anchor(bouzasWatch.name),anchor(museumWatch.name),anchor(samilWatch.name),anchor(coruxoWatch.name),anchor(vaoWatch.name),anchor(torallaWatch.name),anchor(westWatch.name),anchor('Monteferro')]
for(const {k,name} of route)assert.ok(clear[k],'Punto de paso bloqueado '+name)
for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],steps=passage(a.k,b.k)
  assert.ok(steps>0,'Sin conexión entre '+a.name+' y '+b.name)
  if(i===2)assert.equal(steps,1,'El cruce debe ser directo')
  console.log(a.name+' → '+b.name,steps,'pasos de',step,'m')
}
console.log('Conectividad teórica del juego. Sin validar maniobras, tráfico, gálibo ni profundidades.')

// Independent of the graph above: steer a single hull continuously in Paseo.
// Nominal courses 221°–275°. A constant, simulated 12 kn from 345° keeps
// every leg outside the no-go zone, with the game's original heading and speed.
const pilot=createGuide()
for(const id of Object.keys(fleet))for(const site of starts){
  assert.equal(contact(departureState(id,site),height,portObstacles),'',id+' · '+site.name)
}
console.log('Salidas de flota verificadas',Object.keys(fleet).length*starts.length)
const boat={...start(),x:departure.x,z:departure.z}
const input={...defaults(),...breeze}
const mobile=withTraffic.slice(portObstacles.length)
assert.equal(mobile.length,3,'El ferry debe circular en la travesía de control')
assert.equal(gates[0].x,center.x)
assert.equal(gates[0].z,center.z)
let ticks=0,travelled=0,nearby=[]
const local=new T.Vector3()
function spanPosition(){
  return bridge.worldToLocal(local.set(boat.x,0,boat.z))
}
assert.ok(spanPosition().z<0,'La salida debe quedar al este del puente')
let crossed=false
assert.equal(contact(boat,height,withTraffic),'','Contacto en la salida')
for(const goal of gates){
  const range=()=>Math.hypot(goal.x-boat.x,goal.z-boat.z)
  while(range()>5){
    assert.ok(ticks<3*3600*60,'Más de tres horas simuladas antes de '+goal.name)
    // Refresh only static candidates every second. At the 8 kn speed cap
    // the boat moves <4.2 m in that interval, plus <4 m of hull. Include
    // every mobile disc by reference and move it before each contact test.
    if(ticks%60===0){
      nearby=portObstacles.filter(o=>Math.abs(boat.x-o.x)<o.radius+16 &&
        Math.abs(boat.z-o.z)<o.radius+16).concat(mobile)
    }
    pilot.steer(boat,input,mobile)
    advance(boat,input,1/60)
    pilot.check(boat)
    ticks++
    assert.ok(boat.speed>=0 && boat.speed<=8*knot && Number.isFinite(boat.x+boat.z))
    travelled+=boat.speed/60
    ferry(boat.time,false)
    const reason=contact(boat,height,nearby)
    if(reason)assert.fail(reason+' hacia '+goal.name+' en '+boat.x+', '+boat.z+' a '+boat.time+' s')
    if(!crossed && spanPosition().z>=0){
      assert.ok(Math.abs(local.x)<20,'Paso fuera del centro del vano')
      crossed=true
    }
  }
  console.log(goal.name,'· distancia restante',range().toFixed(2),'m ·',boat.time.toFixed(1),'s simulados')
}
assert.ok(pilot.done,'El piloto no ha llegado al destino')
assert.ok(crossed,'No se atravesó el vano')
console.log('Pilotaje automático a 60 Hz ·',ticks,'pasos ·',(travelled/1852).toFixed(2),
  'millas ·',mobile.length,'discos móviles · sin contactos')
console.log('Ensayo de física del juego, sin jugador, renderizado, validación de gálibo ni batimetría.')

// From both Vigo departure states, traverse the bridge twice without
// resetting the clock, the hull or the moving ferry on arrival in San Simón.
function roundTrip(s,originName){
  const nearby=nearbyObstacles(withTraffic,portObstacles.length)
  const origin={...s}
  let guide=originName?beyondVigo(s):createGuide(inlet)
  assert.deepEqual(s,origin)
  const c={...defaults(),...guide.tour.wind}
  let n=0,total=0,passes=0
  for(const direction of [-1,1]){
    if(direction===1){
      const arrival={...s}
      guide=beyondSimon(s)
      Object.assign(c,guide.tour.wind)
      assert.deepEqual(s,arrival)
    }
    let passed=false
    while(!guide.done){
      guide.steer(s,c,mobile)
      advance(s,c,1/60)
      n++
      ferry(s.time,false)
      total+=s.speed/60
      const issue=contact(s,height,nearby(s))
      if(issue||n>700000)assert.fail((issue||'Demora')+' hacia '+guide.target.name+' en '+[s.x,s.z,s.time])
      if(!passed&&Math.hypot(s.x-center.x,s.z-center.z)<100){
        bridge.worldToLocal(local.set(s.x,0,s.z))
        if(local.z*direction>=0){
          assert.ok(Math.abs(local.x)<20,'Fuera del centro de Rande')
          passed=true
          passes++
        }
      }
      guide.check(s)
    }
    assert.ok(passed)
  }
  assert.equal(passes,2)
  assert.equal(beyondRodas(s).tour,atlantic)
  assert.ok(Math.abs(s.time-origin.time-n/60)<.00001)
  console.log('Rande en ambos sentidos',originName||'desde Vigo',n,'pasos',(total/1852).toFixed(3),'M hasta Rodas')
}
roundTrip({...start(),x:inlet.start.x,z:inlet.start.z},false)

// Use the same pilot, terrain, fixed obstacles and moving ferry as in Paseo.
// The UI uses the J/80. Also exercise these tracks with the entire fleet.
// A stop advances the waypoint index, never the boat, wind or ferry clock.
function baionaCircuit(tour,s,origin='directo'){
  const before={...s},pilot=continueAt(s,tour)
  const c={...defaults(),...tour.wind},nearby=nearbyObstacles(withTraffic,portObstacles.length)
  const label=tour.start.name+' ⇄ Baiona · '+s.boat+' · '+origin
  assert.deepEqual(s,before)
  const distance=remainingTour(tour.start,tour.legs)
  let n=0,total=0,stops=0
  while(!pilot.done){
    const {x,z}=s
    pilot.steer(s,c,mobile)
    advance(s,c,1/60)
    ferry(s.time,false,s.chop,undefined,c)
    const issue=contact(s,height,nearby(s))
    if(issue||++n>1200000)assert.fail(label+' · '+(issue||'Demora')+' hacia '+pilot.target.name+' en '+[s.x,s.z,s.time])
    total+=Math.hypot(s.x-x,s.z-z)
    const reached=pilot.check(s)
    if(reached?.stop){
      stops++
      assert.equal(reached.name,'Baiona · Monterreal')
      assert.ok(!pilot.done&&s.speed>0)
      assert.ok(remainingTour(s,tour.legs,pilot.leg)>10000)
    }
  }
  assert.equal(stops,1)
  assert.ok(Math.abs(total-distance)<200,label+' · recorrido fuera de tolerancia')
  assert.ok(Math.abs(s.time-before.time-n/60)<.00001)
  assert.equal(remainingTour(s,tour.legs,pilot.leg),0)
  assert.equal(continueAt(s,tour).tour,tour)
  console.log(label,n,'pasos ·',(total/1852).toFixed(3),'mn sin contacto')
}
for(const tour of [vigoBaiona,rodasBaiona])for(const id of Object.keys(fleet))
  baionaCircuit(tour,departureState(id,tour.start))
baionaCircuit(rodasBaiona,{...boat},'tras San Simón')

// From the club to the Cangas seawall and back. Do not reset heading,
// speed, ferry time or position at the intermediate stop.
{
  const guide=createGuide(crossing),s={...start(),x:crossing.start.x,z:crossing.start.z}
  const controls={...defaults(),...crossing.wind}
  let total=0,n=0,stops=0,closest=Infinity,candidates=[]
  while(!guide.done){
    if(n%60===0)candidates=portObstacles.filter(o=>Math.abs(s.x-o.x)<o.radius+16&&
      Math.abs(s.z-o.z)<o.radius+16).concat(mobile)
    guide.steer(s,controls,mobile)
    advance(s,controls,1/60)
    ferry(s.time,false)
    const issue=contact(s,height,candidates)
    assert.ok(!issue&&n<300000, (issue||'Demora')+' en '+guide.target.name+
      ' ('+s.x+','+s.z+'), segundo '+s.time)
    for(const boat of mobile)closest=Math.min(closest,Math.hypot(s.x-boat.x,s.z-boat.z))
    total+=s.speed/60
    n++
    const mark=guide.check(s)
    if(mark?.stop){
      stops++
      console.log('Escala en',mark.name,'·',n,'pasos',s.x,s.z)
    }
  }
  assert.equal(stops,1)
  assert.ok(total/1852>5&&total/1852<6)
  console.log('Cangas ida y vuelta ·',n,'pasos',total/1852,'M · distancia mínima al centro de un disco del ferri',closest)
  baionaCircuit(vigoBaiona,{...s},'tras Cangas')
  roundTrip(s,'tras Cangas')
}

// Return over the same water with a different wind. Check the last
// metres through Vigo with traffic before resuming towards the bridge.
function eastbound(s,label,direct=false){
  const before={...s},g=direct?createGuide(toVigo):returnToVigo(s)
  assert.deepEqual(s,before)
  const nearby=nearbyObstacles(withTraffic,portObstacles.length)
  const c={...defaults(),...g.tour.wind}
  let n=0,total=0
  while(!g.done){
    g.steer(s,c,mobile)
    advance(s,c,1/60)
    ferry(s.time,false)
    const issue=contact(s,height,nearby(s))
    if(issue||++n>320000)assert.fail((issue||'Demora')+' volviendo a Vigo '+label+' en '+[s.x,s.z,s.time])
    total+=s.speed/60
    g.check(s)
  }
  assert.equal(beyondVigo(s).tour,inlet)
  assert.ok(total/1852>7.7&&total/1852<7.9)
  console.log('Rodas a Vigo',label,n,'pasos',(total/1852).toFixed(3),'M')
  return s
}
baionaCircuit(vigoBaiona,eastbound({...start(),x:toVigo.start.x,z:toVigo.start.z},'directo',true),'tras Rodas')
roundTrip(eastbound({...boat},'desde San Simón'),'tras Rodas')

// Both ways to start the Freu extension run the same 60 Hz controls.
function throughFreu(s,tour,connect,label){
  const before={...s},g=connect?connect(s):createGuide(tour)
  const c={...defaults(),...tour.wind}
  assert.deepEqual(s,before)
  let n=0,total=0,candidates=[]
  while(!g.done){
    if(n%60===0)candidates=portObstacles.filter(o=>Math.abs(s.x-o.x)<o.radius+16&&
      Math.abs(s.z-o.z)<o.radius+16).concat(mobile)
    g.steer(s,c,mobile)
    advance(s,c,1/60)
    ferry(s.time,false)
    const reason=contact(s,height,candidates)
    assert.ok(!reason&&n<120000,(reason||'Demora')+' hacia '+g.target.name)
    total+=s.speed/60
    n++
    g.check(s)
  }
  assert.ok(total/1852>1.95&&total/1852<2.02)
  assert.ok(Math.abs(s.time-before.time-n/60)<.00001)
  console.log('Freu',label,n,'pasos',total/1852,'M')
  return total
}
for(const connected of [true,false]){
  const s=connected?{...boat}:{...start(),x:atlantic.start.x,z:atlantic.start.z}
  const west=throughFreu(s,atlantic,connected?beyondRodas:null,connected?'desde San Simón':'desde Rodas')
  const east=throughFreu(s,homeward,beyondFaro,'vuelta a Rodas')
  assert.equal(beyondRodas(s).tour,atlantic)
  eastbound({...s},connected?'tras el circuito completo':'tras el Freu')
  console.log('Freu ida y vuelta · M acumuladas',(west+east+(connected?travelled:0))/1852)
}
const fromFaro=departureState('j80',homeward.start)
throughFreu(fromFaro,homeward,null,'salida directa del faro')
baionaCircuit(rodasBaiona,fromFaro,'tras el faro')
