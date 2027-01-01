import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {BufferGeometry,Mesh,MeshStandardNodeMaterial,Scene} from 'three/webgpu'
import {vec3} from 'three/tsl'
import {coastField} from '../src/height-field.ts'
import {homesGeometry,readHomes} from '../src/homes.ts'
import {randeVillage} from '../src/rande-arbolado.ts'
import {randeContact,randeHouses,randePlinth} from '../src/rande-contacto.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height,patches}=await coastField(await read('vigo'),await read('harbours'))
const b=await readFile(new URL('../public/geodata/casas-6-2.bin',import.meta.url))
const homes=readHomes(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'6-2')

function floor(scene,grid){
  const mesh=new Mesh(new BufferGeometry(),new MeshStandardNodeMaterial())
  mesh.material.colorNode=vec3(1)
  randeContact(scene,grid,mesh)
  return mesh.geometry.getAttribute('wallDistance')
}

test('Rande · el contacto gira con la casa y se retira si queda libre la parcela',()=>{
  const scene=new Scene(),grid={x0:5984,z0:-4168,width:33,rows:33,step:1}
  const field=floor(scene,grid)
  const gap=(x,z)=>field.getX((16+z)*33+16+x)
  const cell={list:[{x:6000,z:-4152,w:12,d:4,a:Math.PI/2}]}
  assert.ok(field.array.every(v=>v===8))
  randeHouses(scene,cell)
  assert.equal(gap(0,0),-2)
  assert.equal(gap(3,0),1)
  assert.equal(gap(0,7),1)
  assert.equal(gap(5,10),5)
  assert.equal(gap(-16,16),8)
  const version=field.version
  randeHouses(scene,cell)
  assert.equal(field.version,version)
  cell.list=[]
  randeHouses(scene,cell)
  assert.ok(field.array.every(v=>v===8))
})

test('Redondela · misma sombra si llegan primero el suelo o las casas, sin cambiar alturas',()=>{
  const patch=patches.find(p=>p.x0===4320)
  const orig=patch.surface.slice()
  const local=homes.filter(p=>randeVillage(p.x,p.z))
  assert.equal(local.length,205)
  const a=new Scene(),banco=new Scene()
  randeHouses(a,{list:homes})
  const first=floor(a,patch),second=floor(banco,patch)
  assert.ok(second.array.every(v=>v===8))
  randeHouses(banco,{list:local.filter(p=>p.x>=5632)})
  randeHouses(banco,{list:local.filter(p=>p.x<5632)})
  assert.deepEqual(first.array,second.array)
  assert.deepEqual(patch.surface,orig)
  assert.equal(first.count,patch.width*patch.rows)
  assert.equal(first.array.byteLength,380324)
  for(let i=0;i<first.count;i++)if(first.getX(i)<8)assert.ok(patch.surface[i]>3)

  // Los dos triángulos de cada cuadrícula de harbourSurface comparten
  // la diagonal NE-SO. Interpolar sobre ella, igual que en la tarjeta.
  const gap=(x,z)=>{
    const u=(x-patch.x0)/patch.step,v=(z-patch.z0)/patch.step
    const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,w=patch.width,k=i+j*w,p=first.array
    return f+g<1?p[k]*(1-f-g)+p[k+1]*f+p[k+w]*g:
      p[k+1]*(1-g)+p[k+w]*(1-f)+p[k+w+1]*(f+g-1)
  }
  for(const {x,z,w,d,a} of local){
    const c=Math.cos(a),s=Math.sin(a)
    for(const side of [-.5,.5])for(let i=0;i<=12;i++){
      const t=i/12-.5,limit=i===6?3:5.8
      assert.ok(gap(x+side*c*w-t*s*d,z+side*s*w+t*c*d)<limit)
      assert.ok(gap(x-side*s*d+t*c*w,z+side*c*d+t*s*w)<limit)
    }
  }
})

test('Redondela · la cal compensa el desnivel y respeta la chapa y las otras parcelas',()=>{
  const p={x:6000,z:-4152}
  const calc=(alpha=255,site=p)=>randePlinth(site,[230,220,200,alpha],20,18,26,[19,20,21,22])
  const tones=calc()
  assert.deepEqual(tones[0],tones[1])
  assert.ok(tones[0][0]>tones[2][0]&&tones[2][0]>tones[3][0])
  // Al interpolar hasta el alero, la parte enterrada compensa la pendiente.
  const visible=(i,y)=>230-(230-tones[i][0])*(26-y)/8
  assert.ok(Math.abs(visible(1,20)-visible(2,21))<1)
  assert.equal(calc(40),undefined)
  assert.equal(calc(255,{x:5200,z:-4050}),undefined)
})

test('Tesela 6-2 · solo varía el RGB de las bases, con los mismos índices y atributos',()=>{
  const a=homesGeometry(homes,height),b=homesGeometry(homes,height,true)
  const orig=a.geometry,current=b.geometry
  assert.equal(a.far,b.far)
  assert.deepEqual(orig.index.array,current.index.array)
  assert.deepEqual(Object.keys(orig.attributes),Object.keys(current.attributes))
  for(const key in orig.attributes)if(key!=='tint')assert.deepEqual(orig.attributes[key].array,current.attributes[key].array)
  const {tint:before,uv}=orig.attributes,{tint:after}=current.attributes
  assert.equal(before.array.byteLength,after.array.byteLength)
  let changed=0
  for(let i=0;i<after.count;i++){
    assert.equal(before.getW(i),after.getW(i))
    if(before.getX(i)===after.getX(i))continue
    assert.equal(after.getW(i),1)
    assert.ok(uv.getY(i)<0)
    assert.ok(after.getX(i)<before.getX(i)&&after.getY(i)<before.getY(i)&&after.getZ(i)<before.getZ(i))
    changed++
  }
  assert.equal(changed,205*8)
})
