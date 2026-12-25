import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {crewSolver,forearmLimit,parseBody,wristLimit} from '../src/crew-body.ts'
import {articulate,parseFingers} from '../src/crew-fingers.ts'
import {peineta,rudeFor,rudePose,rudeTime} from '../src/crew-gesture.ts'
import {skipperPose} from '../src/skipper.ts'
import {start} from '../src/sim.ts'

const load=name=>{
  const file=readFileSync(new URL('../public/tripulacion/'+name,import.meta.url))
  return file.buffer.slice(file.byteOffset,file.byteOffset+file.length)
}

test('Dedos · el puño del archivo vuelve a su sitio y solo el corazón sale en la peineta',()=>{
  for(const id of ['gabi','infiesta','patoso','pirata','capitan','nemo']){
    const body=parseBody(load(id+'.bin')),f=parseFingers(load(id+'-dedos.bin'))
    assert.equal(f.body,body.header.vertices,id)
    assert.equal(f.bones.length,38,id)
    const p=body.geo.getAttribute('position'),before=p.array.slice(),hands=articulate(body.geo,f)
    assert.ok(hands,id)
    // Tip of a finger: the vertex of its last bone furthest from the wrist.
    const far=(side,finger)=>{
      const bone=f.bones.indexOf(`finger${finger}-3.${side?'R':'L'}`),wrist=body.header.joints[side?'hand.R':'hand.L']
      let most=0
      for(let i=0;i<f.vertices;i++)for(let k=0;k<4;k++)if(f.bone[4*i+k]===bone&&f.weight[4*i+k]>200){
        const q=f.index[i]
        most=Math.max(most,Math.hypot(p.getX(q)-wrist[0],p.getY(q)-wrist[1],p.getZ(q)-wrist[2]))
      }
      return most
    }
    for(const side of [0,1]){
      hands.reset()
      hands.shape(side,'puño','cerrada',[0,0,0,0,0])
      let off=0
      for(let i=0;i<p.array.length;i++)off=Math.max(off,Math.abs(p.array[i]-before[i]))
      assert.ok(off<.0002,id+' puño '+off)
      hands.shape(side,'cerrada','peineta',[1,1,1,1,1])
      assert.ok(p.array.every(Number.isFinite),id)
      const reach=[2,3,4,5].map(n=>far(side,n))
      assert.ok(reach[1]>.15&&reach[1]<.22,id+' corazón '+reach[1])
      for(const n of [0,2,3])assert.ok(reach[n]<.115,id+' dedo '+(n+2)+' '+reach[n])
      // La yema de un dedo doblado se apoya en la palma: su punto más hondo no baja del nudillo,
      // que va a media mano. Un centímetro más abajo ya asoma por el dorso.
      const sunk=finger=>{
        const s=side?'R':'L',tip=f.bones.indexOf(`finger${finger}-3.${s}`),root=3*f.bones.indexOf(`finger${finger}-1.${s}`),out=f.palm[side]
        let low=Infinity
        for(let i=0;i<f.vertices;i++)for(let k=0;k<4;k++)if(f.bone[4*i+k]===tip&&f.weight[4*i+k]>200){
          const q=f.index[i]
          low=Math.min(low,(p.getX(q)-f.pivot[root])*out[0]+(p.getY(q)-f.pivot[root+1])*out[1]+(p.getZ(q)-f.pivot[root+2])*out[2])
        }
        return low
      }
      for(const n of [2,4,5])assert.ok(sunk(n)>0&&sunk(n)<.02,id+' la yema del dedo '+n+' en la peineta '+sunk(n))
      hands.shape(side,'puño','cerrada',[1,1,1,1,1])
      for(const n of [2,3,4,5])assert.ok(sunk(n)>0&&sunk(n)<.02,id+' la yema del dedo '+n+' con el puño cerrado '+sunk(n))
      hands.shape(side,'cerrada','peineta',[1,1,1,1,1])
      // Half way the last bone is as long as at the ends: it turns, it does not shrink.
      const tip=f.bones.indexOf(`finger3-3.${side?'R':'L'}`),own=[]
      for(let i=0;i<f.vertices;i++)if(f.bone[4*i]===tip&&f.weight[4*i]>250)own.push(f.index[i])
      const span=()=>{
        let most=0
        for(const q of own)most=Math.max(most,Math.hypot(p.getX(q)-p.getX(own[0]),p.getY(q)-p.getY(own[0]),p.getZ(q)-p.getZ(own[0])))
        return most
      }
      const whole=span()
      hands.shape(side,'cerrada','peineta',[.5,.5,.5,.5,.5])
      assert.ok(own.length>20&&whole>.012&&Math.abs(span()-whole)<.0002,id+' falange '+span()+' '+whole)
    }
    hands.reset()
    assert.deepEqual(p.array,before,id)
  }
})

