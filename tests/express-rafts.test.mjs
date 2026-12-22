import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {advance,alertSide,cutter,delivered,gateX,gates,goal,patrols,pierX,points,race,rafts,raftWarning,safeX} from '../src/express.ts'
import {plotCourse} from '../src/express-map.ts'
import {courseMarks} from '../src/express-marks.ts'

test('Las bateas dejan sitio para ambos cascos y no invaden la derrota de las patrullas',()=>{
  for(const r of rafts){
    for(const side of [-1,1]){
      const x=r.x+side*(r.halfWidth+3.53)
      for(let d=r.distance-r.halfLength-7;d<=r.distance+r.halfLength+7;d++){
        assert.equal(safeX(x,d,3.53),x)
      }
    }
    for(let i=0;i<patrols.length;i++)for(let d=0;d<=goal;d+=10){
      const boat=cutter(i,d)
      assert.ok(Math.abs(boat.distance-r.distance)>r.halfLength+7||Math.abs(boat.x-r.x)>r.halfWidth+4)
    }
  }
})

for(const jet of [false,true]){
  const name=jet?'Moto':'Planeadora'
  test(name+' · golpe, pérdida de un fardo y salida sin daño continuo en cada batea',()=>{
    for(const [i,r] of rafts.entries()){
      const length=r.halfLength+(jet?2.1:6.9),width=r.halfWidth+(jet?1.85:3.53)
      const s={...race(jet),phase:'run',speed:80,time:4,x:r.x,distance:r.distance-55,
        gate:1+Math.floor(r.distance/600),patrol:patrols.length,cargo:3}
      assert.ok(raftWarning(s))
      s.distance=r.distance-length-.02
      advance(s,1/60,0,false)
      assert.equal(s.distance,r.distance-length)
      assert.equal(s.raft,i)
      assert.ok(s.speed<50&&s.rattle>0&&s.spill>0&&s.message.includes('Batea'))
      const hull=s.hull
      assert.ok(hull<100)
      for(let tick=0;tick<120&&s.distance<=r.distance+length;tick++){
        // Hold the helm towards the obstacle after the initial impact.
        advance(s,1/60,Math.sign(r.x-s.x),false)
        if(Math.abs(s.distance-r.distance)<length-.001)assert.ok(Math.abs(s.x-r.x)>=width-.001)
      }
      assert.ok(s.distance>r.distance+length)
      assert.equal(s.hits,1)
      assert.equal(s.cargo,2)
      assert.equal(s.hull,hull)
    }
  })

  test(name+' · seis recogidas sin rozar la costa, chocar ni recibir disparos',()=>{
    for(const turbo of [false,true]){
      const s={...race(jet),phase:'run',cargo:3}
      let dodge=0
      for(let i=0;i<5400&&s.phase==='run';i++){
        const d=s.distance+.1*s.speed,target=s.gate>gates?pierX:gateX(s.gate)
        let x=safeX(target,d,7)
        if(s.lock!==null){
          if(!dodge)dodge=alertSide(s)
          x=safeX(s.aimX+Math.sign(target-s.aimX)*7,d,7)
          if(Math.abs(x-s.aimX)<6)x=safeX(s.aimX+dodge*7,d,7)
        }else dodge=0
        advance(s,1/60,(x-s.x)*.12,turbo)
        assert.equal(s.bump,0)
      }
      assert.ok(delivered(s)&&points(s)>0)
      assert.equal(s.patrol,patrols.length)
      assert.equal(s.loaded,gates)
      assert.equal(s.cargo,6)
      assert.equal(s.hits,0)
      assert.equal(s.hull,100)
    }
  })
}

test('La carrera detecta el cruce rápido y permite saltar por encima del emparrillado',()=>{
  const first=rafts[0]
  const s={...race(),phase:'run',x:first.x,distance:first.distance-20,speed:420}
  advance(s,.1,0,true)
  assert.equal(s.hits,1)
  assert.ok(s.distance<first.distance-first.halfLength)
  const r=rafts.find(r=>r.distance===1740)
  const high={...race(),phase:'run',x:r.x,distance:r.distance-20,speed:420,patrol:2,gate:3}
  for(let i=0;i<6;i++)advance(high,1/60,0,true)
  assert.ok(high.distance>r.distance+r.halfLength+7)
  assert.equal(high.hits,0)
})

test('La vista y el minimapa sitúan las bateas en los mismos rectángulos de colisión',()=>{
  const scene=new T.Scene(),marks=courseMarks(scene)
  const rows=scene.children.filter(g=>g.name==='Augacero · batea')
  const stops=scene.children.filter(g=>g.name==='Augacero · recogida')
  assert.equal(rows.length,rafts.length)
  assert.equal(stops.length,gates)
  const shared=new Set()
  scene.traverse(mesh=>{
    if(mesh.isMesh){shared.add(mesh.geometry);shared.add(mesh.material)}
  })
  assert.equal(shared.size,8)
  const boxes=[]
  let px,py
  const map={
    canvas:{width:184,height:248},beginPath(){},lineTo(){},closePath(){},
    fill(){},stroke(){},fillRect(){},clearRect(){},arc(){},
    moveTo(x,y){px=x;py=y+10},
    strokeRect(x,y,w,h){boxes.push([x+w/2,y+h/2])}
  }
  for(const [i,r] of rafts.entries()){
    const s={...race(),phase:'run',distance:r.distance,x:r.x,gate:1+Math.floor(r.distance/600)}
    boxes.length=0
    plotCourse(map,s)
    assert.ok(boxes.some(([x,y])=>Math.hypot(x-px,y-py)<.001))
    marks.draw(s,4,s.distance-14)
    const g=rows[i],bounds=new T.Box3().setFromObject(g)
    assert.ok(g.visible&&bounds.max.y<4)
    assert.ok(Math.abs(bounds.max.x-r.x-r.halfWidth)<.001)
    assert.ok(Math.abs(bounds.min.x-r.x+r.halfWidth)<.001)
    assert.ok(Math.abs(bounds.max.z+r.distance-r.halfLength)<.001)
    assert.ok(Math.abs(bounds.min.z+r.distance+r.halfLength)<.001)
    assert.ok(stops[s.gate-1].visible)
    assert.ok(stops.slice(0,s.gate-1).every(g=>!g.visible))
  }
  let released=0
  for(const item of shared)item.addEventListener('dispose',()=>released++)
  marks.dispose()
  assert.equal(released,shared.size)
  assert.equal(scene.children.length,0)
})
