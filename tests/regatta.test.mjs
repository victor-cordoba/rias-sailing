import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {alpha,breeze,closeHauled,countdown,course,crossing,heading,lineUp,markGate,pins,progress,raceLog,raceWind,regattaStep,score,separation,signals,startBoat,startLine,windward} from '../src/regatta.ts'
import {start,step,rad,signed} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {findContact} from '../src/navigation.ts'
import {raceView} from '../src/rivals.ts'

function shift(p,h,m){
  return {x:p.x+m*Math.sin(h*rad),z:p.z-m*Math.cos(h*rad)}
}
test('Regata · dos extremos, arco de aproximación, salida y llegada en sentidos opuestos',()=>{
  assert.ok(Math.abs(separation(...pins)-72)<1e-8)
  const h=startBoat().heading,back=shift(startLine,h,-2),front=shift(startLine,h,2)
  assert.ok(crossing(back,front,0).valid)
  assert.equal(crossing(front,back,0),undefined)
  assert.ok(crossing(front,back,3).valid)
  assert.equal(crossing(back,front,3),undefined)
  for(const side of [-37,37]){
    const p=markGate(0,side)
    assert.equal(crossing(shift(p,h,-2),shift(p,h,2),0).valid,false)
  }
  for(const i of [1,2]){
    const normal=heading(course[i],markGate(i,15))-90
    for(const side of [-12,2,9,39,48]){
      const p=markGate(i,side),a=shift(p,normal,-5),b=shift(p,normal,3)
      const pass=crossing(a,b,i)
      assert.equal(pass.valid,side===9||side===39)
      assert.ok(Math.abs(pass.f-.625)<1e-8)
      assert.equal(crossing(b,a,i),undefined)
    }
  }
})

test('Salida anticipada · cuenta la proa, hay que regresar y no vale atajar a meta',()=>{
  const s=startBoat(),p=progress(),h=s.heading
  const prev={heading:h,...shift(startLine,h,-4.01)}
  Object.assign(s,shift(startLine,h,-3.99),{time:countdown+.001})
  score(p,prev,s)
  assert.ok(p.recall)
  assert.equal(p.leg,0)
  const before={...startLine}
  const race=lineUp()
  Object.assign(race.player,p)
  assert.equal(signals(race,s).title,'Salida anticipada')
  assert.deepEqual(startLine,before)
  const saved={...s}
  Object.assign(s,prev,{time:11})
  score(p,saved,s)
  assert.ok(!p.recall)
  Object.assign(s,saved,{time:12})
  score(p,prev,s)
  assert.equal(p.leg,1)
  Object.assign(s,prev,{time:20})
  score(p,saved,s)
  assert.equal(p.leg,1)
  assert.equal(p.finish,Infinity)
})

