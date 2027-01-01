import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {walls,randeResaca,wallRise,wallFoam} from '../src/rande-resaca.ts'
import {buildRande} from '../src/rande.ts'
import {waterGrid} from '../src/water-grid.ts'
import {manualTide} from '../src/tide.ts'
import {shipHeight} from '../src/ship-waves.ts'

const metre=(p,d=0,u=p.len/2)=>[p.x+p.tx*u+p.tz*d,p.z+p.tz*u-p.tx*d]
const fronts=[2,10,22,30,34,46].map(i=>walls[i])
function mesh(p,d=8){
  const grid=waterGrid(),step=randeResaca(grid)
  const [cx,cz]=metre(p,d).map(n=>Math.round(2*n)/2)
  const at=(d=0,u)=>{const [x,z]=metre(p,d,u);return grid.surfaceY(x-cx,z-cz)}
  const run=()=>{grid.water.attributes.normal.clearUpdateRanges();return step(cx,cz)}
  return {grid,cx,cz,at,run,step}
}

test('Rande · las 48 caras de agua llegan a la malla real en bajamar y a +1,2 m',()=>{
  const scene=new T.Scene(),root=buildRande(scene,[]).structure
  scene.updateMatrixWorld(true)
  const bases=[root.getObjectByName('Rande · defensas con escalas y ópticas'),root.getObjectByName('Rande · hormigón de las pilas')]
  assert.equal(walls.length,48)
  let max=0
  for(const [i,p] of walls.entries())for(const y of [0,1.2])for(const u of [.2,.5,.8]){
    const [x,z]=metre(p,1,u*p.len)
    const [hit]=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(-p.tz,0,p.tx)).intersectObject(bases[+(i>=32)],false)
    assert.ok(hit,'cara '+i)
    max=Math.max(max,Math.abs(1-hit.distance))
  }
  assert.ok(max<.001,'máximo '+max+' m')
  console.log('288 rayos, error máximo m',max)
})

test('Rande · una lámina plana o una pendiente tangencial no fabrican oleaje',()=>{
  for(const level of [0,.47,1.2])assert.equal(wallRise(level,level,level,0),0)
  const p=fronts[0],{grid,cx,cz,run,at}=mesh(p)
  grid.update(()=>1.2,cx,cz,0,0)
  const flat=grid.pos.array.slice()
  assert.equal(run(),undefined)
  assert.deepEqual(grid.pos.array,flat)
  assert.equal(grid.water.attributes.normal.version,0)
  grid.update((x,z)=>.02*((x-p.x)*p.tx+(z-p.z)*p.tz),cx,cz,0,0)
  const base=at(.7)
  run()
  assert.ok(Math.abs(at(.7)-base)<1e-6)
})

test('Rande · la pared atenúa la pendiente normal y la malla y la flotación comparten el rebote',()=>{
  for(const p of fronts){
    const {grid,cx,cz,at,run,step}=mesh(p,5)
    grid.update((x,z)=>.09*((x-p.x)*p.tz-(z-p.z)*p.tx),cx,cz,0,0)
    const before=at(.4)-at(-.4),distances=[-.2,0,.07,.4,.85,1.2,2.8,4.2],from=distances.map(d=>at(d))
    const lift=run()
    const after=at(.4)-at(-.4)
    assert.ok(Math.abs(after)<Math.abs(before)*.3,after/before)
    for(const [i,d] of distances.entries()){
      const delta=lift(...metre(p,d))
      assert.ok(Math.abs(at(d)-from[i]-delta)<1e-7)
      if(d>4)assert.equal(delta,0)
    }
    const normal=grid.water.attributes.normal
    assert.ok(normal.array.some((n,i)=>i%3!==1&&Math.abs(n)>.01))
    normal.clearUpdateRanges()
    assert.equal(step(0,0),undefined)
    assert.ok(normal.array.every((n,i)=>n===+(i%3===1)))
    assert.equal(normal.updateRanges.length,1)
    normal.clearUpdateRanges()
    assert.equal(step(0,0),undefined)
    assert.equal(normal.updateRanges.length,0)
  }
})

