import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {muros,norte} from '../src/sheets.ts'

const read=async name=>{const b=await readFile(new URL('../public/geodata/'+name+'.bin',import.meta.url));return new DataView(b.buffer,b.byteOffset,b.byteLength)}

test('Los montes del norte tienen su bosque, sin pasar de lo que aguanta un móvil',async()=>{
  for(const key of [...norte.trees,...muros.trees]){
    const view=await read('arboles-'+key),n=view.getUint32(4,true)
    assert.equal(view.byteLength,8+6*n,key)
    assert.ok(n<=28000,key+' con '+n)
  }
  // Combarro, Marín, Vilagarcía, el Barbanza y A Pobra estaban pelados.
  for(const key of ['5-n2','4-n3','3-n2','5-n7','n1-n7'])assert.ok((await read('arboles-'+key)).getUint32(4,true)>7000,key)
})
test('El cabo de Corrubedo es brezo: ni pinos ni casas sobre las peñas',async()=>{
  const trees=await read('arboles-n2-n6'),homes=await read('casas-n2-n6')
  // 98 copas medidas en 2009-2010; el guion del bosque no debe añadir ninguna.
  let crowns=0
  for(let o=8;o<trees.byteLength;o+=6)if(trees.getUint16(o,true)<10000&&trees.getUint16(o+2,true)>25000)crowns++
  assert.ok(crowns<=98,crowns+' copas')
  for(let o=8;o<homes.byteLength;o+=10){
    const x=homes.getUint16(o,true)/10,z=homes.getUint16(o+2,true)/10
    assert.ok(!(x>300&&x<1080&&z>2560&&z<3400),x+' '+z)
  }
})
