import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import * as T from 'three/webgpu'
import {crewSolver,parseBody} from '../src/crew-body.ts'
import {articulate,parseFingers} from '../src/crew-fingers.ts'
import {copied} from '../src/crew-stand.ts'
import {tillerHands} from '../src/crew-tiller-hands.ts'
import {crossCockpit} from '../src/hiking.ts'
import {j80Rig} from '../src/j80-shrouds.ts'
import {defaults,start as initial,step} from '../src/sim.ts'
import {crewOrder,skipperPose} from '../src/skipper.ts'

const file=name=>{
  const data=readFileSync(new URL('../public/tripulacion/'+name+'.bin',import.meta.url))
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
}
const vector=a=>new T.Vector3(...a)
const pose=(post,helm,i=0,boom=-39*post)=>skipperPose({boat:'j80',post,heel:-8.7*post,boom,time:27+i/60},helm)

test('J/80 · paso de una bancada a otra sin el salto de los pasos 43 y 44',()=>{
  const v=new T.Vector3(),nearest=new T.Vector3(),line=new T.Line3()
  for(let tick=-20;tick<=20;tick++){
    let last,post=1
    for(let i=0;i<=96;i++){
      const {grip,frames,base}=pose(post,tick/20,i)
      const hinge=vector(base),stick=vector(frames[14].y),p=vector(grip)
      assert.ok(Math.abs(stick.length()-1.005)<1e-6)
      assert.ok(p.distanceTo(hinge)<=.950001)
      assert.ok(stick.y>0)
      if(last){
        assert.ok(last.p.distanceTo(p)<.065,'cambio de mano '+tick+' '+i)
        assert.ok(last.stick.angleTo(stick)<.24,'giro del tubo '+tick+' '+i)
      }
      if(i===48){
        const [left,right]=[4,10].map(k=>vector(frames[k].p))
        assert.ok(Math.abs(left.distanceTo(right)-.1)<1e-6)
        line.set(hinge,v.copy(hinge).add(stick))
        for(const hand of [left,right])assert.ok(line.closestPointToPoint(hand,true,nearest).distanceTo(hand)<1e-6)
      }
      line.set(vector(frames[0].p),vector(frames[1].p))
      const a=-39*post*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
      for(let j=0;j<=30;j++){
        v.copy(hinge).addScaledVector(stick,j/30)
        line.closestPointToPoint(v,true,nearest)
        assert.ok(v.distanceTo(nearest)>.19,'tronco '+tick+' '+i)
        const across=v.x*c-(v.z+.65)*s,along=v.x*s+(v.z+.65)*c
        assert.ok(Math.hypot(across,v.y-1.66,Math.max(0,-along,along-3.55))>.09,'botavara '+tick+' '+i)
      }
      last={p,stick}
      post=crossCockpit(post,39,1,1/60,1.25)
    }
    assert.ok(Math.abs(post+1)<1e-6)
  }
})

function clearance(boom,hinge,v){
  const a=boom*Math.PI/180,start=vector(j80Rig.tack)
  const ray=new T.Ray(start,new T.Vector3(Math.sin(a),0,Math.cos(a)))
  const tip=ray.at(3.57,new T.Vector3()),hit=new T.Vector3()
  // The cap of the 3.55 m spar reaches 3.57 m. Include the round
  // end at 1.018 times the nominal length of the tiller extension.
  const stick=new T.Line3(hinge,hinge.clone().addScaledVector(v,1.018))
  const gap=Math.sqrt(ray.distanceSqToSegment(stick.start,stick.end,hit))
  if(hit.distanceTo(start)>3.57)return stick.closestPointToPoint(tip,true,hit).distanceTo(tip)
  return gap
}

