import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot,waterSpeed} from '../src/sim.ts'
import {bails,canMend,dark,faultOf,fills,flood,holeHull,kinds,mend,wired} from '../src/faults.ts'
import {calm,mishaps,previewMishap} from '../src/mishaps.ts'
import {clears,closes,drift,lasts,left,reach,rollIn,thickness} from '../src/fog-bank.ts'
import {boardAgain,pack,unpack} from '../src/saved.ts'

const sail=(s,seconds,each)=>{
  const c={...defaults(),from:(s.heading+100)%360,sheet:50}
  for(let i=0;i<60*seconds;i++){step(s,c,1/60);each?.(s)}
  return s
}
// Sigue al pie de la letra el texto del aviso: se para, repara y vuelve a navegar.
function crew(s){
  assert.match(kinds[s.fault].tip,/parad|Párate/i,'el aviso dice que hay que parar')
  s.rig.plan='down';s.rig.main=s.rig.jib=0
  let t=0
  const c={...defaults(),from:(s.heading+100)%360}
  while(!canMend(s)&&t++<60*120){step(s,c,1/60);flood(s,1/60)}
  assert.ok(canMend(s),'parado a los '+(t/60).toFixed(0)+' s')
  let working=true,spent=0
  while(s.fault&&working&&spent++<60*60){working=mend(s,1/60);flood(s,1/60)}
  return spent/60
}