test('Manga completa · las referencias se pueden seguir sin abordar ni tocar una boya',()=>{
  const race=lineUp(),s=startBoat(),c={...breeze,sheet:33,tiller:0}
  assert.equal(signals(race,s).title,'Salida en 10 s · J/80')
  assert.equal(race.rivals.length,3)
  assert.equal(signals(race,{...s,time:countdown-1e-12}).title.startsWith('¡Salida!'),true)
  const atStart=startBoat()
  let end
  const flew=new Set()
  for(let n=0;n<60*520;n++){
    const previous={...s}
    if(!end)Object.assign(c,raceWind(s.time))
    if(n%10===0){
      const desired=heading(s,signals(race,s).target)
      c.tiller=-Math.max(-1,Math.min(1,signed(desired-s.heading)/22))
      c.sheet=coach(s,c).sheet
      // The pupil only does what the screen says.
      // Past the line it comes down, as the button offers.
      const {hint,title}=signals(race,s)
      if(hint.includes('Iza el spinnaker'))s.kite.up=true
      if(title.startsWith('Meta'))s.kite.up=false
    }
    if(!end)step(s,c,regattaStep)
    race.tick(end?undefined:s)
    if(!end&&s.kite.fill>.9)flew.add(race.player.leg+(s.kite.side>0?' estribor':' babor'))
    if(!end&&s.kite.hoist)assert.ok(race.player.leg>1,'Spinnaker en la ceñida a '+s.time)
    if(!end){
      for(const r of race.rivals){
        assert.equal(r.c.wind,c.wind)
        assert.equal(r.c.from,c.from)
      }
      if(findContact(s,()=>0,race.contacts))assert.fail('Contacto del jugador a '+s.time)
      score(race.player,previous,s)
      if(race.player.leg===4)end={...race.player}
    }
    for(let i=0;i<3;i++){
      const {s:other}=race.rivals[i]
      assert.ok(other.x>480&&other.x<960&&other.z> -750&&other.z< -230)
      if(findContact(other,()=>0,race.contacts.slice(0,4+3*i)))assert.fail('Solape de flota a '+other.time)
    }
  }
  assert.ok(end&&end.finish>320&&end.finish<350)
  // Up after A, across the bow in the gybe at B, and down past the line.
  assert.deepEqual(new Set([...flew].map(leg=>leg[0])),new Set(['2','3']))
  assert.equal(new Set([...flew].map(leg=>leg.slice(2))).size,2)
  assert.equal(s.kite.up,false)
  assert.equal(race.rank(s),1)
  assert.ok(signals(race,s).title.includes('Meta'))
  assert.equal(signals(race,s).hint,'')
  for(const r of race.rivals){
    assert.equal(r.p.leg,4)
    assert.ok(r.p.finish<410)
    assert.ok(r.s.speed<.02)
  }
  score(race.player,atStart,start())
  assert.deepEqual(race.player,end)
  assert.deepEqual(lineUp().player,progress())
  assert.deepEqual(startBoat(),atStart)
})

test('Regata · la primera boya exige ceñir y virar, y cada bordo respeta el viento',()=>{
  assert.ok(Math.abs(signed(heading(startLine,alpha)-breeze.from))<1)
  assert.equal(signed(startBoat().heading-breeze.from),-closeHauled)
  // A mark dead upwind: hold either tack, then tack once it is laid.
  assert.equal(windward({heading:335},15,15),335)
  assert.equal(windward({heading:55},15,15),55)
  assert.equal(windward({heading:335},15,15,true),55)
  assert.equal(windward({heading:55},325,15),325)
  assert.equal(windward({heading:335},150,15),150)
  const race=lineUp()
  const tacks=race.rivals.map(()=>0),sides=race.rivals.map(()=>-1)
  for(let n=0;n<60*225;n++){
    race.tick()
    race.rivals.forEach(({s,c,p},i)=>{
      const twa=signed(s.heading-c.from),side=Math.abs(twa)<25?sides[i]:Math.sign(twa)
      if(p.leg===1&&side!==sides[i])tacks[i]++
      sides[i]=side
    })
  }
  assert.ok(tacks.every(n=>n>=2&&n<=4))
  assert.ok(race.rivals.every(r=>r.p.leg===2))
})

test('Regata · un trimado descuidado deja al jugador último, sin abordajes',()=>{
  const race=lineUp(),s=startBoat(),c={...breeze,sheet:13,tiller:0}
  for(let n=0;n<60*440;n++){
    const prev={...s}
    Object.assign(c,raceWind(s.time))
    if(n%10===0){
      c.tiller=-Math.max(-1,Math.min(1,signed(heading(s,signals(race,s).target)-s.heading)/22))
      c.sheet=Math.max(4,coach(s,c).sheet-9)
    }
    step(s,c,regattaStep)
    race.tick(s)
    if(findContact(s,()=>0,race.contacts))assert.fail('Contacto del jugador a '+s.time)
    score(race.player,prev,s)
    if(race.player.leg===4)break
  }
  assert.equal(race.player.leg,4)
  assert.equal(race.rank(s),4)
})

