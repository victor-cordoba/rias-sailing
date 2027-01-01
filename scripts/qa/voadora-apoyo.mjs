// Yemas del Capitán en los 216 fotogramas de la maniobra. Se puede
// importar desde una prueba o ejecutar con node scripts/qa/voadora-apoyo.mjs.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3,Triangle} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {parseBody} from '../../src/crew-body.ts'
import {parseFingers} from '../../src/crew-fingers.ts'
import {afloat} from '../../src/express-craft.ts'
import {pilotPose,pilotScale} from '../../src/express-crew.ts'
import {launchHands,launchHelm} from '../../src/launch-helm.ts'

const take=new URL('../../docs/revisiones/voadora-patron/giro.json',import.meta.url)
const bytes=path=>{
  const b=readFileSync(new URL('../../public/'+path,import.meta.url))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
function rubber(geometry){
  // Una cara completa de goma pertenece a uno de los 64 tramos del aro.
  // Añadir las dos vecinas para no perder contactos en un cambio de tramo.
  const {position,finish}=geometry.attributes,index=geometry.index
  const vertex=i=>new Vector3().fromBufferAttribute(position,index.getX(i))
  const groups=Array.from({length:64},()=>[])
  const sector=p=>(Math.floor(Math.atan2(p.y,p.x)*32/Math.PI)+64)%64
  const near=new Vector3(),normal=new Vector3()
  for(let i=0;i<index.count;i+=3){
    if(finish.getY(index.getX(i))>.5)continue
    const face=new Triangle(vertex(i),vertex(i+1),vertex(i+2))
    const j=sector(face.getMidpoint(near))
    for(let k=j-1;k<=j+1;k++)groups[(64+k)%64].push(face)
  }
  assert.ok(groups.every(row=>row.length>0))
  return p=>{
    let best=Infinity,sign=1
    for(const face of groups[sector(p)]){
      face.closestPointToPoint(p,near)
      const r=p.distanceToSquared(near)
      if(r>=best)continue
      best=r
      face.getNormal(normal)
      sign=p.dot(normal)<near.dot(normal)?-1:1
    }
    return sign*Math.sqrt(best)
  }
}

export function tipStudy(hull,wheel,body,digits,record=JSON.parse(readFileSync(take,'utf8')),digit=2){
  const distance=rubber(wheel.geometry),size=pilotScale(false)
  const {geo,hold,solve}=launchHands('capitan',body,digits)
  const {position,skinWeight,skinIndex}=geo.attributes,tips=[[],[]],tip='finger'+digit+'-3.'
  // La primera influencia identifica la falange distal. Excluir del
  // diagnóstico la base del dedo y los vértices de la palma.
  for(let j=0;j<digits.vertices;j++){
    if(!digits.bones[digits.bone[4*j]].startsWith(tip))continue
    tips[j<digits.left?0:1].push(digits.index[j])
  }
  assert.ok(tips.every(row=>row.length))
  const p=new Vector3(),v=new Vector3(),q=new Vector3()
  const bones=body.header.bones.map(()=>new Matrix4())
  return record.steer.map((steer,i)=>{
    const speed=Math.abs(record.speed[i])*1.3
    const pose=pilotPose({jet:false,steer,speed,landing:0,phase:'run'},record.time[i])
    launchHelm(hull,steer,size,pose,'capitan')
    hold(steer)
    const skin=solve(pose.frames,pose.shafts)
    wheel.updateWorldMatrix(true,false)
    const local=wheel.matrixWorld.clone().invert().multiply(new Matrix4().makeScale(size,size,size))
    bones.forEach((b,j)=>b.fromArray(skin,16*j).premultiply(local))
    return tips.map(hand=>{
      let best=Infinity
      for(const n of hand){
        p.fromBufferAttribute(position,n)
        v.set(0,0,0)
        for(let k=0;k<4;k++){
          const w=skinWeight.getComponent(n,k)
          if(w)v.addScaledVector(q.copy(p).applyMatrix4(bones[skinIndex.getComponent(n,k)]),w)
        }
        best=Math.min(best,distance(v))
      }
      return 1000*best
    })
  })
}

if(import.meta.main){
  const hull=new Group()
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes('modelos/planeadora.glb'),'')
  scene.rotation.y=Math.PI
  hull.add(scene)
  afloat[0]=true
  launchHelm(hull,0,pilotScale(false))
  const body=parseBody(bytes('tripulacion/capitan.bin'))
  const fingers=parseFingers(bytes('tripulacion/capitan-dedos.bin'))
  const readings=tipStudy(hull,hull.getObjectByName('Volante · A Voadora'),body,fingers)
  const all=readings.flat()
  console.log('Índices en mm · mínimo, máximo y muestra 156',Math.min(...all),Math.max(...all),readings[156])
  console.log('Contactos a menos de 1 mm',all.filter(v=>Math.abs(v)<1).length,'de',all.length)
  const little=tipStudy(hull,hull.getObjectByName('Volante · A Voadora'),body,fingers,undefined,5)
  const pinkies=little.flat()
  console.log('Meñiques en mm · mínimo, máximo y muestra 156',Math.min(...pinkies),Math.max(...pinkies),little[156])
}
