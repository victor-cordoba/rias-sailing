import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {coastField} from '../src/height-field.ts'
import {terraces,buildOldWaterfront,inOldWaterfront,vigoPoint} from '../src/vigo-front.ts'
import {starts} from '../src/navigation.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const data=await read('harbours')
const {base,patches,height,peak}=await coastField(await read('vigo'),data)

test('La costa local coincide con los recortes del MDT05 revisados',()=>{
  assert.equal(createHash('sha256').update(data).digest('hex'),'1def49ead584f9c13c2d1778a5546ecc1904201349ce13b02545038f60d3a38a')
  assert.deepEqual(patches.filter(p=>!p.interpolated).map(p=>[p.x0,p.z0,p.width,p.rows,p.step]),
    [[-1152,-896,401,257,8],[-5248,-2304,289,145,8],[4320,-6176,289,329,8]])
  assert.ok(Number.isNaN(height(-26000,0)))
  for(const {x,z,name} of starts)if(z>-14848)assert.equal(height(x,z),0,name)
})

test('Los bordes de 8 m siguen los triángulos de 32 m, incluidos los faldones',()=>{
  for(const p of patches){
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      if(i&&j&&i<p.width-1&&j<p.rows-1)continue
      const x=p.x0+i*p.step,z=p.z0+j*p.step
      // Fine meets fine at the joints of the seafront of Baiona.
      if(!i&&p.joints.includes('west')||!j&&p.joints.includes('north')||
        i===p.width-1&&p.joints.includes('east')||j===p.rows-1&&p.joints.includes('south'))continue
      if(p.joints.length)assert.ok(Math.abs(p.sample(x,z)-base.sample(x,z))<1e-6)
      else assert.equal(p.sample(x,z),base.sample(x,z))
    }
  }
})

test('La carta y los contactos interpolan la diagonal de la malla local',()=>{
  for(const p of patches){
    let changed=0
    for(let j=9;j<p.rows-10;j+=2)for(let i=9;i<p.width-10;i+=2){
      const x=p.x0+i*8,z=p.z0+j*8,k=i+j*p.width,w=p.width
      const a=p.surface[k],b=p.surface[k+1],c=p.surface[k+w],d=p.surface[k+w+1]
      assert.equal(height(x+2,z+2),Math.max(0,(2*a+b+c)/4))
      assert.equal(height(x+6,z+6),Math.max(0,(b+c+2*d)/4))
      if((a>0)!==(base.sample(x,z)>0))changed++
    }
    // The seafront of Baiona corrects the coarse relief as well.
    assert.ok(changed>5||p.source==='paseo')
  }
})

import {coastLight} from '../src/coast-light.ts'
test('La silueta de costa y edificios responde a la dirección del reflejo',()=>{
  const profile=coastLight((_x,z)=>z>500?100:0,[{x:0,z:-250,top:35,radius:20}])
  profile.update(0,0)
  assert.equal(profile.cover({x:1,y:0,z:0},0,0),0)
  assert.ok(profile.cover({x:0,y:.07,z:-.9975},0,-20)>0)
  assert.ok(profile.cover({x:0,y:.08,z:.9968},0,20)>0)
  assert.equal(profile.cover({x:0,y:.5,z:-.866},0,-20),0)
  profile.update(600,0)
  assert.equal(profile.cover({x:0,y:.07,z:-.9975},0,-20),0)
})

import {approach,roadDistance} from '../src/approach.ts'
import {rande} from '../src/navigation.ts'
test('Rande · los accesos siguen el corredor PNOA por encima del terreno y mantienen el vano',()=>{
  const a=rande.bearing*Math.PI/180,sa=Math.sin(a),ca=Math.cos(a)
  for(const sign of [-1,1]){
    for(let s=0;s<=779;s++){
      for(const v of [-21,-18,-10,0,10,18,21]){
        const q=approach(s*sign,v)
        assert.ok(Math.abs(roadDistance(q.x,q.z)-Math.abs(v))<1e-6)
        if(s<=347)assert.ok(q.x===s*sign&&q.z===v&&q.rise===0)
        const x=rande.x+sa*q.x+ca*q.z,z=rande.z-ca*q.x+sa*q.z
        assert.ok(height(x,z)<48.4+q.rise,'Ladera sobre el firme en '+[s*sign,v])
      }
    }
  }
})

