import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {cuts,headsailAngle} from '../src/player-boat.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {batch} from '../src/deck.ts'
import {braidMaps} from '../src/braid.ts'
import {headsailSheets,lines,braid,winch,cord,coverTurns,drumPivot} from '../src/ropework.ts'
import {barrelOf,bracket,drum,leadArm,leadEye,samplesOf,sheaveRadius,sheetTurns,turnStart} from '../src/sheet-route.ts'
import {ring} from '../src/sheet-tube.ts'

test('La funda trenzada repite en las dos direcciones y comparte textura',()=>{
  const map=braid()
  assert.equal(braid(),map)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.ok(new Set(map.image.data).size>50)
  assert.equal(map.generateMipmaps,true)
})

test('Cabos · el hilo testigo cambia el tinte sin excavar el relieve de la funda',()=>{
  const {colour,relief}=braidMaps()
  const {data,width:n}=relief.image,rgb=colour.image.data
  assert.equal(relief.format,T.RedFormat)
  assert.equal(colour,braid())
  assert.equal(data.length,n*n)
  assert.equal(rgb.length,4*n*n)
  let dyes=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=x+n*y
    for(const t of [(x+n/4)%n+n*y,x+n*((y+n/4)%n)]){
      assert.equal(data[k],data[t])
      if(Math.abs(rgb[k*4]-rgb[t*4])>40)dyes++
    }
    for(const t of [(x+n/2)%n+n*y,x+n*((y+n/2)%n)]){
      assert.equal(rgb[k*4],rgb[t*4])
    }
  }
  assert.ok(dyes>n*n/2)
  const short=cord(0xffffff,2),long=cord(0xffffff,3)
  for(const [mat,n] of [[short,2],[long,3]]){
    assert.equal(mat.map.source,colour.source)
    assert.equal(mat.bumpMap.source,relief.source)
    assert.equal(mat.map.repeat.y,n)
    assert.equal(mat.bumpMap.repeat.y,n)
  }
  assert.equal(colour.repeat.y,1)
  assert.equal(relief.repeat.y,1)
})

test('Winche · las ocho puntas y el fondo del alojamiento quedan libres bajo la manivela',()=>{
  for(const cruiser of [false,true]){
    const g=new T.Group(),parts=batch(g,.46,.28,.013),running=lines(g)
    const r=cruiser?.073:.067,h=cruiser?.122:.116
    parts.disc(0,0,0,r,h,0xc1cdd1)
    winch(parts,running,[0,0,0],r,[],0xffffff,cruiser?4:3)
    parts.finish()
    running.finish()
    assert.equal(g.children.length,2)
    const ray=new T.Raycaster()
    function surface(d,a){
      ray.set(new T.Vector3(d*Math.cos(a),.22,d*Math.sin(a)),new T.Vector3(0,-1,0))
      const hit=ray.intersectObjects(g.children)[0]
      assert.equal(hit.object,g.children[0])
      return hit.point.y-h
    }
    const floor=surface(0,0)
    assert.ok(Math.abs(floor-.0075)<1e-6)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      assert.ok(Math.abs(surface(.0115,a)-floor)<1e-6)
      assert.ok(Math.abs(surface(.0115,a+Math.PI/8)-floor-.0115)<1e-6)
    }
  }
})