test('Peineta · sin encargo nadie cambia de postura, y con él sube un solo brazo',()=>{
  assert.equal(rudeFor('infiesta'),undefined)
  const s=start('j80')
  s.post=1
  const pose=skipperPose(s,0)
  peineta('infiesta',{t:1,bearing:90})
  const wish=rudeFor('infiesta')
  assert.ok(wish)
  const act=rudePose(pose.frames,pose.shafts,wish,true)
  const free=pose.shafts[0]?1:0,f=free?8:2,busy=free?2:8
  assert.equal(act.fist.side,free)
  assert.ok(act.frames[f+2].p[1]>pose.frames[f+2].p[1]+.3,'la mano libre sube')
  assert.deepEqual(act.frames[busy+2],pose.frames[busy+2],'la otra sigue en la caña')
  assert.deepEqual(act.shafts[1-free],pose.shafts[1-free])
  assert.equal(act.fist.to,'peineta')
  assert.equal(act.hand,free)
  assert.ok(act.palm&&act.palm.to[0]<-.9&&act.palm.up[1]>.9,'la palma mira hacia él, el dorso al otro barco y los dedos al cielo')
  for(const frame of act.frames)assert.ok([...frame.p,...frame.x,...frame.y,...frame.z].every(Number.isFinite))
  peineta('infiesta',{t:rudeTime()+.01,bearing:90})
  assert.equal(rudeFor('infiesta'),undefined)
  peineta('infiesta')
  assert.equal(rudeFor('infiesta'),undefined)
})

