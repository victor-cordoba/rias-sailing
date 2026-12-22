import test from 'node:test'
import assert from 'node:assert/strict'
import {PlaneGeometry,Scene} from 'three/webgpu'
import {start} from '../src/sim.ts'
import {makeWake} from '../src/wake.ts'
import {aerated} from '../src/spindrift.ts'

test('La espuma conserva el dibujo entre repeticiones y termina en un borde transparente',()=>{
  for(let y=0;y<19;y++){
    const v=y/19
    for(let x=0;x<=14;x++){
      const u=x/14,a=aerated(u,v)
      assert.ok(a>=0&&a<=1)
      if(!x||x===14)assert.equal(a,0)
      assert.ok(Math.abs(a-aerated(u,v+1))<1e-8)
    }
  }
})

// Steeper than the default sea. A narrow moving crest passes through a
// turning trail with both boundaries below it. Test the interiors too.
test('La estela dobla en cada cresta y no atraviesa la diagonal del mar',()=>{
  const n=74,stride=n+1,grid=new PlaneGeometry(1,1,n,n)
  const axis=Array.from({length:stride},(_,i)=>Math.fround((i-n/2)*(.44+.02*Math.abs(i-n/2))))
  const scene=new Scene(),sea=grid.attributes.position
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)sea.setXYZ(i+j*stride,axis[i],0,axis[j])
  const wake=makeWake(scene,grid),g=scene.children[0].geometry
  function surface(x,z){
    const i=axis.findIndex(q=>q>x)-1,j=axis.findIndex(q=>q>z)-1
    const a=i+j*stride,u=(x-axis[i])/(axis[i+1]-axis[i]),v=(z-axis[j])/(axis[j+1]-axis[j])
    if(u+v<=1)return (1-u-v)*sea.getY(a)+u*sea.getY(a+1)+v*sea.getY(a+stride)
    return (u+v-1)*sea.getY(a+1+stride)+(1-u)*sea.getY(a+stride)+(1-v)*sea.getY(a+1)
  }
  for(const id of ['j80','oceanis','ilca']){
    const s={...start(id),x:-14566,z:3109,heading:293,speed:3.24,heel:14,yaw:5}
    let cx=0,cz=0
    for(let step=0;step<17;step++){
      s.time=step*.4
      s.heading+=2
      s.x+=1.296*Math.sin(s.heading*Math.PI/180)
      s.z-=1.296*Math.cos(s.heading*Math.PI/180)
      cx=Math.round(2*s.x)*.5;cz=Math.round(2*s.z)*.5
      for(let i=0;i<sea.count;i++)sea.setY(i,.38*Math.sin(sea.getX(i)*2.4+sea.getZ(i)*3.5-s.time*2))
      wake(s,cx,cz,surface)
    }
    const {position:p,uv,color}=g.attributes
    let area=0
    assert.ok(g.drawRange.count>1000&&g.drawRange.count<=g.index.count)
    for(let i=0;i<g.drawRange.count;i+=3){
      const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
      assert.ok(Number.isFinite(uv.getY(a))&&color.getW(a)>=0&&color.getW(a)<=1)
      area+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))*.5
      for(const t of [0,1/3]){
        const u=.5*(1-t)
        const x=t*p.getX(a)+u*(p.getX(b)+p.getX(c))-cx,z=t*p.getZ(a)+u*(p.getZ(b)+p.getZ(c))-cz
        const y=t*p.getY(a)+u*(p.getY(b)+p.getY(c))
        // Allow Float32 rounding after translating the sheet to Cíes.
        assert.ok(Math.abs(y-surface(x,z)-.007)<.0013)
      }
    }
    assert.ok(area>38&&area<250)
  }
})

test('Aceleración de Paseo conserva las emisiones entre fotogramas y el reinicio limpia la estela',()=>{
  function run(dt){
    const scene=new Scene(),wake=makeWake(scene),g=scene.children[0].geometry
    const s={...start(),heading:90,speed:3}
    for(let i=0;i<=6/dt;i++){
      s.time=i*dt;s.x=s.time*s.speed
      wake(s,0,0,()=>0)
    }
    const count=g.drawRange.count,trail=g.attributes.position.array.slice()
    const draw=g.index.array.slice(0,count)
    wake(start(),0,0,()=>0)
    assert.ok(g.drawRange.count<count)
    return Array.from(draw,k=>[trail[k*3],trail[k*3+2]])
  }
  const slow=run(1/30),fast=run(3)
  assert.equal(fast.length,slow.length)
  for(let i=0;i<fast.length;i++)assert.ok(Math.hypot(fast[i][0]-slow[i][0],fast[i][1]-slow[i][1])<.0001)
})
