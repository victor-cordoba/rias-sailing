import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dialBearing,windPoint,windWord} from '../src/settings.ts'

test('la rosa pone el norte arriba y cierra la vuelta',()=>{
  assert.deepEqual([[0,-9],[9,0],[0,9],[-9,0],[-.1,-9]].map(p=>dialBearing(...p)),[0,90,180,270,0])
  for(let a=0;a<360;a+=5)assert.equal(dialBearing(Math.sin(a*Math.PI/180),-Math.cos(a*Math.PI/180)),a)
})
test('cada procedencia y cada fuerza tienen su nombre',()=>{
  assert.deepEqual([0,15,90,192,225,315,349,359].map(windPoint),
    ['norte','nornoreste','este','sursuroeste','suroeste','noroeste','norte','norte'])
  assert.deepEqual([0,1,5,10,12,20,25].map(windWord),
    ['Calma','Ventolina','Flojito','Flojo','Bonancible','Fresquito','Fresco'])
})
test('cada interruptor y cada rótulo apuntan a un mando que existe',()=>{
  const page=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  for(const [,id,on,off] of page.matchAll(/data-for="([\w-]+)" data-on="(\w+)" data-off="(\w+)"/g)){
    const list=page.match(new RegExp('<select id="'+id+'"[\\s\\S]*?</select>'))?.[0]
    for(const value of [on,off])assert.ok(list?.includes('value="'+value+'"'),id+' '+value)
  }
  for(const [,id] of page.matchAll(/<label for="([\w-]+)"/g))assert.ok(page.includes('id="'+id+'"'),id)
})