// Lo que da un brazo de verdad, medido en los huesos que salen del cálculo y no en lo que
// el cálculo dice de sí mismo: el codo no se cierra del todo, la muñeca dobla poco, el
// antebrazo gira de pulgar arriba a palma arriba y poco más, y nada salta de un fotograma a otro.
test('Peineta · hombro, codo, muñeca y antebrazo no se pasan de lo que da un brazo, ni al subir ni al bajar',()=>{
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>a.map(x=>x/Math.hypot(...a))
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const angle=c=>Math.acos(Math.max(-1,Math.min(1,c)))
  for(const [boat,id,bearing] of [['j80','infiesta',70],['j80','infiesta',-100],['j80','gabi',45],['j80','gabi',160],['ilca','pirata',135],
    ['ilca','gabi',-60],['oceanis','patoso',95],['oceanis','patoso',-30],['cat16','gabi',90],['cat16','pirata',-90],['j80','capitan',0],['j80','nemo',180]]){
    const body=parseBody(load(id+'.bin')),f=parseFingers(load(id+'-dedos.bin')),h=body.header,solver=crewSolver(h)
    const s=start(boat)
    s.post=1
    const pose=skipperPose(s,0),shafts=pose.shafts??[],hold=1.6,end=rudeTime(hold),tag=[boat,id,bearing].join(' ')
    let before
    for(let n=0;n<=Math.round(end*60);n++){
      const t=Math.max(.001,Math.min(end-.001,n/60)),act=rudePose(pose.frames,shafts,{t,hold,bearing})
      const i=act.hand,side=i?'.R':'.L',palms=[undefined,undefined]
      if(act.palm)palms[i]={out:f.palm[i],...act.palm}
      const m=solver.solve(act.frames,act.shafts,false,palms)
      assert.ok(m.every(Number.isFinite),tag)
      const turn=name=>{
        const o=h.bones.indexOf(name+side)*16
        return [[m[o],m[o+1],m[o+2]],[m[o+4],m[o+5],m[o+6]],[m[o+8],m[o+9],m[o+10]],[m[o+12],m[o+13],m[o+14]]]
      }
      const carry=(r,v)=>[0,1,2].map(k=>r[0][k]*v[0]+r[1][k]*v[1]+r[2][k]*v[2])
      const g=name=>h.joints[name+side],place=name=>carry(turn(name),g(name)).map((x,k)=>x+turn(name)[3][k])
      const shoulder=place('ua1'),elbow=place('fa1'),wrist=place('hand'),hand=turn('hand')
      const fore=unit(sub(wrist,elbow)),where=t.toFixed(2)+' s, '+tag
      assert.ok(angle(dot(unit(sub(elbow,shoulder)),fore))<2.6,'el codo se cierra demasiado a los '+where)
      const lie=unit(sub(g('hand'),g('fa1'))),folded=angle(dot(carry(hand,lie),fore))
      assert.ok(folded<wristLimit+.06,'la muñeca dobla '+folded.toFixed(2)+' a los '+where)
      // Palma respecto al plano del codo: 0 con el pulgar arriba, positivo hacia palma arriba.
      const round=(a,b,c,face)=>{
        const bone=unit(sub(c,b)),inner=sub(a,b),fold=unit(inner.map((x,k)=>x-bone[k]*dot(inner,bone)))
        return [dot(face,fold),dot(face,cross(fold,bone))]
      }
      const bound=round(g('ua1'),g('fa1'),g('hand'),f.palm[i]),now=round(shoulder,elbow,wrist,carry(hand,f.palm[i]))
      const turned=Math.atan2(now[0],now[1]*Math.sign(bound[1]))
      assert.ok(Math.abs(turned)<forearmLimit+.15,'el antebrazo gira '+turned.toFixed(2)+' a los '+where)
      // El hombro: el codo no sube por encima de él ni se va detrás de la espalda, y la piel
      // del brazo no se retuerce entre el hombro y el codo más de lo que aguanta.
      if(act.palm){
        const chest=turn('chest').slice(0,3),upper=unit(sub(elbow,shoulder))
        const o=h.bones.indexOf('chest')*16,up=[m[o+4],m[o+5],m[o+6]],back=[m[o+8],m[o+9],m[o+10]]
        assert.ok(dot(upper,up)<.2*act.palm.weight+1-act.palm.weight,'el codo sube por encima del hombro a los '+where)
        if(act.palm.weight>.9)assert.ok(dot(upper,back)<.25,'el codo se va detrás de la espalda a los '+where)
        const near=turn('ua1'),far=turn('ua2')
        let twist=0
        for(let c=0;c<3;c++)twist+=dot(near[c],far[c])
        assert.ok(angle((twist-1)/2)<1.15,'el brazo se retuerce '+angle((twist-1)/2).toFixed(2)+' junto al hombro a los '+where)
      }
      if(before){
        let trace=0
        for(let c=0;c<3;c++)trace+=dot(before.hand[c],hand[c])
        assert.ok(angle((trace-1)/2)<.4,'la mano da un salto de '+angle((trace-1)/2).toFixed(2)+' a los '+where)
        assert.ok(Math.hypot(...sub(elbow,before.elbow))<.06,'el codo da un salto a los '+where)
      }
      before={hand,elbow}
    }
  }
})