test('Rande · misma fase en marea baja y alta, cambia de signo, incluida la mar residual',()=>{
  const tide=manualTide(()=>0);tide.setWind(175)
  const p=fronts[0],{grid,cx,cz,run}=mesh(p),fill=tide.grid(grid.lines)
  assert.equal(tide.exposure(cx,cz),0)
  for(const chop of [0,.16,1.9]){
    let high=0,low=0
    for(let t=27;t<32;t+=.2){
      const result=[0,1.2].map(level=>{
        tide.set(level);fill(grid.pos.array,t,chop,cx,cz)
        return run()(...metre(p))
      })
      assert.ok(Math.abs(result[0]-result[1])<1e-6)
      high=Math.max(high,result[0]);low=Math.min(low,result[0])
    }
    assert.ok(high>.002&&low<-.002,String([chop,high,low]))
  }
})

test('Rande · solo vuelve la estela que llegó a la defensa, nunca la del buque parado',()=>{
  const p=fronts[2],{grid,cx,cz,run}=mesh(p)
  const [x,z]=metre(p,3,p.len/2+12)
  function pass(speed){
    const boat={x,z,dx:p.tx,dz:p.tz,speed,length:10,bend:0}
    grid.update(()=>0,cx,cz,0,0)
    grid.raiseWakes(cx,cz,(a,b)=>shipHeight(boat,a,b))
    return run()?.(...metre(p))??0
  }
  assert.equal(pass(0),0)
  const wake=pass(5.5)
  assert.ok(Math.abs(wake)>.0001,String(wake))
  assert.equal(pass(5.5),wake)
})

test('Rande · hasta el último vértice del borde exterior refleja la pendiente de la malla',()=>{
  const {grid,cx,cz,run}=mesh(fronts[0],8)
  const {pos,stride,water}=grid,normal=water.attributes.normal
  grid.update((x,z)=>.16*Math.sin((x-.3*z)*1.134),cx,cz,0,0)
  const before=Float32Array.from({length:pos.count},(_,i)=>pos.getY(i))
  run()
  const rise=k=>pos.getY(k)-before[k]
  let beyond=0
  for(let k=stride;k<pos.count-stride;k++){
    if(k%stride===0||k%stride===stride-1)continue
    const sx=(rise(k-1)-rise(k+1))/(pos.getX(k+1)-pos.getX(k-1))
    const sz=(rise(k-stride)-rise(k+stride))/(pos.getZ(k+stride)-pos.getZ(k-stride))
    if(!rise(k)&&Math.abs(sx)+Math.abs(sz)>.001)beyond++
    assert.ok(Math.abs(sx-normal.getX(k))<1e-6)
    assert.ok(Math.abs(sz-normal.getZ(k))<1e-6)
  }
  assert.ok(beyond>0)
})

test('Rande · espuma local en las crestas, sin lavar sombras ni dejar espuma al marcharse',()=>{
  assert.equal(wallFoam(1.2,1.2,1.2,0),0)
  assert.equal(wallFoam(.12,0,.12,0),0)
  assert.equal(wallFoam(.1,.26,.1,1.2),0)
  assert.ok(wallFoam(.1,.26,.1,.1)>.5)
  for(const p of fronts){
    const {grid,cx,cz,run,step}=mesh(p,9)
    const tint=new T.BufferAttribute(new Float32Array(grid.pos.count*3).fill(.375),3)
    const wave=(x,z)=>.23*Math.cos((x-p.x)*p.tz-(z-p.z)*p.tx)
    grid.update(wave,cx,cz,0,1)
    run()
    step.aerate(tint)
    let touched=0
    for(let k=0;k<tint.count;k++){
      assert.equal(tint.getX(k),.375)
      assert.equal(tint.getZ(k),.375)
      if(tint.getY(k)>.375){
        touched++
        assert.ok(tint.getY(k)<=1.375)
      }
    }
    assert.ok(touched>0&&touched<350)
    tint.array.fill(.25)
    grid.update(()=>0,cx,cz,0,1)
    run()
    step.aerate(tint)
    assert.ok(tint.array.every(x=>x===.25))
    grid.update(wave,cx,cz,0,1)
    run()
    step(0,0)
    step.aerate(tint)
    assert.ok(tint.array.every(x=>x===.25))
  }
})
