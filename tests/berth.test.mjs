import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot} from '../src/sim.ts'
import {detent,idle,screwTurn,together,turnShaft} from '../src/engine.ts'
import {alongside,berthStart,docking,fendered,lineOrder,throwLine,abreast} from '../src/berth.ts'
import {impactHistory,resolveContact} from '../src/contact-response.ts'
import {setTo} from '../src/reef.ts'

function motoring(boat,lever,seconds,{tiller=0,wind=0,speed=0}={}){
  const s={...start(boat),rig:setTo('down'),engine:{...idle(),lever},speed},c={...defaults(),wind,tiller,sheet:4}
  const from=s.heading
  for(let i=0;i<seconds*60;i++)step(s,c,1/60)
  return {s,turn:((s.heading-from+540)%360)-180}
}
test('el motor mueve el barco avante y atrás, y al ponerlo en punto muerto sigue la arrancada',()=>{
  for(const [boat,top] of [['oceanis',6.9],['j80',5.4]]){
    assert.ok(Math.abs(motoring(boat,1,90).s.speed/knot-top)<.3,boat)
    const back=motoring(boat,-1,60).s.speed/knot
    assert.ok(back<-2.3&&back>-top*.65,boat+' '+back)
    const glide=motoring(boat,0,8,{speed:1.2}).s.speed
    assert.ok(glide>.4&&glide<1.2,boat+' '+glide)
  }
  const stop=motoring('oceanis',-1,6,{speed:2*knot}).s.speed
  assert.ok(stop<.1,'atrás frena: '+stop)
})
test('atrás la popa cae a babor; avante, la hélice gobierna sin arrancada',()=>{
  assert.ok(motoring('oceanis',-.6,5).turn>4,'la proa cae a estribor')
  assert.ok(Math.abs(motoring('j80',-.6,5).turn)<2.5)
  assert.ok(motoring('oceanis',.4,5,{tiller:-1}).turn>8)
  assert.ok(screwTurn('oceanis',-1,2.5,0)===0&&screwTurn('oceanis',.5,0,1)<0)
  assert.equal(detent(.1),0)
  assert.equal(detent(-1),-1)
  assert.ok(together(3,3)<4&&together(2,-1)===1)
  const e={lever:-1,power:1}
  let least=1
  for(let i=0;i<240;i++){turnShaft(e,1/60);least=Math.min(least,Math.abs(e.power))}
  assert.ok(e.power<-.95&&least<.02,'pasa por punto muerto')
})
test('sin motor nada cambia y con él el viento abate el casco',()=>{
  const {s}=motoring('oceanis',0,20,{wind:12})
  assert.ok(Math.hypot(s.x,s.z)>1.5&&Math.hypot(s.x,s.z)<9)
})

