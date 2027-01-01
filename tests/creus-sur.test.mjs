import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as W from '../src/world-creus.ts'
import {farField} from '../src/far-field.ts'
import {crowd} from '../src/beach-people.ts'
import {beaches} from '../src/creus-sur-vida.ts'
import {borderBeaches} from '../src/creus-frontera-vida.ts'
import {legsOf,moor} from '../src/far-works.ts'
import {anna,bastion,castle,clock,forestal,marti,meda,mole,montgo,pere,southPads} from '../src/creus-sur-site.ts'

const far=Object.values(W).find(v=>v?.starts),folder=new URL('../public/geodata/creus/',import.meta.url)
const bytes=async name=>new Uint8Array(await readFile(new URL(name,folder)))
const field=await farField(await bytes('relieve.bin'),await readFile(new URL('finos.txt',folder),'utf8'),await Promise.all(far.crags.map(c=>bytes(c.name+'.bin'))))
const {height}=field

test('El mapa crece al sur sin mover lo de antes ni cambiar los números de salida',()=>{
  assert.deepEqual(far.net,{x:-16384,z:-12288})
  assert.equal(far.bounds.z+far.bounds.depth,28672)
  assert.equal(far.south.z,8192)
  const names=far.starts.map(s=>s.name)
  assert.equal(names[0],'Cadaqués');assert.equal(names[15],'Cerbère')
  assert.deepEqual(names.slice(16),['Sant Pere Pescador','Empúries','L’Escala','Cala Montgó','Cap Castell','L’Estartit','Illes Medes'])
})
test('La costa queda donde estaba a los dos lados de la unión',()=>{
  // Cadaqués, Roses and Empuriabrava, with the heights of the map before.
  for(const x of [-15000,-12000,-9000])assert.ok(Math.abs(height(x,8190)-height(x,8194))<1,String(x))
  assert.equal(height(-124,164),0)
})
test('Las Medes, el Carall Bernat y el Montgrí tienen su altura',()=>{
  assert.ok(field.peak>300)
  let top=0
  for(let x=-5460;x<-4600;x+=4)for(let z=25880;z<27200;z+=4)top=Math.max(top,height(x,z)||0)
  assert.ok(top>74&&top<82,String(top))
  const rock=far.landmarks.find(l=>l.name==='Carall Bernat')
  let bernat=0
  for(let a=-60;a<=60;a+=3)for(let b=-60;b<=60;b+=3)bernat=Math.max(bernat,height(rock.x+a,rock.z+b)||0)
  assert.ok(bernat>55,String(bernat))
})
test('Los edificios propios pisan tierra y apartan las casas generales',()=>{
  const pads=southPads(),covered=([x,z])=>pads.some(p=>Math.hypot(p.x-x,p.z-z)<p.r)
  for(const p of [[marti.x,marti.z],[pere.x,pere.z],[anna.x,anna.z],[montgo.x,montgo.z],[clock.x,clock.z],[meda.light.x,meda.light.z],[-13689,16137],...castle.towers]){
    assert.ok(height(...p)>1,p.join());assert.ok(covered(p),p.join())
  }
  for(const p of [...forestal,...bastion,...mole])assert.ok(p[0]>-16384&&p[1]<28672)
  assert.ok(Math.abs(height(-12617,25896)-castle.base)<6)
  const light=far.beacons.find(b=>b.name==='Illes Medes')
  assert.equal(light.look,'own')
  assert.ok(Math.hypot(light.x-meda.light.x,light.z-meda.light.z)<12)
})
test('Las playas tienen gente en la arena, bañistas en el agua y nadie fuera',()=>{
  for(const b of [...beaches,...borderBeaches]){
    const {folk}=crowd(b,height),sea=folk.filter(p=>p.afloat)
    assert.ok(folk.length-sea.length>=b.people*.9,b.name)
    assert.ok(sea.length>=(b.bathers??0)*.8,b.name)
    assert.ok(folk.every(p=>p.afloat?height(p.x,p.z)===0:height(p.x,p.z)>0),b.name)
  }
})
test('Los pantalanes de L’Estartit y L’Escala tienen barcos',async()=>{
  const works=JSON.parse(await readFile(new URL('obras.json',folder),'utf8')),fleet=moor(legsOf(works),far.anchorages,height,far.wind.from,far.starts,far.small)
  const near=(x,z,r)=>fleet.filter(b=>Math.hypot(b.x-x,b.z-z)<r).length
  assert.ok(near(-6790,25770,80)>25);assert.ok(near(-11400,18560,350)>150);assert.ok(near(-5310,26600,90)>10)
})
test('Cada acantilado lejano trae su foto pequeña',async()=>{
  for(const c of far.crags)if(c.small)assert.ok((await bytes(c.name+'-lejos.webp')).length<60000,c.name)
})
