import test from 'node:test'
import assert from 'node:assert/strict'
import {trochoid,windSea} from '../src/wind-sea.ts'
import {defaults,start,step} from '../src/sim.ts'
import * as T from 'three/webgpu'
import {crestReader,facetSpan,ripplePhase} from '../src/ocean.ts'
import {manualTide} from '../src/tide.ts'
import {shapeCloth,sailRows,sailColumns} from '../src/cloth-shape.ts'
import {sailLight} from '../src/sail-light.ts'

test('Cada ola recupera la fase de la trocoide y mantiene su nivel medio',()=>{
  for(const period of [1.84,2.17,2.49]){
    const k=(Math.PI*2/period)**2/9.81,a=.135*2.1/Math.sqrt(1.5)
    let mean=0
    for(let i=0;i<360;i++){
      const phase=i*Math.PI/180
      const eulerian=phase-.84*k*a*Math.sin(phase)
      const expected=a*(Math.cos(phase)+.84*k*a*.5)
      assert.ok(Math.abs(trochoid(eulerian,k,a)-expected)<.001)
      mean+=trochoid(phase,k,a)
    }
    assert.ok(Math.abs(mean/360)<.0003)
  }
})

test('El mar de viento avanza a sotavento en los cuatro cuadrantes',()=>{
  for(const from of [0,90,180,270]){
    const sample=windSea(from)
    const h=(x,z,t)=>sample(x,z,t,1)-sample(x,z,t,0)
    let east=0,south=0
    for(let i=0;i<3000;i++){
      const t=.13*i
      const vel=(h(0,0,t+.02)-h(0,0,t-.02))/.04
      east-=vel*(h(.1,0,t)-h(-.1,0,t))/.2
      south-=vel*(h(0,.1,t)-h(0,-.1,t))/.2
    }
    const a=from*Math.PI/180
    const down=-east*Math.sin(a)+south*Math.cos(a)
    assert.ok(down>0&&Math.abs(east*Math.cos(a)+south*Math.sin(a))<down*.1)
  }
})

test('La dirección pasa por el norte sin salto y la calma conserva la última orientación',()=>{
  const s={...start(),chopFrom:359},c={...defaults(),from:1}
  step(s,c,1/60)
  assert.ok(s.chopFrom>359&&s.chopFrom<359.1)
  const initial=s.chopFrom
  step(s,{...c,wind:0,from:170},1/60)
  assert.equal(s.chopFrom,initial)
  for(let from=0;from<=360;from+=30){
    const args=[-15380,2380,2800,1.3]
    assert.ok(Math.abs(windSea(from-1e-5)(...args)-windSea(from+1e-5)(...args))<1e-5)
  }
})

test('El casco y la malla próxima comparten altura, dirección y marea',()=>{
  const tide=manualTide(()=>0)
  for(const from of [15,165,345]){
    tide.setWind(from)
    const raw=windSea(from)
    for(const level of [0,.8,1.2]){
      tide.set(level)
      for(const t of [0,123,4180]){
        const p=[150,-60,t,.87]
        assert.equal(tide.surface(...p),raw(...p)+level)
        assert.equal(tide.surface(...p,.51),tide.surface(...p))
        assert.equal(tide.surface(...p,100),level)
      }
    }
  }
})

test('El pujamen, el grátil y los tres puños conservan sus anclajes con ambas amuras',()=>{
  function shape(height,length,rake,boom,load){
    const points=[]
    shapeCloth({setXYZ:(i,...xyz)=>points[i]=xyz},height,length,rake,boom,load,2.3)
    assert.equal(points.length,sailRows*sailColumns)
    for(let j=0;j<sailRows;j++){
      const v=1-j/(sailRows-1)
      const [x,y,z]=points[j*sailColumns]
      assert.ok(Math.abs(x)+Math.abs(y-v*height)+Math.abs(z-v*rake)<1e-9)
    }
    assert.equal(points.at(-1)[2],length)
    assert.ok(Math.abs(points.at(-1)[0])<1e-10)
    return points[12*sailColumns+9][0]
  }
  for(const rig of [[8.15,3.48,0],[7.35,2.6,3.19]]){
    const a=shape(...rig,40,1),b=shape(...rig,-40,1)
    assert.ok(a>.1&&Math.abs(a+b)<1e-10)
    assert.notEqual(shape(...rig,40,0),a)
  }
})

