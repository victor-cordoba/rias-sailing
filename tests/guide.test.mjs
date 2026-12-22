import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
  remainingTour,milesLeft,crossing,islands,atlantic,inlet,homeward,toVigo,
  breeze,createGuide,crossingTraffic,departure,passage,beyondRodas,beyondFaro,returnToVigo,beyondVigo,beyondSimon,
  vigoBaiona,rodasBaiona,continueAt
} from '../src/guide.ts'
import {halfSpan,pylon,rande,starts} from '../src/navigation.ts'
import {bridgeLight} from '../src/bridge-light.ts'
import {landmarks,sightline} from '../src/landmarks.ts'
import {defaults,start,step} from '../src/sim.ts'
import {logFix} from '../src/route.ts'

test('El piloto gobierna sin desplazar el barco por su cuenta y cambia de tramo a cinco metros',()=>{
  const pilot=createGuide(),s={...start(),...departure},c={...defaults(),...breeze}
  const before={...s}
  pilot.steer(s,c)
  assert.deepEqual(s,before)
  assert.ok(c.tiller>0&&c.tiller<=1)
  assert.equal(c.wind,12)
  assert.equal(c.from,345)
  for(const p of passage){
    assert.equal(pilot.target,p)
    pilot.check({...s,x:p.x+5.1,z:p.z})
    assert.equal(pilot.target,p)
    pilot.check({...s,x:p.x+5,z:p.z})
  }
  assert.ok(pilot.done)
})

test('El mismo piloto a ritmo normal y agrupado llega a la misma posición',()=>{
  function run(batch){
    const pilot=createGuide(),s={...start(),...departure},c={...defaults(),...breeze}
    for(let i=0;i<60000;i+=batch)for(let n=0;n<batch;n++){
      pilot.steer(s,c)
      step(s,c,1/60)
      pilot.check(s)
    }
    assert.equal(pilot.leg,2)
    return s
  }
  assert.deepEqual(run(1),run(480))
})

test('El piloto cede el paso a un ferri que cruza y no reacciona a los muelles ni al que se aleja',()=>{
  const s={...start(),heading:0,speed:3}
  const ferry={x:-110,z:-60,radius:4.65,vx:4.4,vz:0}
  assert.equal(crossingTraffic(s,[ferry]),-1)
  assert.equal(crossingTraffic(s,[{...ferry,x:110,vx:-4.4}]),1)
  assert.equal(crossingTraffic(s,[{...ferry,vx:-4.4}]),0)
  assert.equal(crossingTraffic(s,[{x:0,z:-60,radius:4.65}]),0)
  const free=createGuide(),warned=createGuide(),a={...defaults(),...breeze},b={...a}
  Object.assign(s,{x:passage[0].x,z:passage[0].z+900})
  Object.assign(ferry,{x:s.x-110,z:s.z-60})
  free.steer(s,a)
  warned.steer(s,b,[ferry])
  assert.equal(b.sheet,88)
  // Away from the ferry to port: the bow goes to starboard.
  assert.ok(b.tiller<a.tiller)
})

test('La derrota conserva la salida hasta Cíes y limita la memoria en viajes largos',()=>{
  const track=[]
  for(let x=0;x<=25000;x++)logFix(track,{x,z:0})
  assert.equal(track.length,6251)
  assert.equal(track[0].x,0)
  for(let x=25004;x<=100000;x+=4)logFix(track,{x,z:0})
  assert.ok(track.length<=8192)
  assert.equal(track[0].x,0)
  assert.equal(track.at(-1).x,100000)
  assert.equal(track.at(-2).x,99996)
  assert.ok(track.every((p,i)=>!i||p.x>track[i-1].x))
})

