import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {beacons,shining} from '../src/beacons.ts'
import {caseIds,character,going,key,lessons,lit,markTypes,parse,periodOf,progress,ships,sitting} from '../src/noche.ts'
import {clearance,nightPassage,passageMarks,passageStart} from '../src/noche-travesia.ts'
import {defaults,start,step} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'

const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
const tones=(kind,relative)=>lit(kind,relative).map(l=>l.tone).sort().join(' ')

test('El ritmo de cada faro se dice como lo escribe la carta',()=>{
  const short=name=>character(beacons.find(b=>b.name===name).rhythm).short.replace('\u00a0',' ')
  assert.equal(short('Cabo Home'),'Fl 3s')
  assert.equal(short('Punta Subrido'),'Oc 6s')
  assert.equal(short('Punta Robaleira'),'Fl(2) 7,5s')
  assert.equal(short('Monte Faro'),'Fl(2) 8s')
  assert.equal(short('A Guía'),'Oc(2+1) 20s')
  assert.equal(short('Cabo Silleiro'),'Fl(2+1) 15s')
  assert.equal(short('Museo do Mar'),'F')
})
test('Cada faro se mira desde el agua, sin monte por medio y desde donde alumbra',async()=>{
  const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(await read('vigo'),(await read('harbours'))+'\n'+await read('cies'))
  const of=name=>beacons.find(b=>b.name===name),home=of('Cabo Home'),rear=of('Punta Subrido')
  const bearing=(a,b)=>(Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI+360)%360
  for(const q of lessons[0].cases){
    const b=of(q.beacon),d=Math.hypot(b.x-q.x,b.z-q.z),top=Math.max(b.y,height(b.x,b.z)+3)
    assert.equal(height(q.x,q.z),0,q.beacon+': el ojo está en tierra')
    for(let t=0;t<d-40;t+=10){
      const k=t/d
      assert.ok(3+(top-3)*k>height(q.x+(b.x-q.x)*k,q.z+(b.z-q.z)*k),q.beacon+': lo tapa el monte')
    }
  }
  // The rear light of the range shows to the north-west only.
  const eye=lessons[0].cases.find(q=>q.beacon==='Punta Subrido')
  assert.ok(Math.abs(bearing(eye,rear)-bearing(home,rear))<20)
})
test('Las boyas llevan el color y el ritmo de la región A',()=>{
  const flashes=kind=>{
    const {rhythm}=markTypes[kind],period=periodOf(rhythm)
    let count=0,before=false
    for(let t=-.01;t<period-.02;t+=.01){const on=shining(rhythm,t)>.5;if(on&&!before)count++;before=on}
    return [count,Math.round(period*10)/10]
  }
  assert.deepEqual(flashes('norte'),[1,1])
  assert.deepEqual(flashes('este'),[3,10])
  assert.deepEqual(flashes('sur'),[7,15])
  assert.deepEqual(flashes('oeste'),[9,15])
  assert.equal(flashes('peligro')[0],2)
  assert.deepEqual(flashes('aguas'),[1,10])
  assert.equal(flashes('canal-babor')[0],3)
  assert.ok(markTypes.sur.rhythm.at(-1)[0]>=2&&markTypes.aguas.rhythm[0][0]>=2,'un destello largo dura dos segundos o más')
  assert.equal(markTypes.babor.tone,'red')
  assert.equal(markTypes.estribor.tone,'green')
  for(const k of ['norte','este','sur','oeste','peligro','aguas'])assert.equal(markTypes[k].tone,'white')
  assert.equal(markTypes.especial.tone,'yellow')
})
test('Cada luz se ve solo en su sector (regla 21)',()=>{
  assert.equal(tones('motor',0),'green red white')
  assert.equal(tones('motor',60),'green white')
  assert.equal(tones('motor',-60),'red white')
  assert.equal(tones('motor',111),'green white')
  assert.equal(tones('motor',114),'white')
  assert.equal(tones('motor',180),'white')
  assert.equal(tones('vela',30),'green')
  assert.equal(tones('vela',-180),'white')
  assert.equal(tones('buque',-20),'red white white')
  assert.equal(tones('arrastre',-90),'green red white')
  assert.equal(tones('pesca',150),'red white white')
  assert.equal(tones('singobierno',200),'red red')
  assert.equal(tones('fondeado',-120),'white')
  const [fore,aft]=ships.buque.lamps
  assert.ok(aft.y>fore.y&&aft.z>fore.z,'la luz de tope de popa va más alta')
  for(const [kind,upper,lower] of [['arrastre','green','white'],['pesca','red','white']]){
    const [a,b]=ships[kind].lamps
    assert.deepEqual([a.tone,b.tone],[upper,lower])
    assert.ok(a.y>b.y)
  }
})
test('Los faroles guardan las distancias del anexo I del RIPA',()=>{
  const side=kind=>ships[kind].lamps.find(l=>l.from===-2).y
  for(const kind of ['arrastre','pesca']){
    const [a,b]=ships[kind].lamps,gap=a.y-b.y
    assert.ok(gap>=1,'2 i) ii): un metro entre las dos')
    assert.ok(b.y-side(kind)>=2*gap,'2 j): la baja, al doble de esa distancia sobre los costados')
  }
  const [r1,r2]=ships.singobierno.lamps
  assert.ok(r1.y-r2.y>=1)
  assert.ok(ships.motor.lamps[0].y-side('motor')>=1,'2 d)')
  const {lamps:[fore,aft],length}=ships.buque
  assert.ok(aft.y-fore.y>=4.5,'2 a) ii)')
  assert.ok(aft.z-fore.z>=length/2&&fore.z<=-length/4,'3 a)')
  assert.ok(side('buque')<=fore.y*.75&&ships.buque.lamps[2].z>=fore.z,'2 g) y 3 b)')
})
test('La luz de costado dice hacia dónde va',()=>{
  assert.equal(going(-60),'izquierda')
  assert.equal(going(60),'derecha')
  assert.equal(going(0),'viene')
  assert.equal(going(170),'aleja')
})
test('Cada pregunta tiene una sola respuesta entre las opciones',()=>{
  assert.equal(new Set(caseIds).size,caseIds.length)
  for(const l of lessons)for(const q of l.cases){
    assert.equal(q.options.filter(o=>o===q.right).length,1,q.id)
    assert.equal(new Set(q.options).size,q.options.length,q.id)
    assert.ok(q.why.length)
  }
  // Two marks of one question never share both colour and rhythm.
  const of=name=>Object.values(markTypes).find(m=>m.name===name)
  for(const q of lessons.flatMap(l=>l.cases).filter(q=>q.id.startsWith('boya-'))){
    const looks=q.options.map(o=>of(o).tone+JSON.stringify(of(o).rhythm))
    assert.equal(new Set(looks).size,looks.length,q.id)
  }
  for(const q of lessons[0].cases){
    const looks=q.options.map(o=>o.split(' · ')[1])
    assert.equal(new Set(looks).size,3,q.id)
  }
})
test('Un fallo vuelve a salir y la lección acaba con todo acertado',()=>{
  for(const lesson of lessons){
    const turn=sitting(lesson,seeded(7))
    let n=0
    assert.equal(turn.answer('nada'),false)
    while(turn.current){assert.ok(++n<40);assert.equal(turn.answer(turn.current.right),true)}
    assert.equal(turn.misses,1)
    assert.equal(n,lesson.cases.length)
    assert.equal(turn.progress,1)
  }
})
test('El progreso se guarda y un dato dañado se descarta',()=>{
  let saved
  const store={getItem:k=>k===key?saved??null:null,setItem:(k,v)=>{saved=v}}
  const marks=progress(store,()=>5)
  marks.note('boya-sur',false);marks.note('boya-sur',true);marks.pass('canal',3);marks.pass('canal',1);marks.pass('travesia',0)
  const again=progress(store)
  assert.deepEqual(again.record.cases['boya-sur'],{ok:1,ko:1,at:5})
  assert.equal(again.best('canal'),1)
  assert.ok(again.passed('travesia'))
  assert.equal(again.known(),1)
  for(const bad of ['','{','[]','{"v":2}','null'])assert.deepEqual(parse(bad),{v:1,cases:{},lessons:{}})
  assert.deepEqual(parse('{"v":1,"cases":{"otra":{"ok":1,"ko":0,"at":1},"boya-sur":{"ok":-1,"ko":0,"at":1}},"lessons":{"canal":7}}'),{v:1,cases:{},lessons:{}})
})

