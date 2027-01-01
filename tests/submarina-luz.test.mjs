import assert from 'node:assert/strict'
import test from 'node:test'
import {criticalCos,deepestShot,immersion,seabedLimit,veil,waterColumn,waterIndex} from '../src/submarina-luz.ts'
import {atHelm,belowBow,chase,onCourse,positionAt,readTake} from '../src/cinema-camera.ts'

test('Agua · ángulo límite de la ventana de Snell y apertura aparente del cielo',()=>{
  const angle=Math.acos(criticalCos)
  assert.ok(Math.abs(Math.sin(angle)*waterIndex-1)<1e-12)
  assert.ok(Math.abs(angle*2*180/Math.PI-97.2)<.1)
})
test('Agua · Cíes pierde antes el rojo y San Simón deja pasar mejor el verde que el azul',()=>{
  const cies=waterColumn(-14020,true),inside=waterColumn(5530,true),islands=waterColumn(5530,false)
  const transmit=(w,d)=>[w.red,w.green,w.blue].map(k=>veil(d,k))
  assert.deepEqual(transmit(cies,0),[1,1,1])
  assert.deepEqual(transmit(cies,-2),[1,1,1])
  const [r,g,b]=transmit(cies,6)
  assert.ok(r<g&&g<b&&r<.2&&b>.7)
  assert.ok(inside.blue>inside.green&&inside.green>cies.green)
  assert.ok(islands.blue<cies.blue)
  assert.deepEqual(islands,waterColumn(-14020,false))
  for(let x=-13000,previous=0;x<=-1000;x+=10){
    const {turbid}=waterColumn(x,true)
    assert.ok(turbid>=previous&&turbid-previous<.002)
    previous=turbid
  }
})
test('Agua · la transición depende de la ola muestreada y es reversible al pausar',()=>{
  for(const level of [0,.75,1.2]){
    const water=level+.25
    assert.equal(immersion(water,water),.5)
    assert.equal(immersion(level+.5,water),0)
    assert.equal(immersion(level,water),1)
    const heights=Array.from({length:301},(_,i)=>level+.4-i/1000)
    const along=heights.map(y=>immersion(y,water))
    assert.ok(along.every((v,i)=>i===0||(v>=along[i-1]&&v-along[i-1]<.022)))
    assert.deepEqual(along,heights.reverse().map(y=>immersion(y,water)).reverse())
  }
})
test('Agua · la consigna no atraviesa el lecho al bajar la marea',()=>{
  for(const tide of [0,.2,1.2]){
    const depth=1+tide
    const y=seabedLimit(deepestShot+tide,tide,depth)
    assert.ok(y>-.89&&y<-.59)
    assert.equal(seabedLimit(-2+tide,tide,18+tide),-2+tide)
    assert.equal(seabedLimit(3,tide,1+tide),3)
  }
})
test('Cine · el ojo está fuera de proa y sigue apuntando al casco tras virar',()=>{
  const mark=belowBow()
  for(const heading of [0,90,180,280,359.9]){
    const boat={x:5500,z:-4900,heading}
    const eye=onCourse(mark,boat),r=eye.yaw*Math.PI/180
    const d=Math.hypot(eye.x-boat.x,eye.z-boat.z)
    assert.ok(d>5&&d<7)
    assert.ok(Math.abs(eye.x+d*Math.sin(r)-boat.x)<1e-8)
    assert.ok(Math.abs(eye.z-d*Math.cos(r)-boat.z)<1e-8)
    assert.ok(eye.y<0&&eye.y+d*Math.tan(eye.tilt*Math.PI/180)<0)
  }
})
test('Cine · una toma guardada baja, cruza la superficie y vuelve sin rebasar las marcas',()=>{
  const marks=[chase(),belowBow(),chase(-6,1,1.25)]
  const take={rig:'seguir',marks,seconds:12,format:'16:9'}
  const stored=readTake(JSON.stringify(take))
  assert.equal(stored.marks[1].y,-1.25)
  let above=true,changes=0
  for(let i=0;i<=360;i++){
    const {y}=positionAt(stored.marks,i/360)
    assert.ok(y>=-1.25&&y<=7)
    if(above!==(y>=0)){changes++;above=!above}
  }
  assert.equal(changes,2)
  for(const bad of [{...take,marks:[{...atHelm(),y:deepestShot-.001}]},{...take,rig:'vista'}])
    assert.equal(readTake(JSON.stringify(bad)),undefined)
})
