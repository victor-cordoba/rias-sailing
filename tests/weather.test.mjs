import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {presets} from '../src/sky-studies.ts'
import {marineSky} from '../src/marine-sky.ts'
import {solarVector} from '../src/solar.ts'
import {forks,gusting,lightning,slot,sound,squall,strike,wrapped} from '../src/storm.ts'

const vigo=[42.244,-8.728]
test('Hora · el sol del amanecer sale bajo por el este y el de la puesta cae por el oeste',()=>{
  const dawn=solarVector(Date.parse(presets.dawn.utc),...vigo),dusk=solarVector(Date.parse(presets.sunset.utc),...vigo)
  assert.ok(dawn.x>.8&&dawn.y>.02&&dawn.y<.15)
  assert.ok(dusk.x<-.8&&dusk.y>0&&dusk.y<.15)
})
test('Cielo · niebla y tormenta van cubiertas, y la niebla cierra más que la bruma',()=>{
  // Above this density the scene drops the direct sun and its shadows.
  for(const name of ['fog','storm'])assert.ok(presets[name].fog>.0002)
  for(const name of ['dawn','noon','afternoon','sunset','night'])assert.ok(presets[name].fog<.0002)
  assert.ok(presets.fog.fog>presets.mist.fog*4)
  // At half a mile, fog leaves less than a third of the far shore.
  assert.ok(Math.exp(-((926*presets.fog.fog)**2))<.3)
  assert.ok(presets.storm.share<1&&presets.fog.share<1)
})
test('Cielo · la tormenta pinta nubes oscuras y la niebla las tapa',()=>{
  const {dome,paint}=marineSky(),data=dome.material.map.image.data
  const sun=new T.Vector3(-.6,.3,.7).normalize()
  const grey=()=>{
    let sum=0,low=255,high=0
    // The upper half of the panorama: well clear of the horizon.
    for(let i=0;i<data.length/2;i+=4){
      const v=data[i+1]
      sum+=v;low=Math.min(low,v);high=Math.max(high,v)
    }
    return {mean:sum/(data.length/8),spread:high-low}
  }
  const of=name=>{
    const s=presets[name]
    paint(new T.Color(s.horizon),new T.Color(s.zenith),sun,new T.Color(s.glow),s.cloud,false,s.look==='mist',false,s.look==='storm',s.veil)
    return grey()
  }
  const storm=of('storm'),fog=of('fog'),mist=of('mist')
  assert.ok(storm.mean<mist.mean-60)
  assert.ok(storm.spread>25)
  assert.ok(fog.spread<mist.spread)
})
test('Rayos · casi siempre oscuro, destellos breves y siempre los mismos',()=>{
  let lit=0,strikes=0,on=false,peak=0
  const step=.01,span=slot*200
  for(let t=0;t<span;t+=step){
    const level=lightning(t)
    assert.ok(level>=0&&level<=1)
    assert.equal(level,lightning(t))
    if(level>0)lit++
    if(level>.5&&!on)strikes++
    on=level>.2
    peak=Math.max(peak,level)
  }
  assert.ok(lit*step/span<.08)
  assert.ok(peak>.8)
  // Between one and three flickers per slot that has a strike.
  assert.ok(strikes>100&&strikes<400)
})
test('Lluvia · las gotas rodean siempre al ojo y no se mueven con él',()=>{
  for(const eye of [-5000,0,12.3,90210.7])for(const seed of [0,.31,.999]){
    const v=wrapped(seed,-9.5*77.7,eye,26)
    assert.ok(v>=-13&&v<13)
    // The same drop, seen a step to the side, stays at its place.
    const moved=wrapped(seed,-9.5*77.7,eye+1,26)
    assert.ok(Math.abs((eye+v)-(eye+1+moved))%26<1e-6||Math.abs(Math.abs((eye+v)-(eye+1+moved))-26)<1e-6)
  }
})
test('Truenos · cada rayo cae a entre medio kilómetro y cinco y medio, y su trueno tarda lo que tarda el sonido',()=>{
  let near=0,far=0,inCloud=0,total=0
  for(let n=0;n<400;n++){
    let hit
    for(let t=n*slot;t<(n+1)*slot&&!hit;t+=.05)hit=strike(t)
    if(!hit)continue
    total++
    assert.ok(hit.distance>=500&&hit.distance<=5500)
    assert.ok(hit.bearing>=0&&hit.bearing<360)
    const wait=hit.distance/sound
    assert.ok(wait>1.4&&wait<16.1)
    // The same strike keeps its place while it lasts.
    const later=strike((n+1)*slot-.001)
    assert.equal(later?.distance,hit.distance)
    assert.equal(later?.bearing,hit.bearing)
    if(hit.distance<1500)near++
    if(hit.distance>3500)far++
    if(!hit.bolt)inCloud++
  }
  assert.ok(near>total*.2&&far>total*.15)
  assert.ok(inCloud>total*.15&&inCloud<total*.45)
})
test('Rayos · el canal baja de la nube al mar y sus ramas se apagan antes',()=>{
  for(const n of [1,4,17,230]){
    const pieces=forks(n),channel=pieces.filter(p=>p.glow===1)
    assert.ok(pieces.length<=70)
    assert.equal(channel[0].y0,1)
    assert.ok(Math.abs(channel.at(-1).y1)<1e-9)
    for(const p of pieces){
      assert.ok(p.y1<p.y0)
      assert.ok(Math.abs(p.u1)<.9)
      if(p.glow<1)assert.ok(p.y1>0)
    }
    assert.deepEqual(forks(n),pieces)
  }
})
test('Rachas · el viento elegido sube hasta dos quintos y vuelve a su valor',()=>{
  let low=1,high=0,blowing=0
  for(let t=0;t<600;t+=.5){
    const v=squall(t)
    assert.ok(v>=0&&v<=1)
    low=Math.min(low,v);high=Math.max(high,v)
    if(v>.5)blowing++
    const wind=gusting(20,t)
    assert.ok(wind>=20&&wind<=28.0001)
  }
  assert.equal(low,0)
  assert.ok(high>.95)
  // It blows hard for between a fifth and a half of the time.
  assert.ok(blowing/1200>.2&&blowing/1200<.5)
})
