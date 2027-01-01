import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {coverage} from '../scripts/costa/relieve/rias-ladera.mjs'
import {extent} from '../src/rias-horizonte-monte.ts'
import {vigo,span} from '../src/sheets.ts'

const {size,west,north,step}=extent
const {pixels,crowns,buildings}=coverage()
function neighbourhood(x,z){
  // A 288 m square, wide enough to read a hillside rather than one tree.
  const u=Math.floor((x-west)/step),v=Math.floor((z-north)/step),out=[0,0,0]
  for(let a=u-4;a<=u+4;a++)for(let b=v-4;b<=v+4;b++)for(let i=0;i<3;i++)out[i]+=pixels[(a+b*size)*3+i]
  return out.map(c=>Math.round(c/81))
}

test('La lámina tiene un píxel por intervalo del relieve con el norte arriba',()=>{
  assert.equal(step,32)
  assert.equal(span%step,0)
  assert.equal(pixels.length,3*size*size)
  assert.equal(crowns,339859)
  assert.equal(buildings,103902)
  for(const key of vigo.trees){
    const [i,j]=key.split('-').map(Number)
    assert.equal(neighbourhood(vigo.x+(i+.5)*span,vigo.z+(j+.5)*span)[2],255,key)
  }
  assert.deepEqual(neighbourhood(11700,11360),[0,0,0])
})

test('Separa las copas de Monteferro y A Guía de los tejados de Vigo y Cangas',()=>{
  for(const [x,z] of [[-9568,10048],[2100,-1250]]){
    const [roof,forest]=neighbourhood(x,z)
    assert.ok(roof<25&&forest>100)
  }
  for(const [x,z] of [[0,700],[-4600,-2260]]){
    const [roof,forest]=neighbourhood(x,z)
    assert.ok(roof>60&&forest<28)
  }
  // A few original groups may lie over mapped water. No neighbourhood there.
  const [roof,forest]=neighbourhood(-2100,-1000)
  assert.equal(roof,0)
  assert.ok(forest<5)
})

test('La cobertura se desvanece en las cuatro aristas del atlas',()=>{
  for(let j=0;j<size;j++)for(const i of [j,j*size,j*size+size-1,(size-1)*size+j]){
    assert.equal(pixels.readUIntBE(i*3,3),0)
  }
})

test('La textura distribuida es un WebP sin pérdida del tamaño de la cuadrícula',()=>{
  const image=readFileSync(new URL('../public/geodata/rias-ladera.webp',import.meta.url))
  assert.equal(image.toString('ascii',8,16),'WEBPVP8L')
  assert.equal(image[20],0x2f)
  const packed=image.readUInt32LE(21)
  assert.equal((packed&0x3fff)+1,size)
  assert.equal(((packed>>>14)&0x3fff)+1,size)
  assert.ok(image.length<320*1024)
})