import {onQuay,quayHeight} from '../src/waterfront.ts'
import {landmarks,behindLand,sightline} from '../src/landmarks.ts'
test('Vigo · el borde del MDT queda detrás del paramento de Trasatlánticos',()=>{
  for(let along=-260;along<=260;along+=.5){
    const h=d=>{const p=onQuay(along,d);return height(p.x,p.z)}
    for(const d of [-45,-20,-5,0])assert.equal(h(d),0)
    for(const d of [3,10,17])assert.ok(h(d)>0)
  }
  for(const [u,d] of [[-285,0],[310,0],[0,-43],[0,11]]){
    const p=onQuay(u,d)
    assert.equal(quayHeight(p.x,p.z,5),5)
  }
})

test('Vigo · rótulo de la Estación, amarres y visuales desde las dos salidas',()=>{
  for(const [site,name,angle] of [
    ['Marina · Vigo','Pantalanes del Náutico',225],
    ['Marina · Vigo','Marina del Náutico',114],
    ['Marina · Vigo','Paseo del Náutico',198],
    ['Trasatlánticos · Vigo','Rótulo VIGO',143]
  ]){
    const eye={...starts.find(p=>p.name===site),y:2.1}
    const target=landmarks.find(p=>p.name===name)
    assert.ok(Math.abs(sightline(eye,target).bearing-angle)<2)
    assert.equal(behindLand(eye,target,height),false)
  }
})

import {armHeight,westFace,promenadeHeight} from '../src/harbour-arms.ts'

test('Náutico · el paseo tapa la pendiente y conserva el terreno tras el muro',()=>{
  for(let x=192;x<=296;x+=.25){
    const {z}=westFace(x)
    assert.equal(height(x,z),0)
    assert.ok(height(x,z+6)>0)
  }
  for(const [x,z] of [[184,240],[304,192],[240,176],[240,280]]){
    assert.equal(promenadeHeight(x,z,5),5)
  }
  assert.equal(promenadeHeight(248,208,-3),-3)
})

test('Náutico · se retiran solo las franjas bajas duplicadas y se conserva el arranque',()=>{
  const p=patches[0]
  let count=0
  for(let z=96;z<=264;z+=8)for(let x=256;x<=656;x+=8){
    const idx=(z-p.z0)/8*p.width+(x-p.x0)/8
    const h=p.land[idx]
    const refined=armHeight(x,z,h)
    if(h===refined)continue
    assert.ok(h===1||h===2)
    assert.equal(p.surface[idx],-2)
    count++
  }
  assert.equal(count,97)
  assert.equal(height(296,192),2)
  assert.ok(height(624,232)>0)
  for(const [bearing,limit] of [[115,330],[152,150]]){
    const a=Math.PI*bearing/180
    for(let r=0;r<limit;r+=.5)assert.equal(height(274+Math.sin(a)*r,124-Math.cos(a)*r),0)
  }
})

test('Trasatlánticos · el encuentro con los duques de alba no forma una rampa al mar',()=>{
  for(let u=260;u<=294;u+=.25){
    for(const d of [-14,-4,0]){
      const p=onQuay(u,d)
      assert.equal(height(p.x,p.z),0)
    }
  }
  for(let d=4;d<=40;d++){
    const p=onQuay(268,d)
    assert.ok(height(p.x,p.z)>0)
  }
})

import {apronPoint,apronHeight} from '../src/domaio.ts'

test('Domaio · cantil al sur, esquina de levante y enlace con la plataforma vecina',()=>{
  function h(u,d){
    const p=apronPoint(u,d)
    return height(p.x,p.z)
  }
  for(let u=-77;u<=77;u+=.25){
    for(const d of [-12,-4,0])assert.equal(h(u,d),0)
    if(u<=75)for(const d of [6,8,10])assert.ok(h(u,d)>0)
  }
  for(let d=0;d<=12;d+=.25){
    for(const u of [77,81,87])assert.equal(h(u,d),0)
  }
  for(let d=6;d<=18;d+=.25)for(const u of [71,69,67])assert.ok(h(u,d)>0)
  for(let u=-69;u<=69;u+=.5)for(let d=0;d<=77;d+=.5)assert.ok(h(u,d)<3.6)
  assert.equal(apronHeight(4794,-5226,4),4)
  assert.equal(apronHeight(4794,-5108,-3),-3)
})

