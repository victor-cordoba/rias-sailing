import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Scene,Vector3} from 'three/webgpu'
import {lineUp} from '../src/regatta.ts'
import {raceView} from '../src/rivals.ts'
import {buildFerry} from '../src/ferry.ts'
import {readFileSync} from 'node:fs'
import {parseBody,crewSolver} from '../src/crew-body.ts'
import {helmPose,trafficHelm,trafficCrew,trimmerPose,raceCrew,playerCrew,buildOf,mates,mateTurn} from '../src/race-crew.ts'
import {skipperPose} from '../src/skipper.ts'

const crew=[{color:0xda5137},{color:0x167d85},{color:0xf2b536}]
import {hingeHeight} from '../src/j80-tiller.ts'
const state={boom:-37,heel:-19,time:7.5,boat:'j80'}

test('La extensión alcanza la mano del timonel y se articula en la caña de cada J/80',()=>{
  for(const tiller of [-1,-.44,0,.44,1]){
    const {base,grip,frames}=helmPose(state,tiller)
    const shaft=frames[15],stick=frames[14]
    // La junta va encima de la madera, a 7 cm de la punta de la caña.
    const d=1.29,rise=hingeHeight()
    for(let i=0;i<3;i++){
      assert.ok(Math.abs(base[i]-(shaft.p[i]+rise*shaft.y[i]-d*shaft.z[i]))<1e-8)
      // The fist closes on the axis of the stick, 5.5 cm before the end
      // or further down the tube while he changes bench.
      const long=Math.hypot(...stick.y),part=Math.hypot(...grip.map((v,j)=>v-stick.p[j]))/long
      assert.ok(Math.abs(long-1.005)<1e-8&&part<=1-.055/long+1e-9)
      assert.ok(Math.abs(grip[i]-(stick.p[i]+part*stick.y[i]))<1e-8)
      // On the starboard bench the hand nearer the stern is the left one.
      assert.equal(grip[i],frames[4].p[i])
    }
    assert.ok(tiller===0?Math.abs(base[0])<1e-8:base[0]*tiller>0)
  }
})

test('Seis regatistas en una malla siguen los tres cascos y libran la botavara al cambiar de banda',()=>{
  const root=new Group(),draw=raceCrew(root,crew)
  assert.equal(root.children.length,1)
  const mesh=root.children[0],g=mesh.geometry
  assert.ok(g.index.count/3<24000)
  const {position:p,normal:n}=g.attributes
  const frame=new Matrix4()
  function render(boom){
    crew.forEach((_,i)=>draw(i,frame.makeTranslation(12*i,0,0),{...state,boom},.4-i*.3))
  }
  for(const boom of [-63,-32,-9,-3,0,3,9,32,63]){
    render(boom)
    assert.ok(mesh.visible&&p.array.every(Number.isFinite)&&n.array.every(Number.isFinite))
    const count=[0,0,0],a=boom*Math.PI/180
    for(let k=0;k<p.count;k++){
      const i=Math.round(p.getX(k)/12)
      assert.ok(i>=0&&i<=2)
      count[i]++
      const x=p.getX(k)-12*i,z=p.getZ(k)+.65
      const across=x*Math.cos(a)-z*Math.sin(a),along=x*Math.sin(a)+z*Math.cos(a)
      assert.ok(Math.hypot(across,p.getY(k)-1.66,Math.max(0,-along,along-3.55))>.065)
    }
    assert.ok(count.every(v=>v>0))
    if(boom)assert.ok(trimmerPose({...state,boom})[0].p[0]*boom<0)
  }
  const paused=p.array.slice()
  render(63)
  assert.deepEqual(p.array,paused)
})

test('En el jugador solo se añade un trimmer en regata y se oculta al subir a bordo',()=>{
  const boat=new Group(),draw=playerCrew(boat)
  draw(state,false)
  draw({...state,boat:'ilca'},true)
  assert.equal(boat.children.length,0)
  draw(state,true)
  assert.equal(boat.children.length,1)
  const trimmer=boat.children[0]
  assert.ok(trimmer.visible)
  draw(state,false)
  assert.equal(trimmer.visible,false)
  draw({...state,boat:'oceanis'},true)
  assert.equal(trimmer.visible,false)
})

test('Sobrina, Ventas y Bubba se turnan en el winche, una distinta en cada regata',()=>{
  const boat=new Group(),draw=playerCrew(boat)
  const aboard=()=>boat.children.filter(c=>c.visible).map(c=>c.name)
  mateTurn.next=0
  const first={},second={}
  draw(state,true,first)
  draw({...state,time:9},true,first)
  assert.equal(boat.children.length,1)
  assert.deepEqual(aboard(),['Trimmer · regata'])
  // Otra regata trae a la siguiente y la anterior deja el sitio.
  draw(state,true,second)
  assert.equal(boat.children.length,2)
  assert.equal(aboard().length,1)
  assert.ok(boat.children[1].visible)
  assert.equal(mateTurn.next,2)
  assert.deepEqual([...mates],['sobrina','ventas','bubba'])
})

