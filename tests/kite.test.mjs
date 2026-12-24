import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot,wave,apparent} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {kiteWords,stowed} from '../src/kite-trim.ts'
import * as T from 'three/webgpu'
import {afloat,placeHull} from '../src/player-boat.ts'
import {leeSheet,lazySheet,sheetEnd} from '../src/kite-sheets.ts'
import {station} from '../src/hull.ts'
import {kiteShape,kiteGrid} from '../src/kite.ts'
import {attic,designs,girth,isDesign,locker} from '../src/kite-art.ts'

function sail(twa,wind,up,{side=1,boat='j80',seconds=45,hold=true}={}){
  const s=start(boat),c={...defaults(),wind},course=s.heading
  c.from=(course+side*twa+360)%360
  s.kite.up=up
  for(let i=0;i<seconds*60;i++){
    c.sheet=coach(s,c).sheet
    const off=((s.heading-course+540)%360)-180
    c.tiller=hold?Math.max(-1,Math.min(1,off*.07+s.yaw*.02)):0
    step(s,c,1/60)
  }
  return {s,c,knots:s.speed/knot,off:((s.heading-course+540)%360)-180}
}
test('el spinnaker corre de través largo a aleta y estorba en ceñida',()=>{
  for(const side of [-1,1]){
    for(const twa of [120,140])assert.ok(sail(twa,12,true,{side}).knots>sail(twa,12,false,{side}).knots*1.15,twa+' '+side)
    assert.ok(sail(60,12,true,{side}).knots<sail(60,12,false,{side}).knots-.6)
    const {s}=sail(130,12,true,{side})
    assert.ok(s.kite.fill>.9&&s.kite.side*side<-.9,'porta a sotavento')
  }
})
test('en popa cerrada lo tapa la mayor',()=>{
  const {s,knots}=sail(175,12,true)
  assert.ok(s.kite.fill<.5&&knots<sail(150,12,true).knots-1)
})
test('con mucho viento cerca del través se va de orzada en las dos bandas',()=>{
  for(const side of [-1,1]){
    assert.ok(side*sail(110,22,true,{side}).off>6)
    assert.ok(Math.abs(sail(110,22,false,{side}).off)<3)
    assert.ok(Math.abs(sail(140,18,true,{side}).off)<4,'abierto se gobierna')
  }
})
test('se iza y se arría en segundos, y arriado no cambia nada',()=>{
  const {s,c}=sail(130,12,true)
  s.kite.up=false
  for(let i=0;i<5*60;i++)step(s,c,1/60)
  assert.deepEqual(s.kite,stowed())
  const cat=sail(130,12,true,{boat:'oceanis'}).s
  assert.equal(cat.kite.hoist,0)
})
test('cambia de banda al trasluchar',()=>{
  const {s,c}=sail(150,10,true)
  const before=s.kite.side
  c.from=(s.heading-150+360)%360
  for(let i=0;i<8*60;i++){c.sheet=coach(s,c).sheet;step(s,c,1/60)}
  assert.ok(before*s.kite.side<-.8)
  assert.ok(s.kite.fill>.7)
})
test('el paño es finito, simétrico y no baja al agua',()=>{
  const size=kiteGrid.columns*kiteGrid.rows*3
  for(const hoist of [.01,.3,.7,1])for(const fill of [0,.5,1])for(const angle of [60,110,170]){
    const [a,b]=[1,-1].map(side=>{const out=new Float32Array(size);return {out,corners:kiteShape(out,{up:true,hoist,fill,side},angle*-side,3.2)}})
    for(let n=0;n<size;n+=3){
      assert.ok(Number.isFinite(a.out[n]+a.out[n+1]+a.out[n+2]))
      assert.ok(a.out[n+1]>.3,'altura '+a.out[n+1])
      assert.ok(Math.abs(a.out[n+1]-b.out[n+1])<1e-5&&Math.abs(a.out[n+2]-b.out[n+2])<1e-5)
    }
    assert.ok(a.corners.clew[0]>0&&b.corners.clew[0]<0)
  }
})
test('el mando explica qué le pasa',()=>{
  assert.match(kiteWords(stowed(),60,40),/Abre/)
  assert.match(kiteWords({up:true,hoist:.5,fill:0,side:1},120,90),/Izando/)
  assert.match(kiteWords({up:true,hoist:1,fill:.1,side:1},80,50),/Flamea/)
  assert.match(kiteWords({up:true,hoist:1,fill:.3,side:1},175,170),/mayor/)
})
test('al trasluchar el puño pasa por delante sin saltos',()=>{
  const size=kiteGrid.columns*kiteGrid.rows*3,last=new Float32Array(size),out=new Float32Array(size)
  let ahead=Infinity
  for(let i=0;i<=200;i++){
    const side=1-i/100
    const {clew,tack}=kiteShape(out,{up:true,hoist:1,fill:.3+.6*Math.abs(side),side},side>0?-165:165,4+i/100)
    ahead=Math.min(ahead,clew[2]-tack[2])
    if(i)for(let n=0;n<size;n++)assert.ok(Math.abs(out[n]-last[n])<.35,`salto ${Math.abs(out[n]-last[n])} en ${side}`)
    last.set(out)
  }
  assert.ok(ahead<-1,'no pasa por delante')
})
test('el patrón se cose a la anchura del paño',()=>{
  assert.ok(girth(0)>5.8&&girth(0)<6.5&&girth(.5)>girth(0)&&girth(1)<.3)
  assert.ok(isDesign('polbo')&&!isDesign('toString')&&!isDesign(3))
})
test('con mar, escora y trasluchada el paño no toca el agua',()=>{
  const size=kiteGrid.columns*kiteGrid.rows*3,out=new Float32Array(size),p=new T.Vector3()
  for(const [twa,wind,gybe] of [[120,10],[110,18],[150,20],[140,22,true]]){
    const s=start('j80'),c={...defaults(),wind},course=s.heading,boat=new T.Group()
    c.from=(course+twa)%360;s.kite.up=true
    let heel=0
    for(let i=0;i<50*60;i++){
      if(gybe&&i===25*60)c.from=(course-twa+360)%360
      c.sheet=coach(s,c).sheet
      const off=((s.heading-course+540)%360)-180
      c.tiller=Math.max(-1,Math.min(1,off*.07+s.yaw*.02))
      step(s,c,1/60)
      heel=Math.max(heel,Math.abs(s.heel))
      if(i%6||!s.kite.hoist)continue
      placeHull(boat,s,0,wave)
      kiteShape(out,s.kite,apparent(s,c).angle,s.time,afloat(boat,s,wave))
      for(let n=0;n<size;n+=3){
        p.fromArray(out,n).applyMatrix4(boat.matrixWorld)
        const over=p.y-wave(p.x,p.z,s.time,s.chop)
        assert.ok(over>.5,`a ${over} m del agua, segundo ${i/60}, viento ${wind}`)
      }
    }
    if(wind===18)assert.ok(heel>35,'debe probarse muy escorado')
  }
})
test('se ofrecen seis velas, sale el Sol de Cíes y las guardadas no se eligen',()=>{
  assert.deepEqual(Object.keys(designs),['sol','santiago','pinta','polbo','marejada','verbena'])
  assert.equal(locker.design,'sol')
  assert.equal(Object.keys(attic).length,5)
  for(const [id,{draw}] of Object.entries(attic))assert.ok(!isDesign(id)&&typeof draw==='function')
})
test('las dos escotas van del puño a su polea de popa por fuera del casco',()=>{
  const out=new Float32Array(kiteGrid.columns*kiteGrid.rows*3)
  for(const side of [-1,1])for(const [hoist,fill] of [[.3,0],[1,0],[1,1]]){
    const {clew}=kiteShape(out,{up:true,hoist,fill,side},-side*130,2)
    const row=3*(kiteGrid.rows-1)*kiteGrid.columns,foot=[]
    for(let i=11;i>=0;i--){const n=row+3*Math.round((kiteGrid.columns-1)*i/11);foot.push([out[n],out[n+1],out[n+2]])}
    const lee=leeSheet(side,clew,.02),lazy=lazySheet(-side,foot)
    assert.deepEqual(lee[0],clew)
    assert.ok(Math.hypot(...lazy[0].map((v,i)=>v-clew[i]))<1e-6,'sale del mismo puño')
    for(const [path,at] of [[lee,side],[lazy,-side]])assert.ok(Math.hypot(...path.at(-1).map((v,i)=>v-sheetEnd(at)[i]))<1e-9,'acaba en su polea')
    assert.ok(Math.min(...lazy.map(p=>p[2]))<Math.min(...foot.map(p=>p[2])),'rodea la vela por proa')
    for(const [x,y,z] of [...lee,...lazy]){
      assert.ok(Number.isFinite(x+y+z))
      if(z<-3.9||z>2.2||y>1.5)continue
      const {beam,sheer}=station(z)
      assert.ok(Math.abs(x)>=beam-.001&&y>sheer,`cruza la cubierta en ${z}`)
    }
  }
})
test('lleno flamean baluma y pujamen, y suelto el paño se recoge en pliegues',()=>{
  const {columns,rows}=kiteGrid,size=columns*rows*3,a=new Float32Array(size),b=new Float32Array(size)
  const at=(u,v)=>3*(Math.round(u*(columns-1))+Math.round((1-v)*(rows-1))*columns)
  const moved=(n)=>Math.hypot(a[n]-b[n],a[n+1]-b[n+1],a[n+2]-b[n+2])
  let leech=0,foot=0,belly=0
  for(let i=0;i<40;i++){
    kiteShape(a,{up:true,hoist:1,fill:1,side:1},-135,5+i*.05)
    kiteShape(b,{up:true,hoist:1,fill:1,side:1},-135,5.05+i*.05)
    leech=Math.max(leech,moved(at(1,.5)));foot=Math.max(foot,moved(at(.5,0)));belly=Math.max(belly,moved(at(.5,.5)))
  }
  assert.ok(leech>.012&&foot>.012,`baluma ${leech}, pujamen ${foot}`)
  assert.ok(belly<.03,'el centro de la vela no tiembla: '+belly)
  // Across the middle, the gathered cloth is much longer than its chord.
  const girthOf=fill=>{
    kiteShape(a,{up:true,hoist:1,fill,side:1},-100,5)
    let long=0
    for(let i=1;i<columns;i++){const n=at(i/(columns-1),.5),m=at((i-1)/(columns-1),.5);long+=Math.hypot(a[n]-a[m],a[n+1]-a[m+1],a[n+2]-a[m+2])}
    const n=at(1,.5),m=at(0,.5)
    return long/Math.hypot(a[n]-a[m],a[n+1]-a[m+1],a[n+2]-a[m+2])
  }
  assert.ok(girthOf(0)>1.5,'suelto '+girthOf(0))
  assert.ok(girthOf(1)<1.35,'lleno '+girthOf(1))
})