test('Vigo · alineaciones de PNOA sobre el MDT, con pasos abiertos y manzanas separadas',()=>{
  assert.deepEqual(vigoPoint(384,640),{x:0,z:0})
  assert.equal(terraces.length,27)
  const bands=terraces.map(({x,z,angle,width,depth})=>{
    const c=Math.cos(angle),s=Math.sin(angle)
    return {
      width,depth,at:(u,v)=>[x+c*u+s*v,z-s*u+c*v],
      inside:(X,Z)=>{const u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c
        return u>=0&&u<=width&&v>=0&&v<=depth}
    }
  })
  const n=Math.hypot(114,85)
  for(const row of bands)for(let u=0;u<=32;u++)for(let v=0;v<=8;v++){
    const [x,z]=row.at(row.width*u/32,row.depth*v/8)
    assert.ok(height(x,z)>=3.5)
    assert.ok(inOldWaterfront(x,z))
    assert.ok(!bands.some(b=>b!==row&&b.inside(x,z)))
    const along=(114*(x+48)-85*(z-270))/n,inland=(85*(x+48)+114*(z-270))/n
    assert.ok(inland>218||along>48||along< -110)
    assert.ok(Math.abs(along+72)>3.2||inland>259)
  }
})
test('Vigo · fachadas, tejados y arbolado acotados sin crear nuevos obstáculos en el puerto',()=>{
  const kinds=new Map()
  let parts=0
  buildOldWaterfront((x,z,angle)=>({
    at:(u,v)=>({x:x+u*Math.cos(angle)+v*Math.sin(angle),z:z-u*Math.sin(angle)+v*Math.cos(angle)}),
    put:(color,a,b,c,w,h,d,kind='box')=>{
      assert.ok([color,a,b,c,w,h,d].every(Number.isFinite))
      assert.ok(w>0&&h>0&&d>0&&b<85)
      kinds.set(kind,(kinds.get(kind)??0)+1)
      parts++
    }
  }),height)
  assert.ok(kinds.get('hip')>50&&kinds.get('tree')>70&&kinds.get('pane')>60)
  assert.ok(parts<4000)
})

import * as T from 'three/webgpu'
import {approaches,northArm,platform,rampFrame,rampSet,promenadeRow,plot} from '../src/cangas-marina.ts'

test('Cangas · eje y plataforma de la cabeza norte levantados sobre el MDT',()=>{
  const {x,z,length,width,angle}=northArm
  const c=Math.cos(angle),s=Math.sin(angle)
  const ground=(u,v)=>height(x+c*u+s*v,z-s*u+c*v)
  let wet=0,total=0
  for(let u=-length/2;u<=length/2;u+=.5)for(let v=-width/2;v<=width/2;v+=.5){
    if(!ground(u,v))wet++
    total++
  }
  assert.ok(wet/total<.12)
  const r=platform.size/2
  for(let u=-r;u<=r;u+=.5)for(let v=-r;v<=r;v+=.5){
    const h=ground(platform.u+u,platform.v+v)
    assert.ok(h>0&&h<3.34)
  }
  // The former long pier reached water past the tip in PNOA 4-3.
  assert.equal(ground(-111,0),0)
})

test('Cangas · bisagra seca, rodillo flotante y pasamanos en los ocho pantalanes',()=>{
  const parent=new T.Group(),box=new T.BoxGeometry(),mat=new T.MeshStandardMaterial()
  const update=rampSet(parent,box,mat)
  const mesh=parent.children[0],stride=mesh.count/approaches.length
  assert.equal(approaches.length,8)
  assert.equal(parent.children.length,1)
  assert.ok(Number.isInteger(stride))
  const matrix=new T.Matrix4(),p=new T.Vector3()
  update(0,0,true,.44)
  assert.equal(mesh.visible,false)
  for(const level of [0,.44,1.2,0]){
    update(-4490,-1905,false,level)
    assert.ok(mesh.visible)
    const ver=mesh.instanceMatrix.version
    update(-4490,-1905,false,level)
    assert.equal(mesh.instanceMatrix.version,ver)
    for(const [i,pier] of approaches.entries()){
      const frame=rampFrame(pier,level)
      mesh.getMatrixAt(i*stride,matrix)
      p.set(0,.5,.5).applyMatrix4(matrix)
      assert.ok(Math.abs(p.y-pier.top)<.00001)
      assert.ok(Math.hypot(p.x-frame.x,p.z-frame.z)<.0005)
      p.set(0,.5,-.5).applyMatrix4(matrix)
      assert.ok(Math.abs(p.y-.61-level)<.00001)
      assert.ok(Math.abs(Math.hypot(p.x-frame.x,p.z-frame.z)-20)<.0005)
      for(let t=0;t<=100;t++)for(let j=-4;j<=4;j++){
        p.set(j/8,-.5,.5-t/100).applyMatrix4(matrix)
        assert.ok(p.y-height(p.x,p.z)>.11,'La rampa '+i+' roza el terreno')
      }
    }
  }
  mesh.dispose()
  mat.dispose()
  box.dispose()
})