test('El tablero afecta al agua en la dirección del sol y se refleja según la mirada',()=>{
  const {x,z}=rande
  const up={x:0,y:1,z:0},west={x:-.8,y:.6,z:0}
  const down={x:0,y:-1,z:0}
  assert.ok(bridgeLight(up,1)(x,z,down,0)<.6)
  assert.equal(bridgeLight(west,1)(x,z,down,0),1)
  const east=x+46*.8/.6
  assert.ok(bridgeLight(west,1)(east,z,down,0)<.6)
  assert.ok(bridgeLight(up,1)(east,z,west,1)<.55)
  assert.equal(bridgeLight(up,1)(east,z,west,0),1)
  assert.equal(bridgeLight(up,1)(0,0,west,1),1)
})

test('Cangas · escala única, navegación de vuelta y rumbo inicial independiente de la escuela',()=>{
  const pilot=createGuide(crossing)
  assert.equal(crossing.start.name,'Vigo · Náutico')
  assert.equal(crossing.wind.from,32)
  const stopped=[]
  for(const p of crossing.legs){
    const reached=pilot.check({...start(),x:p.x,z:p.z})
    if(reached?.stop)stopped.push(reached.name)
    assert.equal(pilot.check({...start(),x:p.x,z:p.z}),undefined)
  }
  assert.deepEqual(stopped,['Cangas'])
  assert.ok(pilot.done)
  assert.equal(crossing.legs.at(-1).card,'Vigo')
  assert.equal(createGuide().tour.start.name,'San Simón')
})

test('La demora se mide desde el ojo y no gira con el casco',()=>{
  const eye={x:150,y:2.1,z:-60}
  const a=sightline(eye,landmarks[0])
  assert.ok(a.bearing>149&&a.bearing<151&&a.pitch>0)
  assert.equal(sightline(eye,{...landmarks[0],x:150,z:-100}).bearing,0)
  assert.equal(sightline(eye,{...landmarks[0],x:151,z:-60}).bearing,90)
})

test('Rodas · la continuación mantiene posición, derrota y velocidad y solo se ofrece en destino',()=>{
  const s={...start(),x:atlantic.start.x+4.9,z:atlantic.start.z,time:7500,heading:261,speed:3.1}
  const copy={...s}
  const g=beyondRodas(s)
  assert.equal(g.tour,atlantic)
  assert.equal(g.leg,0)
  assert.deepEqual(s,copy)
  assert.throws(()=>beyondRodas({...s,x:s.x+1}),/Rodas/)
})

test('Faro de Cíes · el regreso invierte las puertas sin perder la arrancada del casco',()=>{
  const s={...start(),x:homeward.start.x+5,z:homeward.start.z,time:8835,heading:275,speed:3.2}
  const before={...s},g=beyondFaro(s)
  assert.deepEqual(s,before)
  assert.throws(()=>beyondFaro({...s,z:s.z+.1}),/Faro/)
  assert.equal(g.tour,homeward)
  assert.deepEqual(g.tour.wind,{from:192,wind:12})
  assert.equal(atlantic.wind.from,345)
  assert.deepEqual(g.tour.legs.slice(0,-1),atlantic.legs.slice(0,-1).reverse())
  for(const goal of homeward.legs)g.check({...s,x:goal.x,z:goal.z})
  assert.ok(g.done)
  const last=homeward.legs.at(-1)
  assert.equal(beyondRodas({...s,x:last.x,z:last.z}).tour,atlantic)
})

test('Dos pilonos en el mismo eje del vano y dos visuales distintas desde la ría',()=>{
  const north=pylon(-1),south=pylon(1)
  assert.ok(Math.abs(Math.hypot(north.x-south.x,north.z-south.z)-2*halfSpan)<1e-6)
  const eye={...passage[1],y:2.1}
  for(const [id,angle] of [[27,78],[28,114]]){
    const {bearing}=sightline(eye,landmarks[id])
    assert.ok(Math.abs(bearing-angle)<1)
  }
})

