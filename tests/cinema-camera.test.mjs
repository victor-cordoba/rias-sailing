import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atHelm,chase,onCourse,relative,turn,truck,fieldOf,focalOf,fit,formats,positionAt,ratioOf,readTake,stillSize} from '../src/cinema-camera.ts'

const almost=(a,b,epsilon=1e-7)=>assert.ok(Math.abs(a-b)<epsilon,a+' ≠ '+b)
test('Cine · la focal de 36 mm de sensor mantiene la escala en horizontal y vertical',()=>{
  for(const fmt of formats){
    const a=ratioOf(fmt)
    for(const f of [10,14,28,35,55,90,135,180]){
      const vertical=fieldOf(f,a)
      almost(focalOf(vertical,a),f)
      almost(Math.tan(vertical*Math.PI/360)*Math.max(1,a),18/f)
    }
  }
})
test('Cine · cada formato encaja en pantalla y exporta píxeles enteros sin exceder el límite',()=>{
  for(const fmt of formats){
    for(const [w,h] of [[852,393],[1194,834],[390,844],[1920,1080]]){
      const {width,height}=fit(w,h,fmt)
      assert.ok(width===w||height===h)
      assert.ok(width<=w&&height<=h)
      almost(width,height*ratioOf(fmt),1.2)
    }
    for(const mobile of [true,false]){
      const {width,height}=stillSize(fmt,mobile)
      almost(width/height,ratioOf(fmt))
      assert.ok(width*height<=(mobile?4194304:8294400))
      assert.ok(Number.isInteger(width)&&Number.isInteger(height))
    }
  }
  assert.deepEqual(stillSize('9:16',false),{width:2160,height:3840})
  assert.deepEqual(stillSize('16:9',false),{width:3840,height:2160})
})
test('Cine · soltar el seguimiento conserva el encuadre en cada rumbo y mapa',()=>{
  const p=chase()
  for(let heading=-360;heading<=360;heading+=3){
    const boat={x:-16245.25,z:824.15,heading}
    const view=onCourse(p,boat),back=relative(view,boat)
    for(const k in p)almost(back[k],p[k])
    almost(turn(Math.atan2(boat.x-view.x,view.z-boat.z)*180/Math.PI-view.yaw),0)
  }
})
test('Cine · traslación en ejes de la mirada y límites de la altura',()=>{
  const p=truck({...atHelm(),yaw:90},4,3,-10)
  almost(p.x,4)
  almost(p.z,3)
  almost(p.y,-10)
  almost(truck(p,0,0,-1000).y,-12)
  almost(truck(p,0,0,1000).y,225)
})
test('Cine · cruza el norte por el arco corto y acerca la focal en progresión geométrica',()=>{
  const a={...chase(),yaw:175,mm:12},b={...chase(),yaw:-175,mm:48}
  const p=positionAt([a,b],.5)
  almost(p.mm,24)
  almost(Math.abs(p.yaw),180)
  assert.deepEqual(positionAt([a,b],0),a)
  assert.deepEqual(positionAt([a,b],1),b)
})
test('Cine · la grúa frena sin rebasar ningún extremo, sin saltar en las marcas interiores',()=>{
  const marks=[22,9,2,2,.45,24].map((y,i)=>({...chase(),y,x:i*3,yaw:turn(i*92)}))
  for(let j=0;j<marks.length-1;j++){
    for(let i=0;i<=100;i++){
      const p=positionAt(marks,(j+i/100)/(marks.length-1))
      const [a,b]=[marks[j].y,marks[j+1].y]
      assert.ok(p.y>=Math.min(a,b)-1e-7&&p.y<=Math.max(a,b)+1e-7)
    }
    if(j>0){
      const t=j/(marks.length-1),a=positionAt(marks,t-1e-6),b=positionAt(marks,t),c=positionAt(marks,t+1e-6)
      almost(turn(c.yaw-b.yaw),turn(b.yaw-a.yaw))
      almost(c.x-b.x,b.x-a.x)
    }
  }
})
test('Cine · las posiciones guardadas no aceptan una partida ni valores ajenos a la cámara',()=>{
  const take={rig:'seguir',marks:[atHelm(),chase()],format:'4:5',seconds:14}
  assert.deepEqual(readTake(JSON.stringify({...take,s:{boat:'ilca'}})),{...take,marks:take.marks.map(p=>({...p,yaw:turn(p.yaw)}))})
  for(const invalid of [{format:'invalid'},{rig:'free'},{seconds:0},{marks:[null]},{marks:Array(25).fill(chase())},
      {marks:[{...chase(),ev:10}]},{marks:[{...chase(),mm:'14'}]},{marks:[]},{marks:[{...chase(),x:1e30}]}])
    assert.equal(readTake(JSON.stringify({...take,...invalid})),undefined)
  assert.equal(readTake('{'),undefined)
})
