import assert from 'node:assert/strict'
import test from 'node:test'
import {rande,starts} from '../src/navigation.ts'
import {defaults,knot,rad,step} from '../src/sim.ts'
import {beyondRande,randeGaze,randeRequest,randeStart,passageWind} from '../src/bajo-rande.ts'

test('El enlace de Rande abre la navegación libre gallega y respeta los demás modos y mapas',()=>{
  const link=new URLSearchParams('experiencia=rande')
  assert.equal(starts[randeRequest(link,true).place].name,'Puente de Rande')
  assert.equal(randeRequest(link,true).gaze,true)
  assert.equal(randeRequest(link,false),undefined)
  link.append('mirada','libre')
  assert.equal(randeRequest(link,true).gaze,false)
  for(const query of ['','vista=rande','modo=regata','experiencia=otro','experiencia=rande&vista=aparejo',
    'experiencia=rande&modo=atraque','experiencia=rande&barco=ilca','experiencia=rande&medir',
    'experiencia=rande&averia=driza','experiencia=rande&avistamiento=orcas']){
    assert.equal(randeRequest(new URLSearchParams(query),true),undefined,query)
  }
})

test('El Kraken navega hasta el vano a vela sin ayuda, a tiempo para oír los camiones',()=>{
  for(const level of [-1.2,0,1.2]){
    const s=randeStart(level),w={...defaults(),...passageWind}
    assert.equal(s.boat,'oceanis')
    assert.equal(s.time,0)
    assert.ok(Math.abs(beyondRande(s)+77)<.00001)
    assert.ok(s.speed/knot>5&&s.speed/knot<6)
    assert.ok(!s.engine)
    let last=randeGaze(s),fastest=0
    for(let i=1;i<=60*70;i++){
      step(s,w,1/60,level)
      const g=randeGaze(s)
      if(g&&last){
        const rate=Math.hypot(g.orbit-last.orbit,g.pitch-last.pitch)/rad*60
        fastest=Math.max(rate,fastest)
        assert.ok(g.pitch>=0&&g.pitch<=1.46)
      }
      if(i===27*60){
        assert.ok(Math.abs(beyondRande(s))<.5)
        assert.ok(Math.hypot(s.x-rande.x,s.z-rande.z)<5)
        assert.ok(g.pitch/rad>80)
      }
      last=g
    }
    assert.ok(fastest<12)
    assert.equal(last,undefined)
  }
})

test('La mirada responde al lugar, respeta la pausa y se desprende si el patrón se desvía',()=>{
  const s=randeStart()
  assert.deepEqual(randeGaze(s),randeGaze({...s,time:1290}))
  assert.equal(randeGaze({...s,boat:'j80'}),undefined)
  const w={...defaults(),...passageWind,tiller:.8}
  for(let i=0;i<4*60;i++)step(s,w,1/60)
  assert.equal(randeGaze(s),undefined)
  assert.ok(Math.abs(s.heading-95.32)>14)
})
