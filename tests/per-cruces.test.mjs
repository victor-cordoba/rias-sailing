import test from 'node:test'
import assert from 'node:assert/strict'
import {aftermath,bearing,boomFor,caseIds,crafts,crossings,deadline,encounter,heelFor,key,meeting,merge,overtakes,parse,progress,reasons,rules,sitting,tack,verdict} from '../src/per-cruces.ts'

const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
const memory=(text)=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v},get text(){return saved}}}
const all=crossings.flatMap(l=>l.cases.map(c=>({lesson:l,c,e:encounter(c)})))
/** Las tres lecciones entre veleros y las tres con barcos a motor. */
const sailing=all.filter(x=>['distinta','misma','alcance'].includes(x.lesson.id))
const powered=all.filter(x=>!sailing.includes(x))
const by=id=>all.find(x=>x.c.id===id).e
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)

test('Bandas contrarias: se aparta quien recibe el viento por babor (regla 12 a i)',()=>{
  // Viento del norte. Uno hace rumbo nordeste y lo recibe por babor.
  const port={x:0,z:0,heading:50,speed:3},starboard={x:60,z:0,heading:310,speed:3}
  assert.equal(tack(0,port.heading),-1)
  assert.equal(tack(0,starboard.heading),1)
  assert.deepEqual(verdict(0,port,starboard),{rule:'12ai',gives:'me'})
  assert.deepEqual(verdict(0,starboard,port),{rule:'12ai',gives:'them'})
})
test('Misma banda: se aparta el de barlovento (regla 12 a ii)',()=>{
  // Viento del norte, los dos por estribor. El de más al norte está a barlovento.
  const up={x:0,z:-40,heading:250,speed:3},down={x:-10,z:0,heading:310,speed:3}
  assert.deepEqual(verdict(0,up,down),{rule:'12aii',gives:'me'})
  assert.deepEqual(verdict(0,down,up),{rule:'12aii',gives:'them'})
  // Con viento del sur se invierte: ahora el del sur es el de barlovento.
  assert.equal(verdict(180,{...up,heading:110},{...down,heading:50}).gives,'them')
})
test('Alcanza quien llega desde más de 22,5 grados a popa del través y gana (regla 13)',()=>{
  const slow={x:0,z:0,heading:0,speed:2}
  const at=deg=>({x:Math.sin(deg*Math.PI/180)*40,z:-Math.cos(deg*Math.PI/180)*40,heading:0,speed:4})
  assert.ok(overtakes(at(180),slow))
  assert.ok(overtakes({...at(120),heading:300},slow),'a 30 grados a popa del través')
  assert.ok(!overtakes({...at(105),heading:290},slow),'a 15 grados a popa del través aún cruza')
  assert.ok(!overtakes({...at(180),speed:1.5},slow),'por la popa pero sin ganarle')
  // La regla 13 manda sobre la 12: alcanza amurado a estribor a uno amurado a babor.
  const fast={x:0,z:40,heading:20,speed:4},ahead={x:0,z:0,heading:340,speed:2}
  assert.equal(tack(180,fast.heading),1)
  assert.equal(tack(180,ahead.heading),-1)
  assert.deepEqual(verdict(180,fast,ahead),{rule:'13',gives:'me'})
  assert.deepEqual(verdict(180,ahead,fast),{rule:'13',gives:'them'})
})
test('Cada lección plantea su regla, con casos de ceder y de seguir a rumbo',()=>{
  assert.deepEqual(crossings.map(l=>l.id),['distinta','misma','alcance','categorias','motor','canal'])
  assert.equal(new Set(caseIds).size,caseIds.length)
  for(const l of crossings.slice(0,3)){
    const es=l.cases.map(encounter)
    for(const e of es)assert.equal(e.rule,l.rule,e.case.id)
    assert.equal(es.filter(e=>e.gives==='me').length,2,l.id)
    assert.equal(es.filter(e=>e.gives==='them').length,2,l.id)
    assert.ok(l.brief.endsWith('.')&&l.about.endsWith('.'))
  }
  // Los casos que enseñan que el alcance manda sobre la amura.
  assert.deepEqual([by('alcanzo-estribor').tacks,by('alcanzo-estribor').gives],[{me:1,them:-1},'me'])
  assert.deepEqual([by('me-alcanzan-babor').tacks,by('me-alcanzan-babor').gives],[{me:-1,them:1},'them'])
  assert.deepEqual(by('estribor-largo').tacks,{me:1,them:-1})
})
test('Entre veleros, sin maniobrar hay riesgo de abordaje, y la maniobra deja bien franco al otro',()=>{
  for(const {c,e} of sailing){
    assert.ok(e.risk<6,c.id+' riesgo '+e.risk.toFixed(1))
    const far=gap(e.start.me,e.start.them)
    assert.ok(far>38&&far<200,c.id+' separación inicial '+far.toFixed(0))
    for(const act of [2.5,8,deadline]){
      const m=e.manoeuvre(act)
      assert.ok(m,c.id)
      assert.ok(m.least>15,c.id+' a los '+act+' s pasa a '+m.least.toFixed(1)+' m con '+m.way)
      // El que sigue a rumbo no cambia rumbo ni velocidad (regla 17).
      const holder=e.gives==='me'?'them':'me',end=e.at(act+aftermath,act)[holder]
      assert.equal(end.heading,e.start[holder].heading)
      assert.equal(end.speed,e.start[holder].speed)
      const giver=e.at(act+aftermath,act)[e.gives]
      assert.ok(giver.heading!==e.start[e.gives].heading||giver.speed<e.start[e.gives].speed,c.id)
      // Quien se aparta no vira ni traslucha para hacerlo.
      assert.equal(tack(e.from,giver.heading),e.tacks[e.gives],c.id)
    }
    assert.deepEqual(e.at(0),e.start)
    assert.ok(deadline+aftermath<=meeting+2)
  }
})
test('El otro velero queda a la vista al empezar: nunca justo detrás de la vela',()=>{
  for(const {c,e} of all){
    const b=bearing(e.start.me,e.start.them)
    assert.ok(Number.isFinite(b),c.id)
    if(e.rule==='13')assert.equal(Math.abs(b)>112.5,e.gives==='them',c.id+' marcación '+b.toFixed(0))
  }
})
test('La botavara va a sotavento y el barco escora hacia ella',()=>{
  // Viento por estribor: en el juego, botavara y escora negativas.
  assert.ok(boomFor(0,300)<0&&heelFor(0,300)<0)
  assert.ok(boomFor(0,60)>0&&heelFor(0,60)>0)
  assert.ok(Math.abs(boomFor(0,315))<Math.abs(boomFor(0,270))&&Math.abs(boomFor(0,270))<Math.abs(boomFor(0,200)))
})
test('La explicación nombra las bandas y a quien se aparta, y las citas son del RIPA',()=>{
  for(const {c,e} of sailing){
    const text=reasons(e).join(' ')
    assert.match(text,e.gives==='me'?/: tú\.|apartas tú/:/él[.,]/,c.id)
    if(e.rule==='12ai')assert.match(text,/bandas contrarias/)
    if(e.rule==='12aii')assert.match(text,e.gives==='me'?/barlovento del otro/:/sotavento del otro/)
    if(e.gives==='them')assert.match(text,/mantienes rumbo y velocidad/)
  }
  assert.match(rules['12ai'].text,/el que lo reciba por babor se mantendrá apartado de la derrota del otro$/)
  assert.match(rules['12aii'].text,/el buque que esté a barlovento se mantendrá apartado de la derrota del que esté a sotavento$/)
  assert.match(rules['13'].text,/^No obstante lo dispuesto .* todo buque que alcance a otro se mantendrá apartado de la derrota del buque alcanzado$/)
  assert.match(rules['17'].text,/este último mantendrá su rumbo y velocidad$/)
  assert.match(rules['16'].text,/con anticipación suficiente y de forma decidida/)
})
test('Un fallo o quedarse sin tiempo vuelve a salir hasta acertar',()=>{
  const l=crossings[0],s=sitting(l,seeded(7))
  const first=s.current
  assert.equal(s.answer(undefined),false)
  assert.equal(s.misses,1)
  let turns=0,back=false
  while(!s.done&&turns++<20){
    const c=s.current
    if(c===first)back=true
    assert.equal(s.answer(encounter(c).right),true)
  }
  assert.ok(back&&s.done)
  assert.equal(s.progress,1)
  const wrong=sitting(l,seeded(3)),c=wrong.current
  assert.equal(wrong.answer(encounter(c).right==='cedo'?'sigo':'cedo'),false)
})
test('El progreso de los cruces se guarda, se limpia si está dañado y se junta',()=>{
  const store=memory(),marks=progress(store,()=>1000)
  marks.note('babor-cine',true)
  marks.note('babor-cine',false)
  marks.pass('distinta',2)
  marks.pass('distinta',1)
  assert.equal(marks.known(),1)
  assert.equal(marks.best('distinta'),1)
  assert.deepEqual(parse(store.text),{v:1,cases:{'babor-cine':{ok:1,ko:1,at:1000}},lessons:{distinta:{at:1000,best:1}}})
  assert.deepEqual(parse('{"v":1,"cases":{"babor-cine":{"ok":-1,"ko":0,"at":1},"otro":{"ok":1,"ko":0,"at":1}},"lessons":{"x":{"at":1,"best":0}}}'),{v:1,cases:{},lessons:{}})
  assert.deepEqual(parse('no'),{v:1,cases:{},lessons:{}})
  const other={v:1,cases:{'babor-cine':{ok:3,ko:0,at:5},alcanzo:{ok:1,ko:0,at:9}},lessons:{distinta:{at:2000,best:0},alcance:{at:9,best:0}}}
  const joined=merge(marks.record,other)
  assert.deepEqual(joined.cases['babor-cine'],{ok:3,ko:0,at:5})
  assert.deepEqual(joined.lessons,{distinta:{at:2000,best:0},alcance:{at:9,best:0}})
  assert.equal(key,'ria-per-cruces')
})