test('J/80 · el prolongador libra la botavara cazada a cinco y ocho grados',()=>{
  for(const sign of [-1,1])for(const angle of [5,8]){
    const boom=sign*angle
    for(const helm of [-.65,-.4,-.1,0,.15,.6])for(const heel of [-28,undefined,28]){
      let last,post=sign
      for(let i=0;i<=96;i++){
        const s={boat:'j80',post,time:27+i/60,boom,heel:heel??-8.7*post}
        const {base,frames,grip}=skipperPose(s,sign*helm)
        const hinge=vector(base),v=vector(frames[14].y),hand=vector(grip)
        const gap=clearance(boom,hinge,v)
        assert.ok(gap>.09,'botavara '+[boom,helm,i,heel,gap])
        assert.ok(v.y>0&&Math.abs(v.length()-1.005)<1e-6)
        if(i===31&&helm===-.1&&angle===5&&heel===undefined)assert.ok(gap>.16)
        if(last){
          assert.ok(v.angleTo(last.v)<.24)
          assert.ok(hand.distanceTo(last.hand)<.11)
        }
        last={v,hand}
        post=crossCockpit(post,boom,1,1/60,1.25)
      }
      assert.ok(Math.abs(post+sign)<1e-6)
    }
  }
})

test('J/80 · cazar a crujía en plena virada deja volver a la bancada sin tocar la botavara',()=>{
  for(const sign of [-1,1]){
    const s=initial('j80'),c={...defaults(),from:285+sign*28,sheet:12}
    s.boom=-sign*12
    for(let i=0;i<60;i++)step(s,c,1/60)
    c.tiller=-sign*.8
    for(let i=0;i<850&&s.post*sign>=.49;i++)step(s,c,1/60)
    assert.ok(s.post*sign>0&&s.post*sign<.49)
    c.sheet=0
    c.tiller=-sign*.1
    let previous,under=0
    for(let i=0;i<140;i++){
      step(s,c,1/60)
      const p=skipperPose(s,c.tiller),hand=vector(p.grip)
      if(Math.abs(s.boom)<4&&Math.abs(s.post)<.75)under++
      assert.ok(clearance(s.boom,vector(p.base),vector(p.frames[14].y))>.09)
      if(previous)assert.ok(hand.distanceTo(previous)<.1)
      previous=hand
    }
    assert.ok(under>5&&s.post===sign)
  }
})

test('J/80 · la entrega no invierte el tubo con escora sostenida a la banda opuesta',()=>{
  for(const heel of [-28,-16,16,28])for(const helm of [-.6,-.4,0,.4,.6]){
    let last
    for(let i=0;i<=96;i++){
      const {grip,frames}=skipperPose({boat:'j80',post:1-i/48,time:27+i/60,boom:29,heel},helm)
      const hand=vector(grip),shaft=vector(frames[14].y)
      assert.ok(shaft.y>0)
      if(last){
        assert.ok(hand.distanceTo(last.hand)<.1)
        assert.ok(shaft.angleTo(last.shaft)<.24)
      }
      last={hand,shaft}
    }
  }
})

test('El polo de codo opcional conserva los dos antebrazos de la rueda',()=>{
  const {header,geo}=parseBody(file('capitan'))
  // Same coordinates and first row of both cuffs as in 1b9d8415,
  // including the original fitted and unfitted arm solvers.
  for(const [fit,before] of [
    [undefined,[.864319,.49943,.059351,.451417,1.345691,4.799431,.922812,-.287823,-.25608,1.335611,1.478019,5.010851]],
    [{align:a=>[a[1]*.58,-a[0]*.58,-Math.sqrt(1-.58*.58)],protraction:.098},
      [.898955,.435058,.051035,.532231,1.166691,4.633298,.927449,-.348106,-.136603,1.449411,1.270486,4.861805]]
  ]){
    const {frames,shafts}=skipperPose({boat:'oceanis',post:1,boom:-39,time:27,heel:-8.7},.31,false,true)
    const palette=crewSolver(header,fit).solve(frames,shafts)
    const values=['fa2.L','fa2.R'].flatMap(key=>{
      const o=header.bones.indexOf(key)*16
      return [0,4,8,12,13,14].map(i=>palette[o+i])
    })
    assert.ok(values.every((v,i)=>Math.abs(v-before[i])<1e-6))
    if(fit)assert.deepEqual(crewSolver(header,{...fit,elbow:undefined}).solve(frames,shafts),palette)
  }
  geo.dispose()
})

