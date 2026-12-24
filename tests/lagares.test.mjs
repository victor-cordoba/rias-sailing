import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {lagaresBank,lagaresBridge,lagaresCourse,lagaresHeadroom,nearLagaresBridge} from '../src/lagares-site.ts'
import {contact} from '../src/navigation.ts'
import {start} from '../src/sim.ts'
import {fleet} from '../src/fleet.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {base,height}=await coastField(await read('vigo'),await read('alcabre'))

test('El Lagares es agua continua desde la ría hasta pasado el puente',()=>{
  const [x0,z0]=lagaresCourse[0]
  assert.ok(base.sample(x0,z0)<=0,'la boca empieza en mar abierto')
  for(let i=1;i<lagaresCourse.length;i++){
    const [ax,az]=lagaresCourse[i-1],[bx,bz]=lagaresCourse[i],n=Math.ceil(Math.hypot(bx-ax,bz-az)/2)
    for(let k=0;k<=n;k++){
      const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n
      // The last reach fades out towards the edge of the fine grid.
      if(x< -3800)assert.equal(height(x,z),0,'tierra en el eje '+[x,z])
    }
  }
})

test('Los cuatro barcos caben por el eje del río y las orillas siguen siendo tierra',()=>{
  for(const boat of Object.keys(fleet))for(let i=1;i<lagaresCourse.length-1;i++){
    const [ax,az]=lagaresCourse[i-1],[bx,bz]=lagaresCourse[i]
    const heading=Math.atan2(bx-ax,-(bz-az))*180/Math.PI
    for(const turn of [0,90]){
      const s={...start(boat),x:bx,z:bz,heading:heading+turn}
      assert.equal(contact(s,height,[]),'',boat+' toca en '+[bx,bz,turn])
    }
  }
  let dry=0
  for(let z=4440;z<4760;z+=8)for(let x=-4340;x< -3800;x+=8){
    const s=lagaresBank(x,z)
    if(s<-4)assert.equal(height(x,z),0)
    if(s>6&&s<40&&base.sample(x,z)>3){assert.ok(height(x,z)>0,'orilla hundida '+[x,z]);dry++}
  }
  assert.ok(dry>200,'orillas '+dry)
})

test('El tablero del puente queda más bajo que cualquier palo de la flota',()=>{
  assert.ok(nearLagaresBridge(lagaresBridge))
  assert.equal(nearLagaresBridge({x:lagaresBridge.x,z:lagaresBridge.z+40}),false)
  assert.ok(lagaresHeadroom>3&&lagaresHeadroom<4.5)
  assert.ok(lagaresBank(lagaresBridge.x,lagaresBridge.z)<-10,'hay agua bajo el vano')
  for(const u of [-1,1])assert.ok(lagaresBank(lagaresBridge.x+u*lagaresBridge.length/2,lagaresBridge.z)>0,'los estribos pisan la orilla')
})
