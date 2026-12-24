import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadOrtho} from '../src/ortho-tile.ts'
import {detail} from '../src/coast-tiles.ts'

test('Ortofotos · cada tesela pide un WebP que existe y no pasa de 700 KB',async()=>{
  for(const id of detail){
    const url=await loadOrtho({loadAsync:async path=>path},id)
    const photo=await readFile(new URL('../public/'+url,import.meta.url))
    assert.equal(photo.toString('latin1',0,4)+photo.toString('latin1',8,12),'RIFFWEBP',id)
    assert.ok(photo.length<700e3,id+' '+photo.length)
  }
})