for(const boat of ['j80','oceanis'])test(boat+' · las dos escotas siguen el puño al virar y al acuartelar',()=>{
  const [y,z,rise,foot,rake,up]=cuts[boat].jib
  const sail=new T.BufferAttribute(new Float32Array(sailRows*sailColumns*3),3)
  const hull=new T.Group(),jib=new T.Group(),cruiser=boat==='oceanis'
  const move=headsailSheets(hull,cruiser)
  const samplesPerSheet=samplesOf(cruiser),barrel=barrelOf(cruiser),turns=sheetTurns(cruiser)
  const ropes=hull.getObjectByName('Escotas de foque')
  const axis=new T.Vector3(0,rise,rake).normalize()
  const mat=new T.Matrix4(),v=new T.Vector3(),tip=new T.Vector3(),end=new T.Vector3()
  jib.position.set(0,y,z)
  const blocks=hull.getObjectByName('Poleas de las escotas')
  const {position,normal,uv}=ropes.geometry.attributes
  const a=new T.Vector3(),b=new T.Vector3(),radial=new T.Vector3()
  assert.equal(position.count,2*samplesPerSheet*ring)
  assert.equal(blocks.count,2*turns)
  const sky=new T.Vector3(0,1,0),aft=new T.Vector3(0,0,1)
  const fixed=[-1,1].map(side=>{
    const group=new T.Group(),rig=lines(group)
    const metal={loft(){},screw(){},panel(){},disc(){},rod(){},box(){}}
    winch(metal,rig,drum(cruiser,side),cruiser?.073:.067,[],0xffffff,cruiser?4:3)
    rig.finish()
    return group.children[0].geometry.attributes
  })
  for(let boom=-84;boom<=84;boom+=4)for(const load of [0,1])for(const held of [-1,0,1]){
    const angle=headsailAngle(boom,held)
    if(held)assert.equal(Math.sign(angle),-held,'acuartelado por barlovento')
    jib.quaternion.setFromAxisAngle(axis,angle*Math.PI/180)
    shapeCloth(sail,rise,foot,rake,angle,load,4.2,up)
    const paid=move(jib,sail,angle,load)
    tip.fromBufferAttribute(sail,sail.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    for(const [row,side] of [-1,1].entries()){
      const [x,,z]=drum(cruiser,side)
      const wheels=[false,true].map((lower,i)=>{
        const {x,y,z,foot,postX:u,postZ:w}=bracket(cruiser,side,lower)
        blocks.getMatrixAt(turns*row+turns-2+i,mat)
        const hub=new T.Vector3(x,y,z)
        assert.ok(hub.distanceTo(v.setFromMatrixPosition(mat))<1e-6)
        return {hub,axis:new T.Vector3(0,1,0).transformDirection(mat),foot,u,w}
      })
      if(!cruiser){
        // El motón del carro cuelga de su ojo, de pie, y se mece sin tumbarse.
        blocks.getMatrixAt(turns*row,mat)
        const eye=new T.Vector3(...leadEye(side)),hub=new T.Vector3().setFromMatrixPosition(mat)
        const axis=new T.Vector3(0,1,0).transformDirection(mat),arm=a.subVectors(hub,eye)
        assert.ok(Math.abs(arm.length()-leadArm)<1e-6,'motón suelto de su ojo')
        assert.ok(Math.abs(arm.dot(axis))<1e-6,'el ojo no queda en el plano de la roldana')
        assert.ok(arm.angleTo(sky)<46*Math.PI/180,'motón tumbado '+arm.angleTo(sky)*180/Math.PI)
        assert.ok(Math.abs(axis.dot(aft))<.12,'la roldana no mira a popa')
        // El carro queda bajo la escota; su ojo no es un poste junto a la roldana.
        wheels.unshift({hub,axis,foot:eye.y,u:1e3,w:1e3})
      }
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
            // La trenza llega al tambor con la fase de la escota que ha pasado.
            assert.ok(Math.abs(uv.getY(start+j)-coverTurns(paid[row]))<1e-6)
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
        if(i>=turnStart(0)&&i<barrel){
          const wheel=wheels[Math.floor((i-turnStart(0))/(turnStart(1)-turnStart(0)))]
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
      loft(){},screw(){},panel(){},box(){},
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

test('el chicote del winche corre, se suelta de la mordaza al amollar y vuelve a morder al cazar',()=>{
  const hull=new T.Group(),centre=drum(false,-1),radius=.067+.00645
  const pivot=drumPivot(hull,centre,-1).parent
  const move=headsailSheets(hull,false),jib=new T.Group()
  const sail=new T.BufferAttribute(new Float32Array(6),3)
  let time=0
  const haul=(x,dt=1/60)=>{sail.setXYZ(1,x,1.3,-1.6);return move(jib,sail,10,1,time+=dt)[0]}
  const tail=hull.getObjectByName('Chicotes de las escotas').children[0].geometry.attributes
  // Centro de cada anillo, vueltas dadas al tambor y altura máxima del cabo.
  const shape=()=>{
    let turns=0,top=-Infinity,before
    for(let j=0;j<tail.position.count/9;j++){
      const x=(tail.position.getX(9*j)+tail.position.getX(9*j+4))/2-centre[0]
      const y=(tail.position.getY(9*j)+tail.position.getY(9*j+4))/2-centre[1]
      const z=(tail.position.getZ(9*j)+tail.position.getZ(9*j+4))/2-centre[2]
      if(Math.hypot(x,z)>radius+.04)break
      const a=Math.atan2(z,x)
      if(before!==undefined)turns+=((a-before+3*Math.PI)%(2*Math.PI)-Math.PI)/(2*Math.PI)
      before=a
      top=Math.max(top,y)
    }
    return {turns,top}
  }
  const port=haul(.4)
  const tube=hull.getObjectByName('Escotas de foque').geometry.attributes.uv
  const seam=tube.getY(samplesOf(false)*ring-1)
  assert.ok(Math.abs(seam-coverTurns(port))<1e-6)
  // La trenza del chicote sigue donde la deja la escota.
  assert.ok(Math.abs(tail.uv.getY(0)-seam)<.0021)
  // Mordido: tres vueltas y la de arriba en la ranura de la mordaza.
  const made=shape()
  assert.ok(made.turns>3.7&&made.turns<3.9,'vueltas '+made.turns)
  assert.ok(Math.abs(made.top-(.116-.009))<1e-6)
  assert.ok(!pivot.rotation.y)
  // Al amollar el tambor no gira, el cabo sale de la mordaza y queda una vuelta.
  let between=0
  for(let i=1;i<=90;i++){
    haul(.4+.5*i/90)
    const {turns}=shape()
    if(turns>2&&turns<3.5)between++
  }
  const eased=shape()
  assert.ok(!pivot.rotation.y)
  assert.ok(between>5,'las vueltas saltan')
  assert.ok(eased.turns>1.7&&eased.turns<2.05,'vueltas '+eased.turns)
  assert.ok(eased.top<.06,'sigue en la mordaza')
  // Al cazar el tambor gira con el cabo, vuelven las vueltas y muerde.
  const out=haul(.9)
  let home
  for(let i=1;i<=120;i++)home=haul(.9-.5*Math.min(1,i/60))
  // Menos el centímetro de holgura de los trinquetes.
  assert.ok(Math.abs(-pivot.rotation.y-(out-.01-home)/radius)<1e-9)
  const again=shape()
  assert.ok(Math.abs(again.turns-made.turns)<1e-6&&Math.abs(again.top-made.top)<1e-6)
  // Un flameo de menos de un centímetro ni lo hace avanzar ni suelta el cabo.
  const turned=pivot.rotation.y
  for(let i=0;i<20;i++)haul(.4+.004*(i%2))
  assert.equal(pivot.rotation.y,turned)
  assert.ok(Math.abs(shape().top-made.top)<1e-6)
})
