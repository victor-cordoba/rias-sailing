import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {start,step,defaults,knot} from '../src/sim.ts'
import {idle} from '../src/engine.ts'
import {alongside,harbourBerth,heads,lineOrder} from '../src/berth.ts'
import {harbourStay,helmWords,keepStay,moored,readStay} from '../src/harbour-stay.ts'
import {contact,nearbyObstacles} from '../src/navigation.ts'
import {impactHistory,resolveContact} from '../src/contact-response.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {coastField} from '../src/height-field.ts'
import {boardAgain,pack,unpack} from '../src/saved.ts'
import {setTo} from '../src/reef.ts'

// The real pontoons with the boats moored at them.
const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))
buildPort(new T.Scene(),height)
const solids=[...portObstacles]

// Places a boat u metres to starboard of the berth and v aft of it.
function motoring(boat,place,way,u,v,turn=0,speed=1){
  const b=harbourBerth(place,way,boat),h=b.heading*Math.PI/180
  return {...start(boat),x:b.x+u*Math.cos(h)-v*Math.sin(h),z:b.z+u*Math.sin(h)+v*Math.cos(h),
    heading:(b.heading+turn+360)%360,speed,rig:setTo('down'),engine:idle()}
}
// Reads only the text on screen, every 0.7 s, like the one in berth.test.mjs.
function follow(s,stay,{wind=7,from=330,seconds=400,until=()=>false}={}){
  const c={...defaults(),wind,from,sheet:4},h=impactHistory(),near=solids.filter(o=>Math.hypot(o.x-s.x,o.z-s.z)<450)
  const said=[]
  let pier,knocks=0,way,moor
  for(let i=0;i<60*seconds;i++){
    const before={x:s.x,z:s.z,heading:s.heading}
    step(s,c,1/60)
    pier=stay.update(s,c)
    if(resolveContact(s,before,height,pier?[...near,pier]:near,h)?.loss){knocks++;stay.knock()}
    const words=stay.words(s),title=words?.title??'',text=words?.hint??'',e=s.engine
    if(words&&said.at(-1)!==title.slice(0,4))said.push(title.slice(0,4))
    way=s.berth?.way??way
    if(/^Amarrado/.test(title))moor??={...alongside(s,s.berth),text,time:s.time}
    if(until(s,title)||moor&&!s.berth)break
    if(i%42)continue
    const cana=text.match(/(toda la )?caña a (babor|estribor)/i),rueda=text.match(/(toda la )?rueda a (babor|estribor)/i)
    const plain=/: (babor|estribor)$/.exec(text)
    c.tiller=cana?(cana[1]?1:.5)*(cana[2]==='babor'?-1:1):rueda?(rueda[1]?1:.5)*(rueda[2]==='babor'?1:-1):plain?(plain[1]==='babor'?.5:-.5):0
    const seeking=/^Amarre/.test(title),to=seeking&&/(\d+)° a (babor|estribor)/.exec(text)
    if(/Da la vuelta/.test(text))c.tiller=-1
    if(to)c.tiller=(to[2]==='babor'?1:-1)*Math.min(1,to[1]/40)
    e.lever=seeking?.24:/Atrás muy despacio/.test(text)?-.16:/Atrás despacio/.test(text)?-.3:/Atrás un toque/.test(text)?-.14:/Avante un toque/.test(text)?.2:/Avante para volver|Avante sin miedo/.test(text)?.4:/Da atrás|atrás para volver/.test(text)?-.35:/Reduce|paralelo/.test(text)?.05:/muy despacio|toque avante/.test(text)?.12
      :/Punto muerto|Pulsa|Para salir|Motor en/.test(text)?0:/Avante despacio|la popa se abre/.test(text)?.25
      :/separ/.test(text)?-.45:/^1/.test(title)?.18:0
    if(/Pulsa Dar|ulsa Largar/.test(text))lineOrder(s)?.run()
  }
  return {s,c,knocks,way,moor,said}
}
test('navegando libre se amarra en cada plaza de Vigo y Baiona y se vuelve a salir, con los dos barcos',()=>{
  const bad=[]
  for(const boat of ['oceanis','j80'])for(const place of Object.keys(heads))for(const way of heads[place].ways)
    for(const [wind,from] of [[0,0],[7,330],[8,200],[10,90]])for(const turn of [-15,10]){
      const k=way==='starboard'?-1:1,{off,back}=heads[place]
      const s=way==='stern'?motoring(boat,place,way,1,-22,turn,0):motoring(boat,place,way,k*off,back,turn)
      const at=[boat,place,way,wind,from,turn].join(' ')
      const r=follow(s,harbourStay(),{wind,from})
      if(!r.moor||r.way!==way||r.s.berth||r.s.damage||r.knocks)bad.push(at+' '+JSON.stringify({moor:!!r.moor,way:r.way,still:!!r.s.berth,knocks:r.knocks,damage:r.s.damage,said:r.said}))
    }
  assert.deepEqual(bad,[])
})

