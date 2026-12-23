import test from 'node:test'
import assert from 'node:assert/strict'
import {pace,shares} from '../src/pace.ts'
import {report,summary} from '../src/bench.ts'

// Cada escalón de resolución cuesta un tiempo distinto en un móvil simulado.
function run(cost,seconds,p=pace(shares.length),from=0){
  let now=from
  const seen=[]
  while(now<from+seconds*1000){
    now+=cost(p.level,now)
    const level=p.tick(now)
    if(level!==undefined)seen.push([Math.round(now/1000),level])
  }
  return {p,seen,now}
}
test('la resolución baja solo si el móvil va justo y vuelve cuando sobra',()=>{
  assert.deepEqual(run(()=>16.7,60).seen,[])
  assert.deepEqual(run(()=>33.3,60).seen,[],'30 FPS estables no se tocan')
  const tight=run(level=>[52,42,34,30,28][level],30)
  assert.equal(tight.p.level,2)
  const back=run(()=>16.7,60,tight.p,tight.now)
  assert.equal(back.p.level,0)
})
test('no sube y baja sin parar en el límite',()=>{
  const {seen}=run(level=>level?16.7:45,600)
  assert.ok(seen.length<14,JSON.stringify(seen))
})
test('una carga o una pestaña oculta no bajan la calidad',()=>{
  let n=0
  assert.deepEqual(run(()=>++n%40?16.7:900,60).seen,[])
  assert.deepEqual(run(()=>400,60).seen,[],'un equipo parado no es un móvil justo')
})
test('el medidor resume los fotogramas y prepara el texto',()=>{
  const r=summary([...Array(95).fill(20),...Array(5).fill(60)],Array(100).fill(4.25))
  assert.equal(Math.round(r.fps),45)
  assert.equal(r.p95,60)
  assert.match(report([{site:'Vigo',quality:'Ahorro',...r,detail:'900k triángulos'}],'iPhone'),/Vigo · Ahorro: 45 FPS, peor 5 % 60 ms, cálculo 4,3 ms/)
})
