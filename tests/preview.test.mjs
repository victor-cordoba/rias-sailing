import test from 'node:test'
import assert from 'node:assert/strict'
import {previewOrigin} from '../scripts/check-preview.mjs'

test('Previsualización · solo la aplicación de Hostinger, la cabecera de la PR y HTTPS',()=>{
  const origin='https://ejemplo-1.hostingersite.com'
  const sha='a762903'+'d'.repeat(33)
  const comment={user:{type:'Bot',login:'hostinger[bot]',id:239733708},
    body:'<!-- hostinger-pr-preview -->\n### Hostinger preview\n| [ejemplo-1]('+origin+') | `a762903` | fecha |'}
  assert.equal(previewOrigin([comment],sha),origin)
  assert.equal(previewOrigin([comment],'b'.repeat(40)),undefined)
  assert.equal(previewOrigin([{...comment,user:{...comment.user,id:1}}],sha),undefined)
  for(const other of [origin+'.example.org','http://ejemplo.hostingersite.com',origin+'@ejemplo.com',origin+'/ruta']){
    assert.equal(previewOrigin([{...comment,body:comment.body.replace(origin,other)}],sha),undefined)
  }
})