test('Cangas · zócalos de las fachadas sin aire bajo la base en pendiente',()=>{
  const {x,z,angle}=promenadeRow,c=Math.cos(angle),s=Math.sin(angle)
  let bases=0,houses=0
  for(let i=0;i<34;i++){
    const home=plot(i,height)
    if(!home)continue
    houses++
    const bottom=Math.min(home.toe,home.floor)
    if(bottom<home.floor)bases++
    for(let a=-20;a<=20;a++)for(let b=-20;b<=20;b++){
      const u=8*a/20,v=home.z+7.17*b/20
      assert.ok(height(x+u*c+v*s,z-u*s+v*c)>=bottom,'Fachada suspendida '+i)
    }
  }
  assert.ok(houses>=30&&bases>=11)
})

import {fromFrame,fishApron,marketHalls,workshops,inWorkingPort} from '../src/berbes.ts'
import {industrialRoof} from '../src/quay-detail.ts'

test('O Berbés y astilleros · parcelas separadas, sin casas aleatorias y borde en el agua',()=>{
  const plots=[...marketHalls,...workshops]
  assert.equal(plots.length,13)
  const extent=(p,a)=>.5*((p.w+1)*Math.abs(Math.cos(a-p.angle))+
    (p.d+(marketHalls.includes(p)?10:3))*Math.abs(Math.sin(a-p.angle)))
  for(const [i,p] of plots.entries()){
    assert.ok(inWorkingPort(p.x,p.z))
    for(const dx of [-1,1])for(const dz of [-1,1]){
      const q=fromFrame(p,dx*p.w*.5,dz*p.d*.5)
      assert.ok(height(q.x,q.z)>0&&inWorkingPort(q.x,q.z))
    }
    for(const q of plots.slice(0,i)){
      const axes=[p.angle,q.angle,p.angle+Math.PI/2,q.angle+Math.PI/2]
      assert.ok(axes.some(a=>Math.abs((p.x-q.x)*Math.cos(a)-(p.z-q.z)*Math.sin(a))>extent(p,a)+extent(q,a)))
    }
  }
  for(let u=-368;u<=368;u+=.5){
    const p=fromFrame(fishApron,u,-57.5)
    assert.equal(height(p.x,p.z),0)
  }
  assert.equal(height(-1510,922),0)
})

test('Cubierta industrial · cumbrera continua y faldones con normales salientes',()=>{
  const {geometry,material}=industrialRoof()
  const {position:p,normal:n,uv}=geometry.attributes
  assert.equal(p.count,24)
  for(let i=0;i<p.count;i++){
    assert.ok([0,1].includes(p.getY(i)))
    if(p.getY(i))assert.ok(Math.abs(p.getZ(i))<1e-6)
    assert.ok(Math.abs(uv.getX(i)-.5)<=.500001)
    assert.equal(uv.getY(i),p.getY(i))
    assert.ok(n.getX(i)*p.getX(i)+n.getY(i)*(p.getY(i)-.33)+n.getZ(i)*p.getZ(i)>0)
  }
  assert.ok(material.map.generateMipmaps)
  assert.equal(material.map,material.bumpMap)
  material.map.dispose()
  geometry.dispose()
  material.dispose()
})

test('Ría · la consulta por tesela conserva los límites, las uniones y el exterior',()=>{
  const verify=(x,z)=>{
    const source=patches.find(grid=>grid.contains(x,z))??base
    const h=base.contains(x,z)?Math.max(0,source.sample(x,z)):NaN
    assert.equal(height(x,z),h)
    assert.ok(!Number.isFinite(h)||h<=peak)
  }
  for(const p of [base,...patches]){
    for(const x of [p.x0,p.east])for(const z of [p.z0,p.south])
      for(const a of [-.01,0,.01])for(const b of [-.01,0,.01])verify(x+a,z+b)
    for(let u=.1;u<p.width-1;u+=11.3)for(let v=.3;v<p.rows-1;v+=13.2)
      verify(p.x0+u*p.step,p.z0+v*p.step)
  }
  for(let x=base.x0;x<=base.east;x+=4096)
    for(let z=base.z0;z<=base.south;z+=4096)verify(x,z)
})

test('La cota máxima reduce lecturas sin variar el perfil, las distancias ni el color urbano',()=>{
  const city=[{x:161,z:220,radius:17,top:18,color:0xccaa99}]
  let reference=0,optimised=0
  const full=coastLight((x,z)=>{reference++;return height(x,z)},city)
  const indexed=coastLight((x,z)=>{optimised++;return height(x,z)},city,peak)
  for(const [x,z] of [[274,124],[-4660,-1420],[4953,-5000]])for(const tide of [0,1.2]){
    full.update(x,z,tide)
    indexed.update(x,z,tide)
    for(const key of ['top','range','tints'])assert.deepEqual(indexed[key],full[key])
  }
  assert.ok(optimised>0&&optimised<reference)
})
