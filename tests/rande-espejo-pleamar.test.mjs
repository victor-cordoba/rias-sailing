import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {dolphinPlan} from '../src/bridge-light.ts'
import {dolphinEntry} from '../src/rande-espejo.ts'
import {highWater} from '../src/rande-pleamar.ts'
import {buildRande} from '../src/rande.ts'

// Una componente del vector de TSL. Ejecuta la fórmula de producción
// en CPU, con la proyección exacta de la malla como medida independiente.
class Lane extends Number {
  abs(){return new Lane(Math.abs(this))}
  sub(x){return new Lane(this-x)}
  add(x){return new Lane(+this+Number(x))}
  mul(x){return new Lane(this*x)}
  max(x){return new Lane(Math.max(this,x))}
  reciprocal(){return new Lane(1/this)}
}
function arrival(foot,x,z,ray){
  const {wide,shift}=foot
  const {half,cut}=dolphinPlan
  const inv=v=>1/Math.max(.0001,Math.abs(v))
  return Number(dolphinEntry(...[x-foot.x,z-foot.z,wide,shift,wide+half-cut,
    ray.x,ray.z,inv(ray.x),inv(ray.z)].map(v=>new Lane(v))))
}

test('El reflejo sigue la primera cara de cada duque, incluidos los dos tamaños de chaflán',t=>{
  const scene=new T.Scene(),bridge=buildRande(scene,[]).structure
  scene.updateMatrixWorld()
  const mesh=bridge.getObjectByName('Rande · defensas con escalas y ópticas')
  const coat=mesh.geometry.getAttribute('randeMark')
  const cast=new T.Raycaster()
  let count=0,transition=0,worst=0
  for(const foot of dolphinPlan.feet){
    const faces=new Set()
    for(let j=0;j<32;j++)for(const side of [-5.8,-3.2,0,3.2,5.8]){
      const dx=Math.sin(j*Math.PI/16),dz=Math.cos(j*Math.PI/16)
      const x=foot.x+dz*side-17*dx,z=foot.z-dx*side-17*dz
      for(const y of [-1.8,0,1.6,2.3])for(const rise of [.045,.16]){
        const ray=new T.Vector3(dx,rise,dz).normalize()
        const start=bridge.localToWorld(new T.Vector3(x,y,z))
        cast.set(start,ray.clone().transformDirection(bridge.matrixWorld))
        // La escala y la linterna no forman parte del hormigón.
        const hit=cast.intersectObject(mesh).find(h=>coat.getZ(h.face.a)<=0)
        if(!hit||hit.distance>30||hit.point.y>3.95)continue
        const distance=arrival(foot,x,z,ray)
        const height=y+ray.y*distance
        faces.add(Math.round(4*Math.atan2(hit.face.normal.x,hit.face.normal.z)/Math.PI)%8)
        worst=Math.max(worst,Math.abs(height-hit.point.y))
        assert.ok(Math.abs(distance-hit.distance)<.00015,[j,side,y,rise,hit.distance,distance])
        const {level,low,high}=highWater
        const dry=T.MathUtils.smoothstep(hit.point.y-level,low,high)
        const wet=T.MathUtils.smoothstep((level+high-height)/(high-low),0,1)
        assert.ok(Math.abs(wet+dry-1)<.0001)
        if(dry>0&&dry<1)transition++
        count++
      }
    }
    assert.equal(faces.size,8)
  }
  assert.ok(count>3000&&transition>250)
  t.diagnostic(JSON.stringify({count,transition,maxErrorMetres:worst}))
})

test('La marca de algas se queda en la piedra mientras ascienden el agua y la imagen devuelta',()=>{
  const {level,low,high}=highWater
  for(const foot of dolphinPlan.feet){
    const sign=Math.sign(foot.z)
    const z=foot.z-sign*(foot.wide+3)
    const ray=new T.Vector3(0,.5,sign).normalize()
    const distance=arrival(foot,foot.x,z,ray)
    const height=y=>y+ray.y*distance
    assert.ok(Math.abs(height(0)-1.5)<1e-9)
    const wet=y=>T.MathUtils.smoothstep((level+high-height(y))/(high-low),0,1)
    assert.equal(wet(-1.8),1)
    assert.ok(Math.abs(wet(level+(low+high)/2-1.5)-.5)<1e-9)
    assert.equal(wet(2.3),0)
    for(let i=-180;i<230;i++){
      const change=wet(i/100)-wet((i+1)/100)
      assert.ok(change>=0&&change<.022)
    }
  }
})