test('Escalas en Vigo y San Simón sin mover la embarcación ni modificar el reloj',()=>{
  const s={...start(),x:inlet.start.x-4.8,z:inlet.start.z,time:3200,heading:101}
  const before={...s},a=beyondVigo(s)
  assert.deepEqual(s,before)
  assert.equal(a.tour,inlet)
  assert.equal(inlet.wind.from,165)
  assert.equal(inlet.legs[1],passage[0])
  assert.throws(()=>beyondSimon(s),/San Simón/)
  const end={...s,x:departure.x,z:departure.z-4.99,time:6500,heading:41}
  const snapshot={...end},b=beyondSimon(end)
  assert.equal(b.tour,islands)
  assert.equal(b.tour.wind.from,345)
  assert.deepEqual(end,snapshot)
  assert.throws(()=>beyondVigo(end),/Vigo/)
})

test('El regreso desde Rodas acepta la llegada del Freu y enlaza con Vigo',()=>{
  const s={...start(),...homeward.legs.at(-1),heading:341,speed:2.7,time:9750}
  const before={...s},g=returnToVigo(s)
  assert.deepEqual(s,before)
  assert.equal(g.tour,toVigo)
  assert.equal(g.target.name,'Náutico de Vigo')
  assert.throws(()=>returnToVigo({...s,x:s.x-6}),/Rodas/)
  assert.equal(beyondVigo({...s,...g.target}).tour,inlet)
})

test('Baiona · escala común, continuación en el lugar y reinicio desde el origen del circuito',()=>{
  const stop=starts.find(s=>s.name==='Baiona · Monterreal')
  for(const [tour,origin] of [[vigoBaiona,inlet.start],[rodasBaiona,atlantic.start]]){
    assert.equal(tour.start,origin)
    const s={...start(),x:origin.x+4.9,z:origin.z,time:8830,heading:341,speed:3.2}
    const before={...s},pilot=continueAt(s,tour)
    assert.deepEqual(s,before)
    assert.throws(()=>continueAt({...s,x:s.x+.2},tour),/continuar/)
    const stops=[]
    for(const p of tour.legs){
      const reached=pilot.check({...s,x:p.x,z:p.z})
      assert.equal(reached,p)
      if(!reached.stop)continue
      stops.push(reached.card)
      assert.deepEqual([p.x,p.z],[stop.x,stop.z])
      assert.equal(pilot.check(p),undefined)
      assert.ok(remainingTour(p,tour.legs,pilot.leg)>0)
      assert.equal(createGuide(tour).leg,0)
    }
    assert.deepEqual(stops,['Baiona'])
    assert.ok(pilot.done)
    const last=tour.legs.at(-1)
    assert.deepEqual([last.x,last.z],[origin.x,origin.z])
    assert.equal(continueAt({...s,x:last.x,z:last.z},tour).leg,0)
  }
})

test('El piloto compensa el abatimiento del ILCA en ambas amuras',()=>{
  const pilot=createGuide(vigoBaiona),c={...defaults(),...vigoBaiona.wind}
  const s={...start('ilca'),x:pilot.target.x,z:pilot.target.z+100,heading:0}
  for(const leeway of [-3,0,3]){
    pilot.steer({...s,leeway},c)
    assert.equal(c.tiller,leeway/15)
  }
})

test('Paseos · millas hasta el final por todos los tramos, incluso ida y vuelta',()=>{
  for(const tour of [crossing,islands,atlantic,inlet,homeward,toVigo,vigoBaiona,rodasBaiona]){
    const p=tour.legs
    let pos=tour.start,last=remainingTour(pos,p)
    assert.ok(last>1000)
    for(let i=0;i<p.length;i++){
      const d=Math.hypot(pos.x-p[i].x,pos.z-p[i].z)
      const after=remainingTour(p[i],p,i+1)
      assert.ok(Math.abs(last-d-after)<1e-7)
      const midway={x:(pos.x+p[i].x)/2,z:(pos.z+p[i].z)/2}
      assert.ok(Math.abs(remainingTour(midway,p,i)-last+d/2)<1e-7)
      assert.ok(after<last)
      last=after
      pos=p[i]
    }
    assert.equal(milesLeft(last),'0,000 mn')
  }
  assert.equal(milesLeft(1852*1.18),'1,180 mn')
  assert.equal(milesLeft(1852*1.18-3.24),'1,178 mn')
})