test('Ninguna de las tres estira brazos ni piernas para llegar al winche, a la escota o al banco',()=>{
  const far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  for(const id of mates){
    const file=readFileSync(new URL('../public/tripulacion/'+id+'.bin',import.meta.url))
    const {header}=parseBody(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
    const {bones,joints:j}=header,solver=crewSolver(header),build=buildOf(header)
    for(const boom of [-60,-37,-20,-10,-5,-2,0,2,5,10,20,37,60])for(let time=0;time<12;time+=.31){
      const watch={boom,heel:boom<0?-19:19,time},frames=trimmerPose(watch,1.22,build)
      const m=solver.solve(frames)
      const where=name=>{
        const o=16*bones.indexOf(name),p=j[name]
        return [0,1,2].map(i=>m[o+i]*p[0]+m[o+4+i]*p[1]+m[o+8+i]*p[2]+m[o+12+i])
      }
      for(const side of ['.L','.R'])for(const limb of [['ua1','fa1','hand'],['th1','shin','foot']]){
        const [a,b,c]=limb.map(n=>n+side)
        const posed=far(where(a),where(b))+far(where(b),where(c)),own=far(j[a],j[b])+far(j[b],j[c])
        assert.ok(posed<own*1.005,id+' '+a+' '+boom)
      }
      // Con la vela llena las manos siguen en el winche y en la escota, y los
      // pies descansan en el suelo de la bañera con las rodillas bajo la cadera.
      if(Math.abs(boom)>=20){
        for(const side of ['.L','.R']){
          assert.ok(where('shin'+side)[1]<where('th1'+side)[1]-.05,id+' rodilla '+boom)
          assert.ok(where('foot'+side)[1]<.6,id+' pie '+boom)
        }
        const free=trimmerPose(watch,1.22)
        for(const hand of [4,10])assert.ok(far(frames[hand].p,free[hand].p)<.02,id+' mano '+boom)
      }
    }
  }
})

test('La tripulación sigue al rival al recentrar el mar, cambiar la marea y mover la caña',()=>{
  const scene=new Scene(),race=lineUp(),view=raceView(scene,race.rivals,null,null)
  const crew=scene.getObjectByName('Tripulaciones de regata')
  const p=crew.geometry.attributes.position,point=new Vector3()
  function draw(cx,cz,y){
    view.draw(race,cx,cz,()=>y,y)
    scene.updateMatrixWorld()
    assert.ok(crew.visible)
    return Array.from({length:p.count},(_,i)=>point.fromBufferAttribute(p,i).applyMatrix4(crew.matrixWorld).clone())
  }
  const before=draw(666,-344,0)
  const raised=draw(738,-406,1.2)
  const counts=race.rivals.map(()=>0)
  raised.forEach((v,i)=>{
    const u=before[i]
    assert.ok(Math.hypot(v.x-u.x,v.y-u.y-1.2,v.z-u.z)<1e-5)
    const index=race.rivals.findIndex(({s})=>Math.hypot(v.x-s.x,v.z-s.z)<4.2)
    assert.notEqual(index,-1)
    counts[index]++
  })
  assert.ok(counts.every(count=>count>0))
  race.rivals[0].c.tiller=1
  const changed=draw(738,-406,1.2)
  assert.ok(changed.some((v,i)=>v.distanceTo(raised[i])>.5))
  assert.ok(changed.every((v,i)=>i<counts[0]||v.equals(raised[i])))
})

test('Los veleros de tráfico llevan la caña a la banda opuesta al giro y siguen el tiempo de escena',()=>{
  const ship=new Group(),pilot=trafficCrew(ship,0x923f33)
  const points=[new Vector3(),new Vector3(),new Vector3()]
  const p=ship.children[0].geometry.attributes.position
  const poses=[]
  for(const sign of [-1,0,1]){
    const route=(t,v)=>v.set(sign*.06*t*t,0,-t)
    const helm=trafficHelm(...points.map((v,i)=>route(2.8*(i-1),v)))
    assert.ok(sign?sign*helm<0:Math.abs(helm)<1e-8)
    pilot(0,.5,.08,route)
    assert.ok(p.array.every(Number.isFinite))
    poses.push(p.array.slice())
    pilot(0,.5,.08,route)
    assert.deepEqual(p.array,poses.at(-1))
  }
  assert.notDeepEqual(poses[0],poses[2])
})

test('Solo los dos veleros de tráfico cambian de banda y solo al dibujar el paso',()=>{
  const scene=new Scene(),contacts=[]
  const move=buildFerry(scene,()=>0,contacts,()=>0,true)
  const pilots=scene.getObjectsByProperty('name','Timonel · tráfico')
  assert.equal(pilots.length,2)
  for(const pilot of pilots){
    const ship=pilot.parent,p=pilot.geometry.attributes.position
    move(71,true,1,true)
    const heading=-ship.rotation.y*180/Math.PI
    const side=sign=>{
      const wind={from:heading+90*sign,wind:14},version=p.version
      move(71,false,1,true,wind)
      assert.equal(p.version,version)
      move(71,true,1,true,wind)
      assert.ok(p.version>version&&ship.visible&&pilot.visible)
      // The first ring belongs to the pilot's hips on the windward bench.
      assert.ok(p.getX(0)*sign>.5)
    }
    side(-1)
    side(1)
  }
})

test('J/80 · el tripulante del winche deja sitio al patrón, sentados y con la caña a fondo',()=>{
  const reach=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  for(const boom of [-34,34])for(let i=-50;i<=50;i+=5){
    const s={boat:'j80',time:2,boom,heel:-10*Math.sign(boom),post:-Math.sign(boom)}
    const helm=skipperPose(s,i/50),mate=trimmerPose(s,1.22)
    // Cadera con cadera, tres cuartos de metro; y ni el brazo que empuja la
    // caña ni el palo llegan a un palmo de su espalda.
    assert.ok(reach(helm.frames[0].p,mate[0].p)>.75,boom+' '+i)
    for(const k of [2,3,4,8,9,10])assert.ok(reach(helm.frames[k].p,mate[0].p)>.38,boom+' '+i+' '+k)
    assert.ok(reach(helm.grip,mate[0].p)>.38,boom+' '+i)
  }
})