test('Regata · spinnaker de los rivales: sube tras A, traslucha en B, baja en meta y deja atrás a quien no lo iza',()=>{
  const race=lineUp(),s=startBoat(),c={...breeze,sheet:33,tiller:0}
  const sides=race.rivals.map(()=>new Set())
  let kept,back
  for(let n=0;n<60*520;n++){
    const prev={...s},racing=race.player.leg<4
    if(racing){
      Object.assign(c,raceWind(s.time))
      if(n%10===0){
        c.tiller=-Math.max(-1,Math.min(1,signed(heading(s,signals(race,s).target)-s.heading)/22))
        c.sheet=coach(s,c).sheet
      }
      step(s,c,regattaStep)
    }
    race.tick(racing?s:undefined)
    if(racing)score(race.player,prev,s)
    race.rivals.forEach((r,i)=>{
      const {kite}=r.s
      if(kite.hoist)assert.ok(r.p.leg>1,r.name+' lo lleva en la ceñida')
      if(kite.fill>.9){
        assert.ok(Math.abs(r.s.heel)<25,r.name+' se va de orzada')
        sides[i].add(Math.sign(kite.side))
      }
    })
    // A race put away on the first reach comes back with the sails set.
    if(!kept&&race.rivals.every(r=>r.p.leg===2&&r.s.kite.fill>.9)){
      kept=JSON.parse(JSON.stringify(raceLog(race)))
      back=lineUp(kept)
      for(let k=0;k<120;k++)back.tick()
    }
  }
  assert.equal(s.kite.hoist,0)
  assert.equal(race.rank(s),4)
  assert.ok(signals(race,s).hint==='')
  for(const [i,r] of race.rivals.entries()){
    assert.equal(sides[i].size,2)
    assert.equal(r.p.leg,4)
    assert.equal(r.s.kite.hoist,0)
  }
  assert.ok(back.rivals.every(r=>r.s.kite.up&&r.s.kite.hoist===1&&r.s.kite.fill>.9))
})

test('Regata · viento suave, compartido y reproducible desde la señal de salida',()=>{
  assert.deepEqual(raceWind(0),breeze)
  assert.deepEqual(raceWind(countdown),breeze)
  let previous=breeze,low=14,high=14,left=15,right=15
  for(let n=0;n<=60*360;n++){
    const w=raceWind(n*regattaStep)
    assert.ok(Math.abs(w.from-previous.from)<.01)
    assert.ok(Math.abs(w.wind-previous.wind)<.006)
    low=Math.min(low,w.wind)
    high=Math.max(high,w.wind)
    left=Math.min(left,w.from)
    right=Math.max(right,w.from)
    previous=w
  }
  assert.ok(low>=13.2&&low<13.6&&high>14.4&&high<=14.8)
  assert.ok(left>=12.5&&left<14&&right>16&&right<=17.5)
  const a=lineUp(),b=lineUp()
  for(let n=0;n<60*60;n++){
    const w=raceWind(a.rivals[0].s.time)
    a.tick()
    b.tick()
    for(const {c,p} of a.rivals){
      assert.equal(p.recall,false)
      assert.equal(c.from,w.from)
      assert.equal(c.wind,w.wind)
    }
  }
  assert.deepEqual(a.rivals,b.rivals)
  assert.ok(a.rivals.every(r=>r.p.leg===1))
  assert.ok(a.rivals.some(({c})=>!Number.isInteger(c.sheet)))
})

