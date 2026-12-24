import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {vaoEdge,vaoGrid,vaoMark,vaoSand,vaoDune,vaoWatch} from '../src/vao-site.ts'
import {vaoBeach,samilBeach,coruxoBeach} from '../src/beach-profile.ts'
import {samilWater,samilSurf} from '../src/samil-surf.ts'
import {bankLimit,bankVisible,chartBank,keelDraft,shallow,underKeel} from '../src/samil-bank.ts'
import {waterGrid} from '../src/water-grid.ts'
import {manualTide} from '../src/tide.ts'
import {starts} from '../src/navigation.ts'
import {departureProblem} from '../src/chart-travel.ts'
import {openingView} from '../src/chart-sight.ts'
import {landmarks,behindLand} from '../src/landmarks.ts'
import {resolveContact,refloat} from '../src/contact-response.ts'
import {defaults,start,step} from '../src/sim.ts'
import {duneGrass} from '../src/dune-grass.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {base,patches,height}=await coastField(await read('vigo'),await read('alcabre')+'\n'+await read('toralla'))
const patch=patches.find(p=>p.source==='vao')

test('O Vao · relieve de Coruxo entre Samil y Toralla, abertura de dunas y punto de observación',()=>{
  assert.equal(patch.width*patch.rows,19285)
  assert.equal(patch.x0,vaoGrid.x0)
  let changed=0
  for(let j=0;j<patch.rows;j++)for(let i=0;i<patch.width;i++){
    const k=j*patch.width+i,x=patch.x0+8*i,z=patch.z0+8*j
    const raw=base.sample(x,z)
    assert.equal(patch.land[k],Math.max(0,raw))
    assert.equal(height(x,z),Math.max(0,patch.surface[k]))
    if(!i||!j||i===patch.width-1||j===patch.rows-1)assert.equal(patch.surface[k],raw)
    if(patch.surface[k]!==raw)changed++
  }
  assert.equal(changed,3841)
  const {place,mark}=openingView('vao')
  assert.equal(starts[place],vaoWatch)
  assert.equal(height(vaoWatch.x,vaoWatch.z),0)
  assert.equal(landmarks[mark].name,'Praia do Vao')
  assert.equal(behindLand({...vaoWatch,y:2.47},landmarks[mark],height),false)
  assert.ok(vaoSand(-5360,5108,height(-5360,5108))>.92)
  assert.equal(vaoDune(vaoMark.x,vaoMark.z,5),0)
  assert.ok(vaoDune(-5390,5195,height(-5390,5195))>.2)
  const g=duneGrass()
  const {position,normal,color}=g.attributes
  assert.equal(g.index.count/3,30)
  for(const attr of [position,normal,color])assert.ok(attr.array.every(Number.isFinite))
  for(let i=0;i<normal.count;i++){
    assert.ok(new T.Vector3().fromBufferAttribute(normal,i).length()>.99)
  }
  g.dispose()
})

test('O Vao · el agua avanza hacia el sur y las franjas claras vuelven con la bajamar',()=>{
  const r=samilWater(height,vaoBeach)
  r.setLevel(0)
  const first=r.lines.slice()
  assert.equal(first.length,105)
  for(const level of [0,.4,.8,1.2]){
    r.setLevel(level)
    for(const [i,z] of r.lines.entries()){
      const x=vaoBeach.first+4*i
      assert.ok(Math.abs(patch.sample(x,z)-level)<.001)
      if(level===1.2)assert.ok(z-first[i]>21&&z-first[i]<34)
      if(i>18&&i<86){
        assert.ok(r.tint(x,z)>.99)
        assert.equal(r.tint(x,z-280),0)
        assert.equal(r.tint(x,z+16),0)
      }
    }
  }
  r.setLevel(0)
  assert.deepEqual(r.lines,first)
})

test('El rayado del mapa coincide con el calado en las dos orientaciones de costa',()=>{
  assert.ok(bankVisible(-5470,4940,-5360,5094))
  assert.ok(bankVisible(-3960,3500,-3860,3650))
  assert.ok(!bankVisible(-240,40,500,500))
  for(const beach of [vaoBeach,samilBeach,coruxoBeach])for(const level of [0,.4,.8,1.2]){
    for(const [id,board] of [['oceanis',1],['j80',1],['ilca',1],['ilca',0]]){
      const draft=keelDraft(id,board)
      const spans=chartBank(beach,beach.first,4,80,draft,level)
      for(let i=0;i<80;i+=3){
        const t=beach.first+(i+.5)*4
        const limit=bankLimit(t,draft,level,beach)
        assert.equal(spans[i*2],limit??Infinity)
        for(const d of [.8,4,9,15,28,37,55,67]){
          const u=beach.edge(t)-d
          const p=beach.northFacing?{x:t,z:u}:{x:u,z:t}
          const hatched=spans[i*2]<=u&&u<=spans[i*2+1]
          assert.equal(hatched,shallow(p,draft,level))
          if(hatched)assert.ok(departureProblem(p,id,height,level,[],[],board))
        }
      }
    }
  }
})