// Quien solo lee el texto de la práctica y tarda en reaccionar.
function lesson(wind,from,{hurry=false,seconds=300,way='port',place='school'}={}){
  const s=Object.assign(start(),berthStart(15,way,place)),c={...defaults(),wind,from,sheet:4},m=docking(),h=impactHistory()
  const pier=[fendered(s.berth)]
  let open=0
  for(let i=0;i<60*seconds&&!m.score.done;i++){
    const before={x:s.x,z:s.z,heading:s.heading},text=m.score.task,e=s.engine
    step(s,c,1/60)
    if(resolveContact(s,before,()=>-20,pier,h)?.loss)m.knock()
    m.update(s,c)
    const a=alongside(s,s.berth)
    if(m.phase==='swing')open=Math.min(open,a.skew)
    if(i%42)continue
    c.tiller=(/toda la rueda/.test(text)?2:1)*(/: (rueda a )?estribor|[Rr]ueda a estribor/.test(text)?-.5:/[Rr]ueda a babor|: babor/.test(text)?.5:0)
    e.lever=hurry?.6:/Atrás muy despacio/.test(text)?-.16:/Atrás despacio/.test(text)?-.3:/Atrás un toque/.test(text)?-.14:/Avante un toque/.test(text)?.2:/Avante para volver|Avante sin miedo/.test(text)?.4:/Da atrás/.test(text)?-.35:/Reduce|paralelo/.test(text)?.05:/muy despacio|toque avante/.test(text)?.12
      :/Punto muerto|Pulsa|Para salir|Motor en/.test(text)?0:/Avante despacio|la popa se abre/.test(text)?.25
      :/separ/.test(text)?-.45:m.phase==='approach'?.18:0
    if(m.phase==='fast')assert.ok(Math.abs(a.gap)<1&&Math.abs(a.aft)<1.2&&Math.abs(s.speed)<.2,'amarrado: '+JSON.stringify(a))
    if(/Pulsa Dar|ulsa Largar/.test(text))lineOrder(s)?.run()
  }
  return {s,m,open}
}
test('se atraca, se amarra y se sale con el esprín leyendo solo las indicaciones',()=>{
  for(const [wind,from] of [[0,15],[7,15],[7,60],[7,330],[10,105],[10,285]]){
    const {s,m,open}=lesson(wind,from),at=wind+' '+from
    assert.ok(m.score.done,at+' '+m.phase+' '+m.score.task)
    assert.equal(s.damage,0,at)
    assert.ok(m.grade.knots<1.25&&m.grade.knocks===0,at)
    assert.ok(open<-20,'el esprín abre la popa')
    assert.match(m.score.task,/limpio/)
  }
})
test('entrar con mucho gas golpea el pantalán',()=>{
  const {s,m}=lesson(0,15,{hurry:true,seconds:60})
  assert.ok(!m.score.done&&m.phase==='approach')
  const berth=berthStart(15).berth,b={...start('oceanis'),berth}
  b.heading=berth.heading-90
  const h=berth.heading*Math.PI/180
  b.x=berth.x+8*Math.cos(h);b.z=berth.z+8*Math.sin(h);b.speed=2
  let loss=0
  for(let i=0;i<300;i++){
    const before={x:b.x,z:b.z,heading:b.heading}
    b.x-=Math.cos(h)*b.speed/60;b.z-=Math.sin(h)*b.speed/60
    loss+=resolveContact(b,before,()=>-20,[fendered(berth)],undefined)?.loss??0
    if(loss)break
  }
  assert.ok(loss>0&&s)
})
test('los cabos sujetan el barco contra el viento',()=>{
  const s=Object.assign(start(),berthStart(15)),b=s.berth,h=b.heading*Math.PI/180
  Object.assign(s,{x:b.x+(abreast+.2)*Math.cos(h),z:b.z+(abreast+.2)*Math.sin(h),speed:0,engine:idle()})
  for(let i=0;i<4;i++)throwLine(s,b,i)
  const c={...defaults(),wind:20,from:(b.heading-90+360)%360,sheet:4}
  for(let i=0;i<60*60;i++)step(s,c,1/60)
  const a=alongside(s,b)
  assert.ok(a.gap>0&&a.gap<1.2&&Math.abs(a.skew)<12,JSON.stringify(a))
  assert.ok(b.lines.some(l=>l.pull>.1))
})
test('se atraca por estribor leyendo solo las indicaciones',()=>{
  for(const [wind,from] of [[0,15],[7,15],[7,60],[7,330],[10,105],[10,285]]){
    const {s,m,open}=lesson(wind,from,{way:'starboard'}),at=wind+' '+from
    assert.ok(m.score.done,at+' '+m.phase+' '+m.score.task)
    assert.equal(s.damage,0,at)
    assert.ok(m.grade.knots<1.25&&m.grade.knocks===0,at)
    assert.ok(open<-20,'el esprín abre la popa')
    assert.match(m.score.task,/limpio/)
  }
})
test('se entra de popa, se amarra con el muerto y se sale avante',()=>{
  for(const [wind,from] of [[0,15],[7,15],[7,60],[7,330],[10,105],[10,285]]){
    const {s,m}=lesson(wind,from,{way:'stern'}),at=wind+' '+from
    assert.ok(m.score.done,at+' '+m.phase+' '+m.score.task+' '+JSON.stringify(alongside(s,s.berth)))
    assert.equal(s.damage,0,at)
    assert.ok(m.grade.knots<1&&m.grade.knocks===0,at+' '+JSON.stringify(m.grade))
    assert.match(m.score.task,/limpio/)
  }
})
