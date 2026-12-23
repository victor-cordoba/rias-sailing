import * as T from 'three/webgpu'
import {martinoField} from './martino-field.ts'
import {martinoWoods} from './martino-woods.ts'
import {martinoBuildings,martinoRocks,readRocks,rockField,scannedStone} from './martino-stone.ts'

type Height=(x:number,z:number)=>number
// Everything that stands on the beach. Built once, on the first approach.
export function martinoScene(parent:T.Object3D,height:Height){
  const root=new T.Group()
  root.name='San Martiño · recreación'
  parent.add(root)
  const f=martinoField(height)
  const woods=martinoWoods(f),built=martinoBuildings(f)
  root.add(woods,built.group)
  let rocks:T.Group|undefined
  void fetch('./geodata/martino-rocas.bin').then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status)
    return r.arrayBuffer()
  }).then(data=>{
    const pieces=readRocks(data)
    rocks=rockField(pieces,martinoRocks(f,pieces),scannedStone())
    root.add(rocks)
  }).catch(()=>console.warn('San Martiño se muestra sin rocas sueltas'))
  return (x:number,z:number,cx:number,cz:number,time:number,level:number,surface:(x:number,z:number)=>number|undefined)=>{
    const range=Math.hypot(x+14480,z-4720)
    // Small pieces are below a pixel from the next beach.
    built.group.visible=range<2600
    if(rocks)for(const mesh of rocks.children)mesh.visible=range<mesh.userData.reach
    for(const mesh of woods.children)if(mesh.userData.low)mesh.visible=range<1500
    if(built.group.visible)built.update(cx,cz,time,level,surface)
  }
}
