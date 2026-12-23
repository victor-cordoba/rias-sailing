import test from 'node:test'
import assert from 'node:assert/strict'
import {script,story} from '../src/express-story.ts'
import {balloon,spoken} from '../src/speech.ts'
import {pilots} from '../src/express-crew.ts'

test('La historia avanza con la grúa y deja leer cada frase, con cualquier patrón',()=>{
  for(const {id,name} of pilots){
    const beats=script(id)
    assert.equal(beats[0].name,name)
    assert.ok(beats.every((b,i)=>!i||b.until>beats[i-1].until))
    assert.equal(beats.at(-1).until,9)
    assert.ok(beats.every(b=>b.text.length<=75),'cabe en un móvil')
    const tale=story(id),seen=new Set()
    let time=0,last=0
    while(!tale.over&&time<90){
      const beat=tale.beat
      tale.step(1/60);time+=1/60
      assert.ok(tale.at>=last&&tale.at-last<1/60+1e-9,'la carga no da saltos')
      last=tale.at
      if(tale.beat!==beat||spoken(beat.text,tale.time)===beat.text.length)seen.add(beat)
    }
    assert.equal(seen.size,beats.length)
    assert.equal(tale.at,9)
    assert.ok(time>20&&time<40,`${id}: ${time.toFixed(1)} s`)
  }
})

test('Un toque completa la frase, el segundo pasa a la siguiente y saltar termina',()=>{
  const tale=story('sito'),first=tale.beat
  tale.step(.1);tale.tap()
  assert.equal(tale.beat,first)
  assert.equal(spoken(first.text,tale.time),first.text.length)
  tale.tap()
  assert.notEqual(tale.beat,first)
  assert.equal(tale.time,0)
  tale.skip()
  assert.ok(tale.over)
  assert.equal(tale.at,9)
  tale.tap();tale.step(1)
  assert.equal(tale.beat,undefined)
})

test('El bocadillo no sale de la pantalla ni tapa la cabeza de quien habla',()=>{
  const room={left:14,top:80,right:376,bottom:760}
  for(let x=-40;x<=430;x+=10)for(let y=40;y<=800;y+=10){
    const b=balloon({x,y,r:40,seen:true},330,80,room)
    assert.ok(b.x>=14&&b.x+330<=376&&b.y>=80&&b.y+80<=760)
    assert.ok(b.tail>=30&&b.tail<=300)
    if(y>=240&&y<=600)assert.ok(b.y+80<=y-40||b.y>=y+40)
  }
})
