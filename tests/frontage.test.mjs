import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Matrix4,RepeatWrapping,SRGBColorSpace} from 'three/webgpu'
import {districtFooting} from '../src/district-footing.ts'
import {frontageAtlas,frontageGeometry,frontageGrid} from '../src/frontage.ts'
import {buildOldWaterfront,terraces} from '../src/vigo-front.ts'
import {plot} from '../src/cangas-marina.ts'
import {promenadePoint} from '../src/cangas.ts'
import {openingView,visualFix} from '../src/chart-sight.ts'
import {landmarks,behindLand} from '../src/landmarks.ts'
import {starts} from '../src/navigation.ts'
import {coastField} from '../src/height-field.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))
const unit=(width,h,depth,turn=0,x=0,z=0)=>({
  matrix:new Matrix4().makeRotationY(turn).scale({x:width,y:h,z:depth}).setPosition(x,0,z)
})

test('El zócalo cubre el desnivel de una planta girada y rechaza una cala entre esquinas',()=>{
  const slope=(x,z)=>10+x*.2+z*.1
  const bed=districtFooting(slope,0,0,.77,18,13,9,9.15)
  assert.ok(bed>5&&bed<8)
  assert.equal(districtFooting((x,z)=>Math.abs(x)<2&&z>5?0:10,0,0,0,18,13,9,9.15),undefined)
  assert.equal(districtFooting(()=>NaN,0,0,0,18,13,9,9.15),undefined)
  assert.equal(districtFooting((x,z)=>x>5?15:11,0,0,0,18,13,10,6.1),undefined)
})

test('Los huecos dependen de los metros de cada frente, no del giro ni del orden de dibujo',()=>{
  const parts=[0,.57,Math.PI/2,Math.PI].map(a=>unit(27,15.95,10,a,52,614))
  const reference=frontageGrid(parts[0],'facade')
  assert.equal(reference.floors,5)
  assert.ok(reference.across>=7&&reference.along<=4)
  for(const p of parts)assert.deepEqual(frontageGrid(p,'facade'),reference)
  assert.equal(frontageGrid(unit(14,3.32,8),'house').floors,1)
  const side=frontageGrid(unit(.93,6.34,10.75,-.129),'gallery')
  assert.equal(side.across,0)
  assert.ok(side.along>=4&&side.floors===2)
  const group=Array.from({length:24},(_,i)=>unit(16,9.51,14.34,0,100+i*14.6,-1836))
  const geometry=frontageGeometry(group,'house')
  const attr=geometry.getAttribute('frontage')
  assert.ok(new Set(group.map((_,i)=>attr.getW(i))).size>12)
  for(const [i,p] of group.entries()){
    const value=frontageGrid(p,'house')
    assert.deepEqual(Array.from(attr.array.slice(i*4,i*4+4)),[value.across,3,value.along,value.offset])
  }
  geometry.dispose()
})

test('La máscara del vidrio deja jambas y persianas opacas y se filtra a distancia',()=>{
  let bytes=0,previous=0
  for(const style of ['house','facade','gallery']){
    const map=frontageAtlas(style),copy=frontageAtlas(style)
    const {data,width,height}=map.image
    assert.deepEqual(data,copy.image.data)
    assert.equal(map.colorSpace,SRGBColorSpace)
    assert.ok(map.generateMipmaps&&map.wrapS===RepeatWrapping&&map.wrapT===RepeatWrapping)
    let visible=0
    for(let i=3;i<data.length;i+=4)visible+=data[i]/255
    const coverage=visible/(width*height)
    assert.ok(coverage>previous+.04&&coverage<.56)
    previous=coverage
    bytes+=data.byteLength
    map.dispose()
    copy.dispose()
  }
  assert.ok(bytes*4/3<3*1024*1024)
})

test('Vigo · una sola elevación por parcela sobre el bajo, incluso en el hotel de diecisiete plantas altas',()=>{
  const floors=[]
  buildOldWaterfront((x,z,a)=>({
    at:(u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)}),
    put:(_tint,_u,_y,_v,_w,h,_d,kind,count)=>{
      if(count==null)return
      assert.ok(['gallery','facade','house'].includes(kind))
      assert.ok(Number.isInteger(count)&&Math.abs(h-count*3.19)<1e-6)
      floors.push(count)
    }
  }),height)
  assert.deepEqual(floors,terraces.flatMap(row=>row.floors.map(n=>n-1)))
  assert.ok(floors.includes(17))
})

test('Prismáticos · el MDT deja ver la fachada elegida desde cada salida de agua',()=>{
  for(const [key,place,mark,bearing] of [['avenidas',11,36,191],['paseo-cangas',1,37,317]]){
    assert.deepEqual(openingView(key),{place,mark})
    const boat=starts[place],target=landmarks[mark]
    assert.equal(height(boat.x,boat.z),0)
    assert.ok(height(target.x,target.z)>0)
    assert.equal(behindLand({...boat,y:2.1},target,height),false)
    assert.equal(Math.round(visualFix(boat,target).bearing),bearing)
  }
  const p=promenadePoint(22,8),home=plot(22,height)
  assert.ok(landmarks[37].y>home.floor&&landmarks[37].y<home.top)
  assert.equal(landmarks[37].x,p.x)
  assert.equal(landmarks[37].z,p.z)
})