/** Sails the passage doing only what the text says, a little late. */
function sail(boat,{obeys=()=>true}={}){
  const s={...start(boat),...passageStart(),boat},c=defaults(),p=nightPassage()
  let order='',seconds=0,held=0
  for(;seconds<900&&!p.score.done;seconds+=1/60){
    if(Math.round(seconds*60)%30===0)order=p.score.task
    const m=/(caña|rueda) a (babor|estribor)/.exec(order)
    held=m&&obeys(p.score.step)?(m[2]==='estribor'?1:-1)*(m[1]==='rueda'?-1:1)*.35:0
    c.tiller=held
    c.sheet=coach(s,c).sheet
    step(s,c,1/60,0)
    p.update(s,c)
  }
  return {p,seconds,s}
}
test('Quien solo obedece el texto llega sin fallos',()=>{
  // The passage is sailed in the J/80; the wheel of the Oceanis checks the words.
  for(const boat of ['j80','oceanis']){
    const {p,seconds,s}=sail(boat)
    if(process.env.TRAZA)console.log(boat,seconds,JSON.stringify(p.checks))
    assert.ok(p.score.done,boat+' no llega: '+p.score.hint+' · '+p.score.task+' en '+Math.round(s.x)+','+Math.round(s.z))
    assert.deepEqual(p.checks.filter(k=>!k.ok),[],boat)
    assert.equal(p.checks.length,5)
    assert.ok(seconds<600,boat+' tarda '+seconds)
  }
})
test('No apartarse del arrastrero cuenta como fallo',()=>{
  const {p}=sail('j80',{obeys:step=>step!==4})
  assert.ok(p.checks[3]&&!p.checks[3].ok,JSON.stringify(p.checks))
  assert.ok(clearance>=50)
})
test('Las marcas de la travesía dejan pasar entre ellas',()=>{
  const [red,green]=passageMarks
  assert.ok(red.z<green.z,'entrando hacia el este, la roja queda al norte, a babor')
  assert.ok(green.z-red.z>40)
})
