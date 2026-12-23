import test from 'node:test'
import assert from 'node:assert/strict'
import {writeDeckMask} from '../src/green-water.ts'
import {station} from '../src/lines-plan.ts'
import {contactStrip,waterline} from '../src/sections.ts'
import {rippleTexture} from '../src/ocean.ts'
import {rippleOffset,trains} from '../src/sea-surface.ts'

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
      const wet=beam*(.84+.055*p.z/4)*Math.sqrt(Math.max(0,1-((.06-y)/rise)**2))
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