function directToB(turn,period){
  const race=lineUp(),s=startBoat(),c={...breeze,sheet:33,tiller:0}
  let clear=Infinity,yielded=false
  for(let n=0;n<60*240;n++){
    const prev={...s}
    Object.assign(c,raceWind(s.time))
    if(n%period===0){
      const leg=race.player.leg,mark=course[leg]
      // Continue directly to B when the bow scores A. The regular
      // sailing aid would keep rounding A on a 16 m tangent.
      const radius=leg===1?turn:leg===2?16:0
      const beat=leg<2&&separation(s,mark)>60
      const desired=beat?heading(s,signals(race,s).target):
        heading(s,mark)+Math.asin(Math.min(1,radius/separation(s,mark)))/rad
      c.tiller=-Math.max(-1,Math.min(1,signed(desired-s.heading)/22))
      c.sheet=coach(s,c).sheet
    }
    step(s,c,regattaStep)
    race.tick(s)
    score(race.player,prev,s)
    if(findContact(s,()=>0,race.contacts))assert.fail('Contacto al doblar A a '+s.time)
    if(race.player.leg===1&&race.rivals[0].room>.5)yielded=true
    for(let i=0;i<race.rivals.length;i++){
      const other=race.rivals[i].s
      if(race.player.leg===2)clear=Math.min(clear,separation(s,other))
      if(findContact(other,()=>0,race.contacts.slice(0,4+3*i)))assert.fail('Solape en A a '+other.time)
    }
  }
  assert.equal(race.player.leg,2)
  for(const r of race.rivals)assert.equal(r.p.leg,2)
  return {yielded,clear}
}

test('Regata · dejar espacio a quien cierra A por dentro y enfila B inmediatamente',()=>{
  const {yielded,clear}=directToB(10,10)
  assert.ok(yielded&&clear>8)
})

test('Regata · cambiar a B al puntuar A con correcciones cada medio segundo',()=>{
  assert.ok(directToB(16,30).clear>6)
})

test('Regata 3D · tres cascos sobre la misma marea, paños finitos y puertas de control',()=>{
  const race=lineUp(),scene=new T.Scene()
  const view=raceView(scene,race.rivals,null,null)
  const frame=new T.Matrix4(),p=new T.Vector3()
  for(const level of [0,.44,1.2]){
    race.tick()
    const x=666,z=-344
    view.draw(race,x,z,()=>level)
    scene.updateMatrixWorld()
    const hull=scene.getObjectByName('Cascos de regata')
    assert.equal(hull.count,3)
    race.rivals.forEach(({s},i)=>{
      hull.getMatrixAt(i,frame)
      p.setFromMatrixPosition(frame).applyMatrix4(hull.matrixWorld)
      assert.ok(p.distanceTo(new T.Vector3(s.x,level,s.z))<1e-5)
    })
    for(const part of ['Mayores de regata','Foques de regata']){
      const g=scene.getObjectByName(part).geometry
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
    }
  }
  // A spinnaker per crew in the same mesh, hidden while all are stowed.
  const kites=scene.getObjectByName('Spinnakers de regata')
  assert.equal(kites.visible,false)
  race.rivals[1].s.kite={up:true,hoist:1,fill:1,side:1}
  view.draw(race,666,-344,()=>0)
  assert.equal(kites.visible,true)
  const cloth=kites.geometry.attributes.position.array,third=cloth.length/3
  assert.ok(cloth.every(Number.isFinite)&&kites.geometry.attributes.normal.array.every(Number.isFinite))
  const tall=part=>{let low=Infinity,high=-Infinity;for(let i=part*third+1;i<(part+1)*third;i+=3){low=Math.min(low,cloth[i]);high=Math.max(high,cloth[i])}return high-low}
  assert.ok(tall(1)>7&&tall(0)===0&&tall(2)===0)
  race.rivals[1].s.kite={up:false,hoist:0,fill:0,side:0}
  view.draw(race,666,-344,()=>0)
  assert.equal(kites.visible,false)
  const guide=scene.getObjectByName('Puerta activa')
  assert.equal(guide.count,36)
  race.player.leg=1
  view.draw(race,666,-344,()=>0)
  assert.equal(guide.count,21)
  race.player.leg=4
  view.draw(race,666,-344,()=>0)
  assert.equal(guide.visible,false)
})