test('vía de agua: un golpe fuerte a proa la abre; la arena y la popa, no',()=>{
  const s=start('j80')
  assert.ok(!holeHull(s,{loss:5,arm:2,reason:'Colisión'}),'golpe flojo')
  assert.ok(!holeHull(s,{loss:20,arm:-3,reason:'Colisión'}),'a popa es cosa del timón')
  assert.ok(!holeHull(s,{loss:20,arm:2,reason:'Colisión',bank:{sand:true}}),'arena')
  assert.ok(holeHull(s,{loss:12,arm:2,reason:'Colisión'})&&s.fault==='leak')
  assert.ok(!holeHull(s,{loss:12,arm:2,reason:'Colisión'}),'una sola avería a la vez')
})
test('vía de agua: el barco se llena, se frena, y parado se tapona y se achica',()=>{
  const dry=sail({...start('oceanis'),speed:3},90)
  const wet=sail({...start('oceanis'),speed:3,fault:'leak'},90,s=>flood(s,1/60))
  assert.ok(Math.abs(wet.bilge-90/fills)<.01,'agua '+wet.bilge)
  assert.ok(waterSpeed(wet)<waterSpeed(dry)*.8&&waterSpeed(wet)>waterSpeed(dry)*.55,waterSpeed(wet)/knot+' frente a '+waterSpeed(dry)/knot)
  for(let i=0;i<60*fills;i++)flood(wet,1/60)
  assert.equal(wet.bilge,1,'no pasa de lleno ni se hunde')
  const spent=crew(wet)
  assert.ok(!wet.fault&&spent>18&&spent<24,'taponada en '+spent+' s')
  assert.ok(wet.bilge>0,'aún queda agua')
  for(let i=0;i<60*bails;i++)flood(wet,1/60)
  assert.equal(wet.bilge,0)
  assert.ok(!canMend(wet),'nada más que reparar')
})
test('fallo eléctrico: solo en barcos con batería, apaga los equipos y se arregla parado',()=>{
  assert.ok(wired(start('j80'))&&wired(start('oceanis'))&&!wired(start('ilca'))&&!wired(start('cat16')))
  const s=sail({...start('j80'),speed:3,fault:'electric'},20)
  assert.ok(dark(s)&&!dark(start('j80')))
  assert.ok(!canMend(s),'navegando no se repara')
  const fine=sail({...start('j80'),speed:3},20)
  assert.ok(Math.abs(waterSpeed(s)-waterSpeed(fine))<1e-9,'el barco navega igual')
  crew(s)
  assert.ok(!s.fault&&!dark(s))
})
test('niebla súbita: se cierra, se sale navegando o pasa sola',()=>{
  const s={...start('j80'),speed:3,time:100}
  let bank=rollIn(s)
  assert.equal(thickness(bank,s.time),0)
  assert.ok(thickness(bank,s.time+closes/2)>.3&&thickness(bank,s.time+closes/2)<.7)
  assert.equal(thickness(bank,s.time+closes),1)
  // Navegando a cinco nudos se sale del banco antes de que pase.
  let t=0
  const c={...defaults(),from:(s.heading+100)%360,sheet:50}
  while(bank&&!bank.end&&t++<60*400){step(s,c,1/60);bank=drift(bank,s)}
  assert.ok(bank?.end&&left(bank,s)===0&&t/60<lasts,'fuera a los '+(t/60).toFixed(0)+' s')
  assert.ok(Math.hypot(s.x-bank.x,s.z-bank.z)>=reach)
  assert.ok(thickness(bank,bank.end+clears/2)<.7)
  s.time=bank.end+clears
  assert.equal(drift(bank,s),undefined)
  assert.equal(thickness(undefined,s.time),0)
  // Parado, levanta sola.
  const still={...start('j80'),time:0}
  let waits=rollIn(still)
  still.time=lasts-1
  assert.ok(!drift(waits,still).end)
  still.time=lasts
  assert.ok(drift(waits,still).end===lasts)
  still.time=lasts+clears
  assert.equal(drift(waits,still),undefined)
})
test('el sorteo: de tarde en tarde, solo con el reloj en marcha, y sin electricidad en la vela ligera',()=>{
  const rolls=[.5,.99,.5,0,.5,.34,.5,.67]
  let i=0
  const lottery=mishaps(()=>rolls[i++%rolls.length])
  const s=start('j80')
  const wait=(ready,seconds,boat=s,foggy=false)=>{
    for(let k=0;k<60*seconds;k++){const got=lottery.update(boat,ready,1/60,foggy);if(got)return {got,at:k/60}}
    return {}
  }
  assert.equal(wait(false,3600).got,undefined,'parado el reloj no pasa nada')
  const first=wait(true,3600)
  assert.equal(first.got,'fog')
  assert.ok(first.at>=calm[0]&&first.at<=calm[1],'a los '+first.at)
  assert.equal(wait(true,3600).got,'leak')
  assert.equal(wait(true,3600).got,'electric')
  const seen=new Set()
  const dinghy=mishaps(Math.random)
  for(let n=0;n<40;n++)for(let k=0;k<calm[1]+1;k++){const got=dinghy.update(start('ilca'),true,1,true);if(got){seen.add(got);break}}
  assert.deepEqual([...seen],['leak'],'láser con niebla ya puesta')
  const staged=mishaps()
  staged.reset(previewMishap('electrico'))
  let got
  for(let k=0;k<60*7&&!got;k++)got=staged.update(s,true,1/60)
  assert.equal(got,'electric')
  assert.equal(previewMishap('via'),'leak')
  assert.equal(previewMishap('niebla'),'fog')
  assert.equal(previewMishap('orcas'),undefined)
})
test('la vía de agua y el agua embarcada se guardan con la travesía',()=>{
  const s={...start('j80'),fault:'leak',bilge:.4}
  const extras={place:0,tide:'',light:'',assist:''}
  const back=boardAgain(unpack(JSON.stringify(pack(s,defaults(),extras))))
  assert.equal(back.fault,'leak')
  assert.equal(back.bilge,.4)
  assert.equal(faultOf('electric'),'electric')
  assert.equal(faultOf('toString'),undefined)
  const bad=JSON.stringify({...pack(s,defaults(),extras),bilge:7})
  assert.equal(unpack(bad),undefined)
  assert.equal(boardAgain(unpack(JSON.stringify(pack(start('j80'),defaults(),extras)))).bilge,0)
})