test('A vela, con motor y pesca: manda la categoría, no el viento (regla 18)',()=>{
  const me={x:0,z:0,heading:0,speed:3},them={x:60,z:-60,heading:270,speed:3}
  const says=(mine,theirs)=>{const v=verdict(300,me,them,mine,theirs);return v.rule+' '+v.gives}
  assert.equal(says('vela','motor'),'18a them')
  assert.equal(says('vela','pesquero'),'26e them')
  assert.equal(says('vela','pescando'),'18b3 me')
  assert.equal(says('vela','singobierno'),'18b1 me')
  // Las marcas son lo único que distingue al pesquero que pesca del que no.
  assert.deepEqual([crafts.pesquero.mark,crafts.pescando.mark,crafts.singobierno.mark],[undefined,'conos','bolas'])
  // Alcanzar obliga también al velero (regla 13).
  assert.deepEqual([by('vela-alcanza-motor').rule,by('vela-alcanza-motor').gives],['13','me'])
})
test('A motor: de frente caen los dos a estribor y al cruzarse se aparta quien ve al otro por estribor (reglas 14 y 15)',()=>{
  const me={x:0,z:0,heading:0,speed:3}
  const go=(x,z,heading)=>{const v=verdict(0,me,{x,z,heading,speed:3},'motor','motor');return v.rule+' '+v.gives}
  assert.equal(go(0,-100,180),'14 both')
  assert.equal(go(0,-100,172),'14 both')
  assert.equal(go(70,-70,270),'15 me')
  assert.equal(go(-70,-70,90),'15 them')
  const act=8
  for(const id of ['motor-de-frente','motor-casi-de-frente']){
    const e=by(id),end=e.at(act+aftermath,act)
    for(const who of ['me','them'])assert.ok(((end[who].heading-e.start[who].heading+360)%360)>30,id+' '+who+' cae a estribor')
    // Babor con babor: cada uno deja al otro por su babor.
    assert.ok(bearing(end.me,end.them)<0&&bearing(end.them,end.me)<0,id)
  }
  assert.equal(by('motor-por-estribor').manoeuvre(act).way,'turn+')
})
test('En el canal no se estorba al buque que solo cabe por dentro (regla 9)',()=>{
  const me={x:0,z:0,heading:0,speed:3},ship={x:-100,z:-100,heading:90,speed:4}
  // Fuera del canal, a motor y por babor, se apartaría el buque.
  assert.deepEqual(verdict(0,me,ship,'motor','buque'),{rule:'15',gives:'them'})
  assert.deepEqual(verdict(0,me,ship,'motor','buque',true),{rule:'9d',gives:'me'})
  assert.deepEqual(verdict(200,me,ship,'vela','buque',true),{rule:'9b',gives:'me'})
  const cross=by('canal-vela-lancha')
  assert.equal(cross.right,'sigo')
  assert.ok(Math.abs(Math.sin((cross.start.me.heading-cross.start.them.heading)*Math.PI/180))>.9,'la vela cruza el canal de verdad')
  // Quien espera al buque se queda fuera del canal.
  for(const id of ['canal-vela-buque','canal-motor-buque']){
    const e=by(id),a=e.start.them.heading*Math.PI/180
    for(const t of [deadline,deadline+aftermath]){
      const p=e.at(t,deadline).me
      assert.ok(Math.abs((p.x-e.centre.x)*Math.cos(a)+(p.z-e.centre.z)*Math.sin(a))>e.channel.half,id+' a los '+t+' s')
    }
  }
})
test('Los cruces con motor: respuesta entre las opciones, distancia de sobra y citas de su regla',()=>{
  const right={'vela-motor':'sigo','vela-pescando':'cedo','vela-pesquero':'sigo','vela-sin-gobierno':'cedo','vela-alcanza-motor':'cedo',
    'motor-de-frente':'estribor','motor-por-estribor':'estribor','motor-por-babor':'sigo','motor-casi-de-frente':'estribor','motor-me-alcanza':'sigo',
    'canal-vela-buque':'cedo','canal-vela-lancha':'sigo','canal-motor-buque':'cedo','canal-centro':'estribor','canal-arrimado':'sigo'}
  assert.deepEqual(Object.fromEntries(powered.map(x=>[x.c.id,x.e.right])),right)
  for(const {lesson,c,e} of powered){
    assert.ok(e.options.includes(e.right),c.id)
    if(c.aside===undefined)assert.ok(e.risk<6,c.id)
    for(const act of [2.5,8,deadline])assert.ok(e.manoeuvre(act).least>18,c.id+' a los '+act+' s')
    assert.ok(rules[e.rule].cite.startsWith('Regla ')&&!/[.»]$/.test(rules[e.rule].text),c.id)
    const text=reasons(e).join(' ')
    if(e.gives==='me')assert.match(text,/apartas tú|: tú\./,c.id)
    if(e.gives==='both')assert.match(text,/los dos a estribor/,c.id)
    if(c.craft.me==='motor')assert.doesNotMatch(text,/recibe el viento/,c.id)
    assert.ok(lesson.close.rules.every(r=>rules[r]))
  }
})
