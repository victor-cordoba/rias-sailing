import {coruxoPlots,beachBoulder} from '../src/coruxo.ts'
import {groundShade,shadeBounds} from '../src/ground-shade.ts'
import {underSpan,coveLight} from '../src/coruxo-light.ts'
import {onSpan} from '../src/toralla-site.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {coruxoWatch,coruxoEdge,coruxoMark,coruxoSand} from '../src/coruxo-site.ts'
import {coruxoBeach} from '../src/beach-profile.ts'
import {bankLimit,bankVisible,keelDraft,underKeel} from '../src/samil-bank.ts'
import {samilWater} from '../src/samil-surf.ts'
import {starts} from '../src/navigation.ts'
import {openingView} from '../src/chart-sight.ts'
import {chartPlace} from '../src/chart-places.ts'
import {landmarks,behindLand} from '../src/landmarks.ts'
import {resolveContact,refloat} from '../src/contact-response.ts'
import {defaults,start,step} from '../src/sim.ts'
const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {patches,height}=await coastField(await read('vigo'),await read('toralla'))
const cove=patches.find(p=>p.source==='vao')

test('A Fontaíña · salida en agua libre, etiqueta en la arena y dos puntas de roca',async()=>{
  const {place,mark}=openingView('coruxo')
  assert.equal(starts[place],coruxoWatch)
  assert.equal(height(coruxoWatch.x,coruxoWatch.z),0)
  assert.equal(chartPlace(coruxoWatch).x,coruxoMark.x)
  assert.equal(landmarks[mark].z,coruxoMark.z)
  assert.ok(!behindLand({...coruxoWatch,y:2.47},landmarks[mark],height))
  for(const [x,z] of [[-4976,4832],[-4736,4722]]){
    assert.ok(height(x,z)>1)
    assert.equal(coruxoSand(x,z,1),0)
    assert.equal(height(x-48,z),0)
    assert.equal(height(x+48,z),0)
  }
  assert.ok(height(-4848,4920)>2.5)
  assert.ok(coruxoSand(-4848,4920,3)>.9)
})

test('A Fontaíña · los 35 cortes de la orilla siguen el triángulo visible y la marea elegida',()=>{
  const {lines,setLevel}=samilWater(height,coruxoBeach)
  setLevel(0)
  const a=lines.slice()
  assert.equal(lines.length,35)
  for(const y of [.4,.8,1.2]){
    setLevel(y)
    for(let i=0;i<lines.length;i++){
      const x=coruxoBeach.first+i*4,z=lines[i]
      assert.ok(Math.abs(cove.sample(x,z)-y)<.002)
      assert.ok(Math.abs(a[i]-coruxoEdge(x))<.6)
      assert.ok(z>a[i]+10*y&&z<a[i]+14*y)
    }
  }
  setLevel(0)
  assert.deepEqual(lines,a)
})

test('Varada en A Fontaíña · sin trasladar la embarcación a otra playa al pedir ayuda',()=>{
  const x=-4852
  for(const boat of ['ilca','j80','oceanis','cat16']){
    const s={...start(boat),x,z:coruxoEdge(x)-65,heading:180}
    const input={...defaults(),from:67,sheet:53}
    const edge=bankLimit(x,keelDraft(boat),0,coruxoBeach)
    assert.ok(bankVisible(x-2,edge-2,x+2,edge+2))
    let hit
    for(let n=0;n<7200&&!hit;n++){
      const prev={x:s.x,z:s.z,heading:s.heading}
      step(s,input,1/60,0)
      hit=resolveContact(s,prev,height,[],undefined,0)
    }
    assert.equal(hit?.reason,'Encallado')
    assert.ok(hit.bank&&s.grounded&&hit.normalZ<-.78)
    hit.bank.towing=true
    const {z,x:before}=s
    for(let i=0;i<1200&&s.grounded;i++)refloat(s,hit,height,[],0,1/60)
    assert.ok(!s.grounded&&underKeel(s,0)>.12)
    assert.ok(s.z<z&&Math.abs(s.x-before)<4)
  }
})

test('A Fontaíña · el color de la ensenada conserva el canal más oscuro y el tablero da sombra',()=>{
  assert.ok(coveLight(-5330,4870)>.56)
  assert.ok(coveLight(-5330,4360)<.1)
  for(const u of [-100,100])for(const v of [-150,0,150]){
    const pier=onSpan(0,v),free=onSpan(u,v)
    assert.equal(underSpan(pier.x,pier.z),1)
    assert.equal(underSpan(free.x,free.z),0)
  }
  assert.equal(coveLight(-5832,4224),0)
  assert.equal(coveLight(-6144,4674),0)
})

test('Coruxo · pinos y granito en tierra, con su sombra al pie',()=>{
  const {trees,stones}=coruxoPlots(height)
  const occlusion=groundShade(height),{west,north,step,width}=shadeBounds
  assert.equal(occlusion.length,width*width)
  assert.equal(occlusion[0],255)
  assert.ok(trees.length>3000&&trees.length<6500,String(trees.length))
  for(const {x,y,z} of trees)assert.ok(y>0&&height(x,z)===y)
  for(const {x,z,y} of stones)assert.ok(y>0&&height(x,z)===y&&coruxoSand(x,z,y)<=.16)
})

test('Granito · tres bloques cerrados sin caras duplicadas y con las tapas orientadas',()=>{
  for(const seed of [3,5,28]){
    const g=beachBoulder(seed),idx=g.index.array
    assert.equal(idx.length,60*3)
    const counts=new Map()
    for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){
      const a=idx[i+j],b=idx[i+(j+1)%3],key=Math.min(a,b)*32+Math.max(a,b)
      counts.set(key,(counts.get(key)||0)+1)
    }
    assert.equal(counts.size,90)
    for(const v of counts.values())assert.equal(v,2)
    assert.ok(g.attributes.normal.getY(24)>0)
    g.dispose()
  }
})
