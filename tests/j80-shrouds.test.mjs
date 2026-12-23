import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,Triangle,Vector3} from 'three/webgpu'
import {shapeCloth,shapeJ80} from '../src/cloth-shape.ts'
import {cuts} from '../src/player-boat.ts'
import {j80Rig,j80Boom,j80BoomLimit,rigSide,shroudPoint,supportJ80} from '../src/j80-shrouds.ts'

function sail(request,load,time,mode='membrane'){
  const coarse=mode==='rival'
  const angle=j80Boom(request),cols=coarse?13:25,rows=coarse?19:37
  const p=new BufferAttribute(new Float32Array(cols*rows*3),3)
  const [,,height,chord]=cuts.j80.main
  if(mode==='membrane')shapeJ80(p,cuts.j80.main,angle,load,time,{angle:-Math.sign(angle)*119,speed:load*8+5})
  else shapeCloth(p,height,chord,0,angle,load,time,0,cols,rows)
  const free=p.array.slice()
  const {side,bend}=supportJ80(p,angle,load,cols,rows,!coarse)
  return {angle,side,bend,cols,rows,p,free}
}

test('J/80 · al soltar escota quedan fijos el mástil, la cruceta, los cadenotes y la botavara',()=>{
  assert.ok(j80BoomLimit>60&&j80BoomLimit<70)
  const {foot,tip,head,tack,wire,boom}=j80Rig
  const q=new Vector3()
  for(const sign of [-1,1]){
    const close=sail(33*sign,1,1)
    assert.deepEqual(close.p.array,close.free)
    assert.deepEqual(close.bend,[0,0])
    const loaded=sail(88*sign,1,1),slack=sail(88*sign,0,1)
    assert.equal(loaded.angle,sign*j80BoomLimit)
    assert.ok(loaded.bend[0]>.018&&loaded.bend[0]<.044)
    assert.ok(loaded.bend[1]>.009&&loaded.bend[1]<.034)
    assert.ok(loaded.bend[0]>slack.bend[0]&&slack.bend[0]>0)
    assert.deepEqual(loaded.p.array,sail(88*sign,1,1).p.array)
    for(const [span,t,v] of [[0,0,foot],[0,1,tip],[1,0,tip],[1,1,head]]){
      shroudPoint(q,sign,span,t,loaded.bend[span])
      assert.ok(q.distanceTo(new Vector3(...rigSide(v,sign)))<1e-7)
    }
    const a=loaded.angle*Math.PI/180
    for(let i=0;i<=200;i++){
      shroudPoint(q,sign,0,i/200,0)
      const d=q.x*Math.cos(a)-(q.z-tack[2])*Math.sin(a)
      assert.ok(Math.hypot(d,q.y-tack[1])>wire+boom)
    }
    for(let i=0;i<loaded.p.count;i++){
      const {p,cols,free}=loaded
      if(i%cols===0||i===p.count-1)assert.equal(p.getX(i),free[3*i])
      if(i>=cols&&i%cols)assert.ok(p.getZ(i)>p.getZ(i-1))
      assert.equal(p.getY(i),free[3*i+1])
      assert.equal(p.getZ(i),free[3*i+2])
    }
  }
})

// Check triangles, including the diagonal inside each cell. Inflate each
// sample by half the segment spacing so the whole cable is covered.
test('J/80 · ambas amuras libran obenques, cruceta y driza con las dos mallas',()=>{
  const tri=new Triangle(),tmp=new Vector3(),q=new Vector3()
  const {tip,inner,root,halyard,lead,tack,segments,wire,spreader}=j80Rig
  const origin=new Vector3(...tack),up=new Vector3(0,1,0)
  for(const mode of ['membrane','fallback','rival'])for(const request of [-88,-56,-45,-35,35,45,56,88]){
    for(const load of [0,.5,1]){
      const {p,side,bend,angle,cols,rows}=sail(request,load,load*2.73+.41,mode)
      const v=Array.from({length:p.count},(_,k)=>new Vector3().fromBufferAttribute(p,k))
      function check(a,b,r){
        const n=Math.ceil(a.distanceTo(b)/.006),margin=r+a.distanceTo(b)/(2*n)
        for(let i=0;i<=n;i++){
          q.lerpVectors(a,b,i/n).sub(origin).applyAxisAngle(up,-angle*Math.PI/180)
          const row=(rows-1)*(1-q.y/cuts.j80.main[2])
          for(let j=Math.max(0,Math.floor(row)-1);j<=Math.min(rows-2,Math.ceil(row));j++){
            for(let k=j*cols;k<(j+1)*cols-1;k++){
              const a=v[k],b=v[k+cols],c=v[k+cols+1],d=v[k+1]
              if(Math.min(a.z,b.z)>q.z+margin||Math.max(c.z,d.z)<q.z-margin)continue
              for(const pt of [a,c]){
                if(!j&&pt===a)continue // The head row collapses to one point.
                tri.set(pt,b,d).closestPointToPoint(q,tmp)
                assert.ok(q.distanceTo(tmp)>margin,'Intersección con la mayor a '+request+'°')
              }
            }
          }
        }
      }
      const point=p=>new Vector3(...rigSide(p,side))
      check(point(root),point(tip),spreader)
      check(point(inner),point(tip),.0055)
      check(point(halyard),point(lead),.006)
      for(let span=0;span<2;span++){
        const a=new Vector3(),b=new Vector3()
        shroudPoint(a,side,span,0,bend[span])
        for(let i=1;i<=segments;i++){
          shroudPoint(b,side,span,i/segments,bend[span])
          check(a,b,wire)
          a.copy(b)
        }
      }
    }
  }
})

test('La botavara del J/80 apoya en el obenque aunque se largue toda la escota',async()=>{
  const {start,step,defaults,loadRatio}=await import('../src/sim.ts')
  for(const side of [-1,1]){
    const s={...start(),heading:180,boom:33*side}
    const c={...defaults(),sheet:88,from:side>0?15:345}
    for(let j=0;j<600;j++){
      step(s,c,1/60)
      assert.ok(Math.abs(s.boom)<=j80BoomLimit)
    }
    assert.ok(Math.abs(s.boom)>62)
    assert.ok(s.speed>1)
    assert.equal(loadRatio(s,c),0)
  }
})