test('desde fuera del puerto, las indicaciones llevan por la bocana hasta el amarre',()=>{
  for(const boat of ['oceanis','j80'])for(const [place,x,z] of [['vigo',520,60],['vigo',330,60],['baiona',-9380,13320],['baiona',-9560,13330]])for(const from of [0,150]){
    const s=Object.assign(motoring(boat,place,'port',0,0),{x,z,heading:120}),at=[boat,place,x,z,from].join(' ')
    const r=follow(s,harbourStay(),{wind:9,from,seconds:500})
    assert.ok(r.moor&&!s.berth,at+' '+r.said)
    assert.equal(s.damage,0,at)
  }
})
test('solo se ofrece amarre con las velas abajo, sin ancla y en un barco con motor',()=>{
  const c=defaults(),at=(boat='j80')=>motoring(boat,'baiona','port',13,40)
  const offered=s=>{const stay=harbourStay();stay.update(s,c);return !!s.berth||!!stay.words(s)}
  assert.ok(offered(at()))
  assert.ok(!offered({...at(),rig:setTo('full')}))
  assert.ok(!offered({...at(),anchor:{}}))
  assert.ok(!offered({...at(),x:-6000,z:1000}))
  const s=at()
  s.boat='ilca'
  assert.ok(!offered(s))
  // Hoisting on the way in calls the crew off.
  const going=at(),stay=harbourStay()
  stay.update(going,c)
  assert.ok(going.berth)
  going.rig=setTo('full')
  assert.equal(stay.update(going,c),undefined)
  assert.equal(going.berth,undefined)
})
test('tras largar cabos no se ofrece otra vez la plaza hasta alejarse',()=>{
  const s=motoring('j80','baiona','port',13,40),stay=harbourStay()
  follow(s,stay)
  assert.ok(!s.berth&&!moored(s)&&!stay.words(s))
  s.x+=70
  stay.update(s,defaults())
  assert.ok(s.berth||stay.words(s))
})
test('el barco sigue amarrado al volver otro día y aguanta 30 nudos',()=>{
  for(const boat of ['oceanis','j80'])for(const place of Object.keys(heads))for(const way of heads[place].ways){
    const k=way==='starboard'?-1:1,at=[boat,place,way].join(' '),stay=harbourStay()
    const s=way==='stern'?motoring(boat,place,way,0,-22,0,0):motoring(boat,place,way,k*heads[place].off,heads[place].back)
    follow(s,stay,{until:(_,title)=>/^Amarrado/.test(title)})
    const kept=keepStay(s)
    assert.deepEqual(kept,{place,way},at)
    const voyage=unpack(JSON.stringify(pack(s,defaults(),{place:0,tide:'0',light:'day',assist:'auto',berth:kept})))
    const back=boardAgain(voyage)
    assert.ok(!contact(back,height,solids),at)
    back.berth=readStay(voyage.berth,back)
    assert.ok(moored(back),at)
    const again=harbourStay(),c={...defaults(),wind:30,from:(s.heading+90)%360,sheet:4},h=impactHistory(),near=solids.filter(o=>Math.hypot(o.x-s.x,o.z-s.z)<60)
    for(let i=0;i<60*60;i++){
      const before={x:back.x,z:back.z,heading:back.heading}
      step(back,c,1/60)
      resolveContact(back,before,height,[...near,again.update(back,c)],h)
    }
    assert.match(again.words(back).title,/^Amarrado en/,at)
    assert.equal(back.damage,0,at)
    assert.ok(Math.abs(alongside(back,back.berth).gap)<1.2,at)
  }
})
test('una nota de amarre dañada o lejos de la plaza se descarta',()=>{
  const s=motoring('j80','vigo','port',3,0,0,0)
  assert.ok(readStay({place:'vigo',way:'port'},s))
  for(const v of [undefined,null,7,'vigo',{},{place:'toString',way:'port'},{place:'vigo',way:'starboard'},{place:'baiona',way:'port'}])assert.equal(readStay(v,s),undefined,JSON.stringify(v))
  assert.equal(readStay({place:'vigo',way:'port'},{...s,rig:setTo('full')}),undefined)
})
test('con caña, la orden va a la banda contraria que con rueda',()=>{
  assert.equal(helmWords('Ponte paralelo: rueda a estribor'),'Ponte paralelo: caña a babor')
  assert.equal(helmWords('Rueda a babor: la popa se abre'),'Caña a estribor: la popa se abre')
  assert.equal(helmWords('Avante para volver a enfilar y toda la rueda a babor'),'Avante para volver a enfilar y toda la caña a estribor')
  assert.equal(helmWords('Proa 10° a babor del pantalán: estribor'),'Proa 10° a babor del pantalán: caña a babor')
  assert.equal(helmWords('Buen rumbo. Mantén la rueda'),'Buen rumbo. Mantén la caña')
  assert.equal(helmWords('Atrás despacio y rueda al medio'),'Atrás despacio y caña al medio')
})
