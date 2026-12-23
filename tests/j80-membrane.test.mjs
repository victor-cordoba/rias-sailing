import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,Group,Vector3} from 'three/webgpu'
import {shapeJ80,sailColumns as cols,sailRows as rows} from '../src/cloth-shape.ts'
import {boatLocker,cuts,headsailAngle} from '../src/player-boat.ts'
import {start,defaults,apparent,loadRatio,step,backSail} from '../src/sim.ts'
import {ring} from '../src/sheet-tube.ts'
import {samplesPerSheet} from '../src/sheet-route.ts'

const {main,jib}=cuts.j80
const point=(p,i)=>new Vector3().fromBufferAttribute(p,i)
const mid=Math.floor(rows/2)*cols
function form(cut,speed,load,time=1.2,from=82,angle=cut===main?-33:headsailAngle(-33,0)){
  const p=new BufferAttribute(new Float64Array(3*cols*rows),3)
  shapeJ80(p,cut,angle,load,time,{angle:from,speed})
  assert.ok(p.array.every(Number.isFinite))
  return p
}

test('J/80 · más presión profundiza el paño, más tensión aplana el perfil y cierra la baluma',()=>{
  for(const cut of [main,jib]){
    function section(speed,load){
      const p=form(cut,speed,load)
      const start=point(p,mid),end=point(p,mid+cols-1)
      let depth=0,where=0,short=Infinity,long=0
      for(let i=1;i<cols;i++){
        const u=i/(cols-1),v=point(p,mid+i)
        const dist=v.distanceTo(start.clone().lerp(end,u))
        if(dist>depth){depth=dist;where=u}
        const length=v.distanceTo(point(p,mid+i-1))
        short=Math.min(short,length)
        long=Math.max(long,length)
      }
      assert.ok(long<short*1.002,'estiramiento local del tejido')
      assert.ok(where>.32&&where<.5,'bolsa a proa del centro')
      return {depth,twist:Math.abs(end.x)}
    }
    const filled=section(8.4,.35),light=section(4,.35),tight=section(8.4,1)
    assert.ok(filled.depth>light.depth&&filled.depth>tight.depth)
    assert.ok(filled.twist>tight.twist)
    const a=form(cut,8.4,1),b=form(cut,8.4,1,1.2,-82,cut===main?33:headsailAngle(33,0))
    for(let i=0;i<a.count;i++){
      assert.ok(Math.abs(a.getX(i)+b.getX(i))<1e-9)
      assert.equal(a.getY(i),b.getY(i))
      assert.equal(a.getZ(i),b.getZ(i))
    }
  }
})

test('J/80 · flameo en desvente, calma inmóvil y vuelta al mismo instante',()=>{
  for(const cut of [main,jib]){
    const calm=form(cut,0,0)
    assert.deepEqual(calm.array,form(cut,0,0,3.5).array)
    const slack=form(cut,5.2,0,1,24),next=form(cut,5.2,0,1+1/60,24)
    const movement=slack.array.map((x,i)=>Math.abs(x-next.array[i]))
    const shift=Math.max(...movement)
    assert.ok(shift>.001&&shift<.03)
    assert.deepEqual(form(cut,8.4,.76).array,form(cut,8.4,.76,7.1).array)
    assert.deepEqual(slack.array,form(cut,5.2,0,1,24).array)
  }
})

test('J/80 · grátil, puños y pujamen de la mayor siguen sujetos en los dos bordos',()=>{
  for(const cut of [main,jib])for(const side of [-1,1])for(const load of [0,.12,.6,1]){
    for(const from of [0,23,48,94,160,180]){
      const p=form(cut,17,load,.91,side*from,-side*(cut===main?63:46))
      const [,,h,c,rake=0,rise=0]=cut
      for(let j=0;j<rows;j++){
        const v=1-j/(rows-1)
        assert.deepEqual(point(p,j*cols).toArray(),[0,h*v,rake*v])
      }
      assert.deepEqual(point(p,p.count-1).toArray(),[0,rise,c])
      if(cut===main)for(let i=p.count-cols;i<p.count;i++)assert.equal(p.getX(i),0)
      for(let i=cols;i<p.count;i++)if(i%cols)assert.ok(p.getZ(i)>p.getZ(i-1))
    }
  }
})

// Exercise the same Three meshes and rig as scene.draw. Only the image
// requests and 2D paint operations require browser substitutes in Node.
function canvas(){
  const noop=()=>{}
  const sheet={getContext:()=>({
    canvas:sheet,scale:noop,fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,
    strokeRect:noop,drawImage:noop,createRadialGradient:()=>({addColorStop:noop}),
    ellipse:noop,fill:noop,save:noop,restore:noop,setLineDash:noop,closePath:noop,
    bezierCurveTo:noop,getTransform:()=>({a:2}),createLinearGradient:()=>({addColorStop:noop}),
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:noop
  })}
  return sheet
}

test('J/80 · la virada del simulador y el foque acuartelado arrastran las dos escotas reales',()=>{
  const setBoat=boatLocker(new Group()),c=defaults(),s=start()
  function draw(){
    const {mainsail,foresail,group}=setBoat(s,c.tiller,loadRatio(s,c),0,'nemo',false,false,c)
    for(const cloth of [mainsail,foresail]){
      assert.notEqual(cloth.material.map,cloth.material.emissiveMap)
      assert.equal(cloth.material.emissiveMap.image.width,256)
      assert.equal(cloth.material.emissiveMap.image.height,512)
    }
    const a=mainsail.geometry.attributes.position,b=foresail.geometry.attributes.position
    const tip=point(b,b.count-1).applyQuaternion(foresail.parent.quaternion).add(foresail.parent.position)
    const rope=group.getObjectByName('Escotas de foque').geometry.attributes.position
    for(const i of [0,ring*samplesPerSheet]){
      const centre=point(rope,i).add(point(rope,i+(ring-1)/2)).multiplyScalar(.5)
      assert.ok(centre.distanceTo(tip)<1e-6)
    }
    return {a,b,tip}
  }
  const doc=globalThis.document
  globalThis.document={createElement:canvas,createElementNS:()=>({addEventListener(){}})}
  try{
    const initial=draw(),p=initial.a.array.slice()
    const expected=form(main,apparent(s,c).speed,loadRatio(s,c),s.time,apparent(s,c).angle,s.boom)
    assert.deepEqual(p,Float32Array.from(expected.array))
    assert.ok(initial.tip.x<0&&p[3*(mid+10)]<0)
    c.tiller=-1
    for(let i=0;i<1800&&(s.heading>255||s.heading<90);i++){
      step(s,c,1/60)
      if(i%20===0)draw()
    }
    c.tiller=0
    for(let i=0;i<300;i++)step(s,c,1/60)
    const other=draw()
    assert.ok(other.tip.x>0&&other.a.getX(mid+10)>0)
    Object.assign(s,start(),{heading:c.from,boom:0,speed:0})
    assert.ok(backSail(s,c,1))
    for(let i=0;i<40;i++)step(s,c,1/60)
    const held=draw()
    // La proa cae a estribor: el foque se retiene a babor, por donde entra el viento.
    assert.ok(s.yaw>0&&held.tip.x<0&&held.b.getX(mid+10)>0,'presión contra la escota retenida')
    Object.assign(s,start())
    assert.deepEqual(draw().a.array,p)
  }finally{
    if(doc===undefined)delete globalThis.document
    else globalThis.document=doc
  }
})
