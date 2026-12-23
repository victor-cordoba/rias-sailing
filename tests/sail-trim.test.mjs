import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,PlaneGeometry,Vector3} from 'three/webgpu'
import {shapeMembrane,sailColumns as cols,sailRows as rows} from '../src/cloth-shape.ts'
import {cuts,headsailAngle} from '../src/player-boat.ts'
import {clothNormals,seamRelief} from '../src/sailcloth.ts'
import {tellFlow,telltales,tabs} from '../src/telltales.ts'
import {fleet} from '../src/fleet.ts'

const point=(p,i)=>new Vector3().fromBufferAttribute(p,i)
const plans=Object.keys(cuts).flatMap(id=>['main','jib'].filter(k=>cuts[id][k]).map(k=>[id,k,cuts[id][k]]))

test('Los siete paños mantienen los puños y el grátil, incluida la mayor inclinada del Cat 16',()=>{
  for(const [id,k,cut] of plans){
    const [,,h,chord,rake=0,rise=0]=cut
    const p=new PlaneGeometry(1,1,cols-1,rows-1).attributes.position
    function fill(speed,load=.6,side=1){
      shapeMembrane(p,cut,-side*(k==='main'?28:21),load,.47,{angle:side*82,speed},id)
      for(let r=0;r<rows;r++)assert.ok(point(p,r*cols).distanceTo(new Vector3(0,h,rake).multiplyScalar(1-r/(rows-1)))<1e-6)
      assert.ok(point(p,p.count-1).distanceTo(new Vector3(0,rise,chord))<1e-6)
      if(k==='main')for(let i=p.count-cols;i<p.count;i++)assert.equal(Math.abs(p.getX(i)),0)
      const mid=(rows-1)/2*cols
      const straight=point(p,mid).lerp(point(p,mid+cols-1),.5)
      return point(p,mid+(cols-1)/2).sub(straight).x
    }
    assert.equal(fill(0),0)
    const light=fill(3),fresh=fill(9),tight=fill(9,1)
    assert.ok(fresh<light&&fresh<tight&&tight<0,id+' '+k)
    assert.ok(Math.abs(fresh+fill(9,.6,-1))<1e-6)
  }
})

test('Al cazar demasiado se levanta sotavento, al largar demasiado se levanta barlovento',()=>{
  for(const tack of [-1,1])for(const jib of [false,true]){
    function flow(boom,side){
      const angle=jib?headsailAngle(-tack*boom,0):-tack*boom
      return tellFlow({angle:tack*50,speed:7},angle,jib,side,63).flutter
    }
    assert.equal(flow(24,tack),0)
    assert.equal(flow(24,-tack),0)
    assert.equal(flow(5,tack),0)
    assert.equal(flow(5,-tack),1)
    assert.equal(flow(43,tack),1)
    assert.equal(flow(43,-tack),0)
  }
})

test('Catavientos a escala en ambas caras, sin deriva en pausa, caídos en calma y ocultos al volcar',()=>{
  for(const [id,k,cut] of plans){
    const panel=new Mesh(new PlaneGeometry(1,1,cols-1,rows-1))
    const update=telltales(panel,k==='jib',cut[3],fleet[id].boomStop)
    const cloth=panel.geometry.attributes.position
    const strips=panel.children[0],p=strips.geometry.attributes.position
    const stride=p.count/(2*tabs.length)
    const centre=i=>point(p,i).lerp(point(p,i+1),.5)
    for(const [angle,from,speed] of [[-23,48,8],[23,-48,8],[-7,67,6],[17,39,9],[0,0,0]]){
      const air={angle:from,speed}
      shapeMembrane(cloth,cut,angle,.46,2,air,id)
      update(air,angle,2,false)
      assert.ok(p.array.every(Number.isFinite))
      for(let i=0;i<2*tabs.length;i++){
        const [r,c]=tabs[i%tabs.length],j=i*stride
        const root=centre(j),attach=point(cloth,r*cols+c)
        assert.ok(Math.abs(attach.distanceTo(root)-.002)<1e-5)
        assert.equal(Math.sign(root.x-attach.x),i<tabs.length?-1:1)
        const end=centre(j+stride-2)
        let length=0
        for(let a=j;a<j+stride-2;a+=2)length+=centre(a).distanceTo(centre(a+2))
        assert.ok(length>.16&&length<.38,id+' '+k+' '+length)
        if(!speed)assert.ok(end.y<root.y-.145)
      }
      const before=p.array.slice()
      update(air,angle,2.03,false)
      if(speed)assert.notDeepEqual(p.array,before)
      else assert.deepEqual(p.array,before)
      update(air,angle,2,false)
      assert.deepEqual(p.array,before)
      update(air,angle,2,true)
      assert.equal(strips.visible,false)
    }
  }
})

test('La normal de los paños respeta el sentido del relieve y la reducción de cuerda en el tope',()=>{
  const height=seamRelief(false,64,128)
  const {width:w,height:h,data}=height.image
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)data[j*w+i]=51+i*3-Math.floor(j/3)
  const normal=clothNormals(height,cuts.ilca.main,false)
  assert.equal(normal.flipY,false)
  assert.equal(normal.generateMipmaps,true)
  const bytes=normal.image.data
  for(let k=0;k<bytes.length;k+=4){
    const n=new Vector3().fromArray(bytes,k).divideScalar(127.5).subScalar(1)
    assert.ok(n.z>0&&Math.abs(n.length()-1)<.008)
    assert.equal(bytes[k+3],255)
  }
  assert.ok(bytes[4*(126*w+24)]<bytes[4*(w+24)])
  assert.ok(bytes[4*(3*w+24)+1]>=128)
  height.dispose()
  normal.dispose()
})
