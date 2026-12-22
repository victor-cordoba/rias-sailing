import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three/webgpu'
import {cargoLamps,freeSide,freighterHull,jumpHeight,race} from '../src/express.ts'
import {nightSea,planing,spray} from '../src/express-sea.ts'

test('Planeo · proa alta al despegar, cede al bajar y no sigue el oleaje en el aire',()=>{
  for(const jet of [true,false]){
    const s={...race(jet),speed:310}
    const poses=[67.5,135,202.5].map(d=>{
      s.distance=d
      s.jump=jumpHeight(d,s.speed)
      const a=planing(s,32)
      assert.deepEqual(a,planing(s,79))
      return a
    })
    assert.ok(poses[0].pitch>poses[1].pitch&&poses[1].pitch>poses[2].pitch)
    assert.ok(poses[0].y<poses[1].y&&poses[1].y>poses[2].y)
  }
})

test('Espuma nocturna · una tanda de menos de 1000 triángulos desaparece al saltar',()=>{
  const scene=new Scene()
  const sea=nightSea(scene),trail=spray(scene)
  const [surface,,beads]=scene.children
  assert.ok(beads.geometry.index.count/3*beads.count<1000)
  assert.ok(surface.material.normalMap&&surface.material.map)
  for(const jet of [true,false]){
    const s={...race(jet),speed:360,steer:.33,time:13,loadTime:9,phase:'run'}
    for(const d of [135,270,3510]){
      s.distance=d
      s.jump=jumpHeight(d,s.speed)
      sea.draw(s,s.time+s.loadTime)
      trail.draw(s)
      assert.ok(beads.instanceMatrix.array.every(Number.isFinite))
      const size=Array.from({length:beads.count},(_,i)=>Math.hypot(...beads.instanceMatrix.array.slice(i*16,i*16+3)))
      assert.equal(Math.max(...size)>0,d!==135)
      assert.ok(surface.geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(surface.geometry.attributes.color.array.every(Number.isFinite))
    }
  }
  sea.dispose()
  trail.dispose()
  assert.equal(scene.children.length,0)
})

test('El reflejo cálido del carguero pertenece al costado y se queda atrás al arrancar',()=>{
  const scene=new Scene(),sea=nightSea(scene)
  const {position:p,color:c}=scene.children[0].geometry.attributes
  for(const distance of [0,380]){
    sea.draw({...race(),distance},3.44)
    const sums=[0,0],counts=[0,0]
    for(let i=0;i<c.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      if(Math.abs(z)>20||x<freeSide||x>freeSide+4)continue
      const gap=Math.min(...cargoLamps.map(d=>Math.abs(z+freighterHull.distance-d)))
      if(gap>=1&&gap<=3.5)continue
      const slot=gap<1?0:1
      sums[slot]+=c.getX(i)-c.getZ(i)*.5
      counts[slot]++
    }
    assert.ok(counts.every(n=>n>100))
    const contrast=sums[0]/counts[0]-sums[1]/counts[1]
    assert.ok(distance?Math.abs(contrast)<.01:contrast>.075)
  }
  sea.dispose()
})
