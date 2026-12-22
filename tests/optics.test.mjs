import test from 'node:test'
import assert from 'node:assert/strict'
import {lengthNM,sightGroups,openingView} from '../src/chart-sight.ts'
import {landmarks} from '../src/landmarks.ts'
import {starts} from '../src/navigation.ts'

test('Las vistas enlazadas solo combinan salidas y referencias existentes',()=>{
  for(const key of ['vigo','lonja','dique','rodeira','rande','rodas','cantil','faro']){
    const view=openingView(key)
    assert.ok(view&&starts[view.place]&&landmarks[view.mark])
  }
  assert.deepEqual(openingView('lonja'),{place:1,mark:6})
  for(const key of [null,'','__proto__','x=0','-1','toString'])assert.equal(openingView(key),undefined)
})

test('Prismáticos · referencias próximas sin cambiar el catálogo ni sus índices',()=>{
  const initial=landmarks.map(x=>x.name)
  for(const site of starts){
    const [near,other]=sightGroups(site)
    const both=near.items.concat(other.items)
    assert.equal(new Set(both.map(p=>p.id)).size,landmarks.length)
    assert.equal(both.length,landmarks.length)
    assert.ok(both.every(p=>p.target===landmarks[p.id]))
    assert.ok(near.items.every((p,i,a)=>p.range<1852&&(!i||a[i-1].range<=p.range)))
    assert.ok(other.items.every((p,i,a)=>p.range>=1852&&(!i||a[i-1].id<p.id)))
  }
  const cangas=sightGroups(starts[1])[0].items
  assert.deepEqual(cangas.map(p=>p.id),[5,6,37,30,7])
  assert.equal(lengthNM(cangas[1].range),'0,13 M')
  assert.deepEqual(landmarks.map(x=>x.name),initial)
})
