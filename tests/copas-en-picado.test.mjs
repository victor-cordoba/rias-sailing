import assert from 'node:assert/strict'
import test from 'node:test'
import {PlaneGeometry} from 'three/webgpu'
import {species} from '../src/trees.ts'

test('Arbolado · cada copa guarda su centro y su proporción para inclinarse desde el aire',()=>{
  const base=new PlaneGeometry(1,1).translate(0,.5,0)
  const sites=[{x:5600,z:-4500,y:12,w:8,h:14},{x:5620,z:-4480,y:3,w:6,h:5}]
  const form=({y,h,w})=>[y+h*.47,1.12*h/w]
  const copa=species(base,sites,()=>0,form).getAttribute('copa')
  assert.ok(copa.isInstancedBufferAttribute)
  assert.equal(copa.count,sites.length)
  sites.forEach((site,i)=>{
    // Las mismas cuentas que la matriz de plant(): alto 1,12 h y pie a −0,09 h.
    const foot=site.y-site.h*.09,height=site.h*1.12
    assert.ok(Math.abs(copa.getX(i)-(foot+height/2))<1e-4)
    assert.ok(Math.abs(copa.getY(i)-height/site.w)<1e-5)
  })
})

test('Arbolado · sin medidas, el grupo sigue de pie desde cualquier altura',()=>{
  const copa=species(new PlaneGeometry(1,1),[{x:0,z:0}],()=>3).getAttribute('copa')
  assert.ok(copa.getX(0)>5e4)
})
