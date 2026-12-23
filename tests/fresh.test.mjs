import test from 'node:test'
import assert from 'node:assert/strict'
import {entryOf,outdated} from '../src/fresh.ts'

test('Versión · la portada guardada se renueva solo si el servidor entrega otro módulo',()=>{
  const page=name=>`<script type="module" crossorigin src="./assets/${name}.js"></script>`
  const running=entryOf('https://example.com/'+'assets/index-DxwXZ5qt.js')
  assert.equal(running,'assets/index-DxwXZ5qt.js')
  assert.equal(outdated(running,page('index-DxwXZ5qt')),undefined)
  assert.equal(outdated(running,page('index-B_-u9Ch2')),'assets/index-B_-u9Ch2.js')
  assert.equal(outdated(running,'<h1>Mantenimiento</h1>'),undefined)
  assert.equal(outdated(undefined,page('index-B_-u9Ch2')),undefined)
})