for(const id of crewOrder.filter(n=>n!=='gaspar'))test(id+' · agarra los 32 mm de espuma y cede el prolongador',t=>{
  const model=parseBody(file(id)),f=parseFingers(file(id+'-dedos')),geo=copied(model)
  const {header}=model,{position,skinIndex,skinWeight}=geo.attributes
  const palette=new Float32Array(header.bones.length*16)
  const hand=articulate(geo,f,true),grip=tillerHands(id,header,palette,hand)
  const transform=key=>new T.Matrix4().fromArray(palette,header.bones.indexOf(key)*16)
  const joint=key=>vector(header.joints[key]).applyMatrix4(transform(key))
  const rotation=key=>new T.Quaternion().setFromRotationMatrix(transform(key)).normalize()
  const local=new T.Vector3(),point=new T.Vector3(),bone=new T.Matrix4()
  t.after(()=>{geo.dispose();model.geo.dispose()})
  function contact(p,side,metal=false){
    const low=new Float64Array(5).fill(Infinity)
    const axis=vector(p.frames[14].y).normalize(),base=vector(p.base)
    for(let i=side?f.left:0;i<(side?f.vertices:f.left);i++){
      const index=f.index[i]
      point.set(0,0,0)
      for(let n=0;n<4;n++){
        const weight=skinWeight.getComponent(index,n)
        if(!weight)continue
        bone.fromArray(palette,16*skinIndex.getComponent(index,n))
        point.addScaledVector(local.fromBufferAttribute(position,index).applyMatrix4(bone),weight)
      }
      point.sub(base)
      const along=point.dot(axis),digit=f.finger[f.bone[i*4]]-1
      if(metal?along<.074||along>.51:along<.685||along>1)continue
      // Signed distance to the nominal cylinder, not its shallow grooves.
      const mm=1000*point.addScaledVector(axis,-along).length()-(metal?10:16)
      low[digit]=Math.min(low[digit],mm)
    }
    for(const [i,mm] of low.entries()){
      if(metal&&i===4)assert.ok(mm>0&&mm<7)
      else assert.ok(Math.abs(mm)<.55,id+' '+side+' '+mm.toFixed(3)+' mm')
    }
  }
  for(const sign of [-1,1])for(const [angle,boom] of [[undefined],[-.65],[0],[.65],[-.1*sign,5*sign],[0,8*sign]]){
    const crossing=angle!==undefined,previous=[]
    for(let i=0;i<=(crossing?96:200);i++){
      const p=pose(crossing?sign*(1-i/48):sign,crossing?angle:sign*(i*.01-1),i,boom)
      const version=position.version
      grip.solve(p.frames)
      if(!crossing&&i>0)assert.equal(position.version,version)
      if(!crossing&&i%10===0)contact(p,sign===1?0:1)
      if(angle===0&&i===48){contact(p,0,true);contact(p,1,true)}
      for(const [side,k] of ['.L','.R'].entries()){
        const wrist=joint('hand'+k),q=rotation('hand'+k),sleeve=rotation('fa2'+k)
        const old=previous[side]
        if(old){
          assert.ok(wrist.distanceTo(old.wrist)<(crossing?.103:.019))
          assert.ok(q.angleTo(old.q)<(crossing?.33:.04))
          assert.ok(sleeve.angleTo(old.sleeve)<(crossing?.45:.2))
        }
        previous[side]={wrist,q,sleeve}
      }
    }
  }
  // The trailer borrows this copy. It can gesture, stop and steer
  // again without leaving either hand or the library's body altered.
  const original=model.geo.attributes.position.array,frames=pose(1,0).frames
  grip.solve(frames)
  const steered=position.array.slice()
  grip.rest()
  assert.deepEqual(position.array,original)
  hand.shape(1,'puño','peineta',[1,1,1,1,1])
  grip.solve(frames)
  assert.deepEqual(position.array,steered)
  assert.notDeepEqual(position.array,original)
})
