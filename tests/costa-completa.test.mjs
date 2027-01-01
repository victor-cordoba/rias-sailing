import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {creus} from '../src/world-creus.ts'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import {readPromenade,towers,trinitat,puig} from '../src/far-places.ts'

// Matas, árboles, palmeras, sombrillas y torres de los mapas de Creus e Ibiza.
for(const far of [creus,eivissa]){
  const at=name=>new URL(`../public/geodata/${far.id}/${name}`,import.meta.url)
  const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'),
    await Promise.all((far.crags??[]).map(async c=>new Uint8Array(await readFile(at(c.name+'.bin'))))))
  const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
  test(far.name+': cada tesela tiene sus árboles y sus matas, sin pasar del tope',async()=>{
    let plants=0
    for(const key of far.tiles){
      const scrub=view(await readFile(at(`matas-${key}.bin`))),trees=view(await readFile(at(`arboles-${key}.bin`)))
      assert.equal(scrub.getUint32(0),0x4d415431,key)
      for(const [v,max] of [[scrub,13000],[trees,17000]]){
        const n=v.getUint32(4,true)
        assert.equal(v.byteLength,8+6*n,key)
        assert.ok(n<=max,key+' '+n)
        plants+=n
      }
      for(let o=8;o<scrub.byteLength;o+=6){
        const w=scrub.getUint8(o+4)/10,h=scrub.getUint8(o+5)/10
        if(!(w>.5&&w<12&&h>.2&&h<4))assert.fail(`mata ${key} ${w} × ${h}`)
      }
    }
    assert.ok(plants>far.tiles.length*3000,String(plants))
  })
  test(far.name+': palmeras y sombrillas están en tierra',async()=>{
    const {palms,shades}=readPromenade(JSON.parse(await readFile(at('paseos.json'),'utf8')))
    assert.ok(palms.length>30)
    const dry=p=>field.height(p.x,p.z)>.35
    assert.ok(palms.filter(dry).length>palms.length*.9,palms.filter(dry).length+' de '+palms.length)
    assert.ok(shades.filter(dry).length>=shades.length*.8,shades.filter(dry).length+' de '+shades.length)
    for(const p of palms)assert.ok(p.h>=5&&p.h<=14)
  })
  test(far.name+': los sitios propios pisan tierra y nadie sale encima',()=>{
    const spots=far.id==='creus'?[{name:'Trinitat',x:trinitat.keep[0][0],z:trinitat.keep[0][1]},{name:'Llançà',x:-10944,z:-8718},...far.churches]:[...towers,{name:'Puig de Missa',...puig}]
    for(const s of spots){
      assert.ok(field.height(s.x,s.z)>1,s.name)
      for(const d of far.starts)assert.ok(Math.hypot(d.x-s.x,d.z-s.z)>40,d.name)
    }
  })
}
