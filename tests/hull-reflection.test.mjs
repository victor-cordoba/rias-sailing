import test from 'node:test'
import assert from 'node:assert/strict'
import {writeDeckMask} from '../src/green-water.ts'
import {station,unraked} from '../src/lines-plan.ts'
import {contactStrip,waterline} from '../src/sections.ts'
import {rippleTexture} from '../src/ocean.ts'
import {rippleOffset,trains} from '../src/sea-surface.ts'

import {writeHullOptics} from '../src/hull-reflection.ts'
import {catFrame,catSkin,catFlank,keelAt} from '../src/cat-lines.ts'
import {fleet} from '../src/fleet.ts'

test('J/80 · la línea de contacto óptica coincide con la de la espuma en la banda alta',()=>{
  const mask=new Uint8Array(128*4)
  writeDeckMask(mask,'j80')
  for(const p of contactStrip('j80',16)){
    // Match the linear lookup between the two adjacent texel centres.
    const t=127*(p.z/8+.5),k=4*Math.floor(t),v=t%1
    const channel=i=>mask[k+i]*(1-v)+mask[k+i+4]*v
    const beam=channel(0)/127.5/.985,rise=channel(3)/510
    const taper=channel(2)/127.5-1,sheer=channel(1)/127.5+.024
    assert.ok(Math.abs(sheer-station(p.z).sheer)<.005)
    assert.ok(Math.abs(beam+.08*taper-station(p.z+.08).beam)<.01)
    for(const roll of [-.38,-.12,0,.024]){
      const side=waterline(p,0,Math.sin(roll))
      const x=side*Math.cos(roll),y=side*Math.sin(roll)
      // The stem is raked: the waterline belongs to a station farther forward.
      const wet=station(unraked(p.z)).beam*(.84+.055*p.z/4)*Math.sqrt(Math.max(0,1-((.06-y)/rise)**2))
      assert.ok(Math.abs(wet-x)<.005)
    }
  }
})

test('El cambio de casco recupera el pozo del ILCA sin restos del perfil del J/80',()=>{
  const mask=new Uint8Array(128*4)
  writeDeckMask(mask,'j80')
  const original=mask.slice()
  for(const boat of ['ilca','oceanis','cat16','ilca']){
    writeDeckMask(mask,boat)
    for(let i=0;i<128;i++){
      const z=4.23*(i/127-.5)
      assert.equal(mask[4*i+2]>0,boat==='ilca'&&z>.17&&z<1.57)
      assert.equal(mask[4*i+3],255)
    }
  }
  writeDeckMask(mask,'j80')
  assert.deepEqual(mask,original)
})

test('Las rachas cortas se repiten sin costura ni deriva al recentrar la malla',()=>{
  const {ripples,detail}=rippleTexture()
  const {data,width:n}=ripples.image
  const group=data.filter((_,i)=>i%4===3)
  const mean=group.reduce((a,b)=>a+b,0)/group.length
  assert.ok(Math.abs(mean-127.5)<1)
  assert.ok(group.some(x=>x<30)&&group.some(x=>x>225))
  for(let i=0;i<n;i++){
    assert.ok(Math.abs(group[n*i]-group[n*i+n-1])<15)
    assert.ok(Math.abs(group[i]-group[n*(n-1)+i])<15)
  }
  for(const train of trains){
    const sample=(cx,cz)=>{
      const [u,v]=rippleOffset(train,cx,cz,18463.79,-6557.5)
      const x=-14566.25-cx,y=cz-3109.125
      const c=Math.cos(train.turn),s=Math.sin(train.turn)
      return [u+(c*x-s*y)/train.span,v+(s*x+c*y)/train.span]
    }
    const before=sample(-14566,3109),after=sample(-14566.5,3109.5)
    for(const i of [0,1]){
      const delta=before[i]-after[i]
      assert.ok(Math.abs(delta-Math.round(delta))<1e-8)
    }
  }
  ripples.dispose()
  detail.dispose()
})

test('La segunda fila reproduce las secciones sumergidas de los cuatro barcos tras cambiar de modelo',()=>{
  const row=new Uint8Array(128*4)
  for(const id of ['j80','oceanis','ilca','cat16','j80']){
    writeHullOptics(row,id)
    for(const p of contactStrip(id,58)){
      const t=127*(p.z/fleet[id].length+.5),k=4*Math.floor(t),f=t%1
      const at=i=>(row[k+i]*(1-f)+row[k+i+4]*f)/255
      const width=2*at(0),chine=.5*at(1),rise=.75*at(3)
      assert.ok(Math.abs(chine-rise-p.bottom)<.005)
      if(id==='cat16'){
        const frame=catFrame(p.z)
        for(const side of [-1,1])for(const fraction of [.18,.45,.84]){
          const y=chine-rise*fraction
          const [power,deep]=catFlank[side<0?0:1]
          const x=width*(keelAt+side*(side<0?1+keelAt:1-keelAt)*(1-fraction**deep)**(1/power))
          assert.ok(Math.abs(width-frame.w)<.004)
          assert.ok(Math.abs(catSkin(frame,x/width)-y)<.005)
        }
      }else{
        assert.ok(Math.abs(width-p.width)<.0042)
        assert.ok(Math.abs(chine-p.chine)<.0011)
        for(const depth of [.15,.5,.87]){
          const y=chine-rise*depth
          const x=waterline(p,y)
          assert.ok(Math.abs(x-width*Math.sqrt(1-depth*depth))<.014)
        }
      }
    }
  }
})