test('El reflejo y la sombra siguen el plano de la vela y descartan intersecciones traseras',()=>{
  const sail=sailLight({x:0,y:1,z:0},{x:4,y:1,z:0},{x:0,y:9,z:0})
  const ray={x:0,y:.6,z:.8}
  assert.equal(sail(1,0,-4,ray),1)
  assert.equal(sail(1,0,4,ray),0)
  assert.equal(sail(8,0,-4,ray),0)
  assert.equal(sail(1,0,-4,{x:0,y:1,z:0}),0)
  assert.equal(sail(1,0,-4,{x:0,y:-1,z:0}),0)
})

test('La espuma distingue crestas y senos sobre una rejilla de paso variable sin blanquear una pendiente',()=>{
  const axis=Float32Array.of(-6,-1,-.31,0,.42,2,7)
  const read=crestReader(axis),n=axis.length,xyz=new Float32Array(n*n*3)
  for(const curvature of [-.14,0,.14]){
    for(let i=0;i<n*n;i++){
      const x=axis[i%n],z=axis[Math.floor(i/n)]
      xyz[i*3+1]=1.2+.11*x-.16*z-curvature*(x*x+z*z)
    }
    for(let i=0;i<n*n;i++){
      const rim=i<n||i>=n*(n-1)||i%n===0||i%n===n-1
      assert.ok(Math.abs(read(xyz,i)-(rim?0:4*curvature))<.00001)
    }
  }
})

test('Rizado · avance a sotavento con cualquier proa, sin salto al cambiar el viento',()=>{
  const dt=1/60
  for(const from of [0,45,90,135,180,225,270,315]){
    const a=from*Math.PI/180
    const s={...start(),time:18_000,heading:from+76,chopFrom:from,rippleX:540,rippleZ:2240}
    const c={...defaults(),from}
    for(let i=0;i<60;i++)step(s,c,dt)
    assert.ok(Math.abs(s.rippleX-540+.46*Math.sin(a))<1e-9)
    assert.ok(Math.abs(s.rippleZ-2240-.46*Math.cos(a))<1e-9)
    const {rippleX:x,rippleZ:z}=s
    step(s,{...c,from:from+173},dt)
    const length=Math.hypot(s.rippleX-x,s.rippleZ-z)
    assert.ok(length>0&&length<.008)
    assert.ok((s.rippleX-x)*(-Math.sin(a))+(s.rippleZ-z)*Math.cos(a)>.999*length)
  }
})

test('Rizado · UV continuas al recentrar la malla cerca de Vigo, Rande y Rodas',()=>{
  const normal=new T.Texture(),detail=new T.Texture()
  const phase=(x,z,cx,cz)=>{
    ripplePhase(normal,detail,cx,cz,18463.79,-6557.5)
    return [(x-cx)/14+normal.offset.x,(cz-z)/14+normal.offset.y,
      (x-cx)/facetSpan.x+detail.offset.x,(cz-z)/facetSpan.z+detail.offset.y]
  }
  for(const [x,z] of [[274.28,124.12],[4953.239,-5000.193],[-14960.1,2345.79]]){
    const before=phase(x,z,x-.24,z+.1)
    const after=phase(x,z,x+.26,z-.4)
    for(let i=0;i<4;i++){
      const d=after[i]-before[i]
      assert.ok(Math.abs(d-Math.round(d))<1e-10)
    }
  }
  for(const map of [normal,detail]){
    assert.ok(Math.abs(map.offset.x)<1&&Math.abs(map.offset.y)<1)
    map.dispose()
  }
})
