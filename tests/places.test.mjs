import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {test} from 'node:test'
import {starts} from '../src/navigation.ts'
import {slug,zones} from '../src/places.ts'

const names=starts.map(s=>s.name)
const listed=zones.flatMap(z=>z.places.map(p=>p[0]))
const shown=name=>existsSync(new URL(`../public/ajustes/${slug(name)}.webp`,import.meta.url))

test('cada salida aparece una sola vez en la lista y tiene su foto',()=>{
  assert.deepEqual([...listed].sort(),[...names].sort())
  for(const name of names)assert.ok(shown(name),name)
})

test('cada paseo enseña la foto de un sitio que existe',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const photos=[...html.matchAll(/data-photo="([^"]+)"/g)].map(m=>m[1])
  assert.equal(photos.length,8)
  for(const name of photos)assert.ok(names.includes(name),name)
})
