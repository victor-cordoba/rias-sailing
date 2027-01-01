import assert from 'node:assert/strict'
import test from 'node:test'
import {rande} from '../src/navigation.ts'
import {randeField} from '../src/rande-audio.ts'
import {roadY} from '../src/rande-traffic.ts'
import {sound} from '../src/storm.ts'

const a=rande.bearing*Math.PI/180
function listen(v,course=1,time=24){
  const eye={x:rande.x+v*Math.cos(a),z:rande.z+v*Math.sin(a),y:2.7}
  const {delay,water,cover}=randeField(time,rande.bearing-90*course,eye)
  return {v,first:delay,second:delay+water,cover}
}

test('Desde fuera del puente el trayecto hasta el ala es oblicuo en ambas bandas',()=>{
  const height=roadY-2-2.7
  for(const sign of [-1,1]){
    const under=listen(sign*20.24),outside=listen(sign*35)
    assert.ok(Math.abs(under.first-2*height/sound)<1e-8)
    assert.ok(Math.abs(outside.first-2*Math.hypot(height,35-20.24)/sound)<1e-8)
    assert.ok(outside.first-under.first>.014)
    assert.ok(Math.abs(outside.second-under.second-(outside.first-under.first))<1e-8)
  }
})

test('Cruzar las dos alas en sentido inverso conserva cada retardo y la transición',t=>{
  // Altura fija para aislar el movimiento por debajo de la estructura.
  const cross=sign=>Array.from({length:961},(_,i)=>listen(sign*(480-i)*2.85/30,sign,i/30))
  const out=cross(1),back=cross(-1)
  for(const [i,f] of out.entries()){
    const other=back[back.length-1-i]
    for(const key of ['first','second','cover'])assert.equal(f[key],other[key])
  }
  for(const path of [out,back]){
    const peak=[0,0],edge=[0,0]
    for(let i=1;i<path.length;i++){
      const p=path[i-1],q=path[i],a=Math.abs(p.v),b=Math.abs(q.v)
      if(Math.max(a,b)>44||Math.min(a,b)<11.73)continue
      const side=q.v>0?1:0
      const step=1000*Math.max(Math.abs(q.first-p.first),Math.abs(q.second-p.second))
      peak[side]=Math.max(peak[side],step)
      if((a-21.55)*(b-21.55)<=0)edge[side]=step
    }
    for(let i=0;i<2;i++){
      assert.ok(peak[i]>0&&peak[i]<.27)
      assert.ok(edge[i]>0&&edge[i]<.02)
    }
    t.diagnostic(JSON.stringify({from:path[0].v,peakMs:peak,edgeMs:edge}))
  }
})
