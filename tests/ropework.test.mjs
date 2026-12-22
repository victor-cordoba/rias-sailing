import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {cuts,headsailAngle} from '../src/player-boat.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {headsailSheets,lines,braid,winch} from '../src/ropework.ts'
import {barrel,bracket,drum,firstTurn,secondTurn,samplesPerSheet,sheaveRadius} from '../src/sheet-route.ts'
import {ring} from '../src/sheet-tube.ts'

test('La funda trenzada repite en las dos direcciones y comparte textura',()=>{
  const map=braid()
  assert.equal(braid(),map)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.ok(new Set(map.image.data).size>50)
  assert.equal(map.generateMipmaps,true)
})

for(const boat of ['j80','oceanis'])test(boat+' · las dos escotas siguen el puño al virar y al acuartelar',()=>{
  const [y,z,rise,foot,rake,up]=cuts[boat].jib
  const sail=new T.BufferAttribute(new Float32Array(sailRows*sailColumns*3),3)
  const hull=new T.Group(),jib=new T.Group(),cruiser=boat==='oceanis'
  const move=headsailSheets(hull,cruiser)
  const ropes=hull.getObjectByName('Escotas de foque')
  const axis=new T.Vector3(0,rise,rake).normalize()
  const mat=new T.Matrix4(),v=new T.Vector3(),tip=new T.Vector3(),end=new T.Vector3()
  jib.position.set(0,y,z)
  const blocks=hull.getObjectByName('Poleas de las escotas')
  const {position,normal,uv}=ropes.geometry.attributes
  const a=new T.Vector3(),b=new T.Vector3(),radial=new T.Vector3()
  assert.equal(position.count,2*samplesPerSheet*ring)
  assert.equal(blocks.count,4)
  const fixed=[-1,1].map(side=>{
    const group=new T.Group(),rig=lines(group)
    const metal={box(){},disc(){},rod(){}}
    winch(metal,rig,drum(cruiser,side),cruiser?.073:.067,[],0xffffff,cruiser?4:3)
    rig.finish()
    return group.children[0].geometry.attributes
  })
  for(let boom=-84;boom<=84;boom+=4)for(const load of [0,1])for(const held of [-1,0,1]){
    const angle=headsailAngle(boom,held)
    if(held)assert.equal(Math.sign(angle),held)
    jib.quaternion.setFromAxisAngle(axis,angle*Math.PI/180)
    shapeCloth(sail,rise,foot,rake,angle,load,4.2,up)
    move(jib,sail,angle,load)
    tip.fromBufferAttribute(sail,sail.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    for(const [row,side] of [-1,1].entries()){
      const [x,,z]=drum(cruiser,side)
      const wheels=[false,true].map((lower,i)=>{
        const {x,y,z,foot,postX:u,postZ:w}=bracket(cruiser,side,lower)
        blocks.getMatrixAt(2*row+i,mat)
        const hub=new T.Vector3(x,y,z)
        assert.ok(hub.distanceTo(v.setFromMatrixPosition(mat))<1e-6)
        return {hub,axis:new T.Vector3(0,1,0).transformDirection(mat),foot,u,w}
      })
      for(let i=0;i<samplesPerSheet;i++){
        const start=(row*samplesPerSheet+i)*ring
        // Opposite vertices recover the centre of the actual rendered tube.
        end.fromBufferAttribute(position,start).add(v.fromBufferAttribute(position,start+(ring-1)/2)).multiplyScalar(.5)
        if(!i)assert.ok(end.distanceTo(tip)<1e-6,'puño suelto')
        for(let j=0;j<ring;j++){
          v.fromBufferAttribute(position,start+j)
          radial.fromBufferAttribute(normal,start+j)
          assert.ok(Math.abs(radial.length()-1)<1e-6)
          assert.ok(v.addScaledVector(radial,-.006).distanceTo(end)<1e-6,'diámetro')
          if(i===samplesPerSheet-1){
            // No crack or shading discontinuity at the static/dynamic seam.
            assert.ok(v.fromBufferAttribute(position,start+j).distanceTo(a.fromBufferAttribute(fixed[row].position,j))<1e-6)
            assert.ok(radial.distanceTo(a.fromBufferAttribute(fixed[row].normal,j))<1e-6)
            assert.equal(uv.getY(start+j),0)
          }
        }
        if(i){
          const span=end.distanceTo(b)
          assert.ok(span>.0001,'tramo degenerado')
          assert.ok(Math.abs(span-(uv.getY(start)-uv.getY(start-ring))*.048)<1e-6,'paso de la trenza')
          if(i===barrel){
            const t=a.subVectors(end,b).normalize()
            const entry=Math.asin(t.y)*180/Math.PI
            assert.ok(entry>5&&entry<9.5,'entrada al winche '+entry)
            assert.ok(Math.abs(t.x*(end.x-x)+t.z*(end.z-z))<1e-6,'tangencia')
          }
          for(let j=0;j<=4;j++){
            v.lerpVectors(b,end,j*.25)
            assert.ok(Math.hypot(v.x,v.z-(cruiser?-1.1:-.65))>(cruiser?.099:.073),'mástil')
            if(cruiser){
              if(v.z> -3.38&&v.z<1.2)assert.ok(v.y>1.654,'caseta')
              if(v.z>1.11)assert.ok(Math.hypot(v.x-side*1.345,v.y-1.665)>.121,'brazola')
            }else if(v.z> -1.565&&v.z<.125)assert.ok(Math.max(Math.abs(v.x)-.66,v.y-1.036)>.006,'caseta')
            for(const {hub,u,w,foot} of wheels){
              assert.ok(v.distanceTo(hub)>sheaveRadius+.006,'roldana')
              assert.ok(Math.hypot(v.x-u,v.z-w,Math.max(foot-v.y,0,v.y-hub.y))>.015,'soporte')
            }
          }
        }
        if(i>=firstTurn&&i<barrel){
          const wheel=wheels[i<secondTurn?0:1]
          assert.ok(Math.abs(a.subVectors(end,wheel.hub).dot(wheel.axis))<1e-6,'salida de la garganta')
        }
        b.copy(end)
      }
    }
  }
})

test('Winches · el cabo de 12 mm libra el tambor, los dos labios, los rodillos y el brazo',()=>{
  for(const side of [-1,1])for(const [origin,r,entry,turns] of [
    [drum(false,side),.067,null,3],
    [drum(true,side),.073,null,4],
    [[side*.596,1.735,.87],.073,[side*.646,1.696,.392],4]
  ]){
    const [x,y,z]=origin
    const cylinders=[[x,y,z,r,turns===3?.116:.122]]
    const metal={
      box(){},
      disc:(u,v,w,radius,h)=>cylinders.push([u,v,w,radius,h]),
      rod:([a,b,c],[d,e,f],radius)=>{
        if(a===d&&c===f)cylinders.push([a,b,c,radius,e-b])
      }
    }
    let points
    winch(metal,{run:curve=>{points=curve}},origin,r,entry?[entry]:[],0xffffff,turns)
    const end=points.findIndex((p,i)=>i>40&&Math.abs(p[2]-z)<1e-8)
    assert.ok(end>90)
    const gap=Array(cylinders.length).fill(Infinity)
    for(let i=0;i<end+3;i++)for(let n=0;n<=24;n++){
      // Inspect chords between the samples, where a straight segment
      // inscribed in a circular helix gets closest to the barrel.
      const [u,v,w]=points[i].map((a,j)=>a+(points[i+1][j]-a)*n/24)
      for(const [j,[cx,cy,cz,radius,h]] of cylinders.entries()){
        const outward=Math.max(0,Math.hypot(u-cx,w-cz)-radius)
        gap[j]=Math.min(gap[j],Math.hypot(outward,Math.max(cy-v,v-cy-h,0))-.006)
      }
    }
    assert.ok(Math.min(...gap)>0,'Contacto en '+origin+' '+Math.min(...gap))
    assert.ok(gap[1]>.0009&&gap[2]>.0009)
  }
})

import {seamRelief} from '../src/sailcloth.ts'

test('El pujamen sigue la botavara sin pliegues invertidos y el foque conserva el puño alto',()=>{
  const widths={j80:.065,oceanis:.0635,ilca:.031}
  const sail=new T.BufferAttribute(new Float64Array(sailRows*sailColumns*3),3)
  function winding(a,b,c){
    return (sail.getY(b)-sail.getY(a))*(sail.getZ(c)-sail.getZ(a))-
      (sail.getZ(b)-sail.getZ(a))*(sail.getY(c)-sail.getY(a))
  }
  for(const [boat,{main,jib}] of Object.entries(cuts))for(const cut of [main,jib]){
    if(!cut)continue
    const [,,height,length,rake=0,rise=0]=cut
    for(const angle of [-84,-38,-10,0,10,38,84])for(const load of [0,.35,.7,1]){
      for(const time of [0,.37,.77,1.2,1.92,2.9]){
        shapeCloth(sail,height,length,rake,angle,load,time,rise)
        if(!rake)for(let i=sail.count-sailColumns;i<sail.count;i++){
          assert.ok(Math.abs(sail.getX(i))<widths[boat],boat)
        }
        assert.ok(Math.abs(sail.getY(sail.count-1)-rise)<1e-9)
        assert.ok(Math.abs(sail.getZ(sail.count-1)-length)<1e-9)
        for(let j=1;j<sailRows;j++)for(let i=1;i<sailColumns;i++){
          const c=j*sailColumns+i,a=c-sailColumns-1
          if(j>1&&winding(a,a+1,c-1)<=0)assert.fail(boat+' · triángulo superior invertido')
          if(winding(c-1,a+1,c)<=0)assert.fail(boat+' · triángulo inferior invertido')
        }
      }
    }
  }
})

test('Relieve de las velas · las costuras siguen el corte y la tinta queda plana',()=>{
  for(const jib of [false,true]){
    const map=seamRelief(jib)
    assert.equal(map.format,T.RedFormat)
    assert.equal(map.flipY,false)
    assert.equal(map.colorSpace,T.NoColorSpace)
    const {data,width:w,height:h}=map.image
    assert.equal(data.length,w*h)
    for(const u of [.11,.29,.78])for(let i=1;i<9;i++){
      const at=Math.floor(u*w)+w*Math.floor(h-i*(h+(jib?18:-9)*u)/11)
      assert.ok(data[at]>155)
      assert.equal(data[at-16*w],128)
    }
    assert.equal(data[Math.floor(w*.51)+w*Math.floor(h*(1-.376))],128)
    assert.ok(data.some(x=>x<100))
  }
})