function approach(boat,level,board=1){
  const x=-5360,s={...start(boat),x,z:vaoEdge(x)-83,board,heading:180}
  const input={...defaults(),from:67,sheet:53}
  for(let n=0;n<7200;n++){
    const pr={x:s.x,z:s.z,heading:s.heading}
    step(s,input,1/60,level)
    const hit=resolveContact(s,pr,height,[],undefined,level)
    if(hit)return {s,hit,range:vaoEdge(s.x)-s.z}
  }
  assert.fail('No toca la arena')
}

test('Coruxo · elevar la orza o pedir ayuda hacia el norte. La playa no es navegable en pleamar',()=>{
  for(const level of [0,.4,.8,1.2]){
    for(const [id,board] of [['oceanis',1],['j80',1],['ilca',1],['ilca',0]]){
      const {s,hit}=approach(id,level,board)
      assert.equal(hit.reason,'Encallado')
      assert.ok(s.grounded)
      assert.equal(s.speed,0)
      assert.ok(hit.normalZ<-.9)
      if(!hit.bank.keel){
        assert.ok(keelDraft(id,s.board)<=level+.05)
        continue
      }
      const {x,z,damage}=s
      hit.bank.towing=true
      const ahead=[{x,z:z-.25,radius:.8}]
      assert.equal(refloat(s,hit,height,ahead,level,1/60),false)
      assert.ok(hit.bank.blocked&&!hit.bank.towing)
      assert.equal(s.z,z)
      hit.bank.towing=true
      for(let i=0;i<1200&&s.grounded;i++)refloat(s,hit,height,[],level,1/60)
      assert.ok(!s.grounded&&underKeel(s,level)>.12)
      assert.ok(Math.abs(s.x-x)<2)
      assert.ok(s.z<z-2.5&&s.z>z-15)
      assert.equal(s.damage,damage)
    }
  }
  const {s,hit,range}=approach('ilca',0)
  const up=approach('ilca',0,0)
  assert.ok(Math.abs(range-up.range)<1.5)
  assert.ok(s.board<.1&&refloat(s,hit,height,[],.3,0))
})

for(const [beach,x0] of [[vaoBeach,-5384],[coruxoBeach,-4852]]){
test(beach.name+' · espuma con viento norte sobre las olas y los triángulos de costa',()=>{
  const grid=waterGrid(),tide=manualTide(height),s=samilSurf(new T.Scene(),height,beach)
  const g=s.mesh.geometry,p=g.attributes.position,c=g.attributes.color,idx=g.index.array
  const z0=beach.edge(x0)-5
  assert.equal(p.count,beach===vaoBeach?1155:385)
  let samples=0
  for(const level of [0,1.2])for(let time=0;time<4;time++){
    tide.setWind(0)
    tide.set(level)
    grid.update(tide.surface,x0,z0,time,1.4)
    const power=from=>{
      s.update(x0,z0,time,level,from,1.4,grid.surfaceY,1)
      let sum=0
      for(let i=0;i<c.count;i++)sum+=c.getW(i)
      return sum
    }
    const lee=power(180)
    assert.ok(power(0)>lee*1.6)
    for(let k=0;k<idx.length;k+=3){
      const i=idx[k],j=idx[k+1],l=idx[k+2]
      if(Math.abs(p.getX(i)-x0)>33)continue
      for(let a=1;a<5;a++)for(let b=1;b<6-a;b++){
        const q=6-a-b
        const x=(a*p.getX(i)+b*p.getX(j)+q*p.getX(l))/6
        const y=(a*p.getY(i)+b*p.getY(j)+q*p.getY(l))/6
        const z=(a*p.getZ(i)+b*p.getZ(j)+q*p.getZ(l))/6
        const gap=y-Math.max(grid.surfaceY(x-x0,z-z0),patch.sample(x,z))
        assert.ok(gap>0&&gap<.15)
        samples++
      }
    }
  }
  assert.equal(samples,24480)
  s.mesh.material.map.dispose()
  s.mesh.material.dispose()
  g.dispose()
  grid.water.dispose()
})
}
