import {test} from 'node:test'
import assert from 'node:assert/strict'
import {slopeEnergy} from '../src/sea-glint.ts'
import {rippleTile,spread} from '../src/ripple-tile.ts'
import {seaSurface} from '../src/sea-surface.ts'

test('La calidad de ahorro conserva el coste del agua y no busca destellos',()=>{
  const surface=seaSurface(()=>1)
  for(const profile of ['lean','balanced','cinematic']){
    const material=surface.material(profile)
    const seen=new Set(),samples=[]
    function visit(node){
      if(!node?.isNode||seen.has(node))return
      seen.add(node)
      if(node.isTextureNode&&node.value===rippleTile()&&(node.levelNode||node.biasNode||node.gradNode))samples.push(node)
      for(const child of node.getChildren())visit(child)
    }
    visit(material.normalNode)
    visit(material.roughnessNode)
    // La cuarta lectura usa derivadas explícitas al cambiar de escala a 64 m.
    // En Ahorro no hay cambio de mapa ni coste de derivar dos coordenadas.
    const saving=profile==='lean',gradients=samples.filter(n=>n.gradNode)
    assert.equal(samples.filter(n=>n.biasNode).length,saving?4:3,profile)
    assert.equal(gradients.length,saving?0:1,profile)
    if(!saving){
      const [x,y]=gradients[0].gradNode
      for(const [axis,name] of [[x,'dFdx'],[y,'dFdy']]){
        assert.equal(axis.op,'*')
        assert.equal(axis.bNode.value,2**(-.8))
        const blend=axis.aNode
        assert.equal(blend.method,'mix')
        assert.equal(blend.aNode.method,name)
        assert.equal(blend.bNode.method,name)
        assert.notEqual(blend.aNode.aNode,blend.bNode.aNode)
      }
      assert.equal(x.aNode.aNode.aNode,y.aNode.aNode.aNode)
      assert.equal(x.aNode.bNode.aNode,y.aNode.bNode.aNode)
    }
    assert.equal(samples.filter(n=>n.levelNode).length,profile==='lean'?0:2,profile)
    material.dispose()
  }
})

test('La compensación de pendiente sigue el espectro horneado y permanece acotada',()=>{
  const {width,data}=rippleTile().image
  const {first,fall,floor}=slopeEnergy
  assert.ok(floor>=.25)
  const channels=[0,1].map(k=>Float64Array.from({length:width*width},(_,i)=>(data[4*i+k]/127.5-1)*spread))
  for(let size=width,mip=0;mip<=4;size/=2,mip++){
    let energy=0
    for(const values of channels){
      // Integral of the squared bilinear interpolant over every periodic
      // cell, with the two-point Gauss rule on each dimension.
      const points=[.5-Math.sqrt(1/12),.5+Math.sqrt(1/12)]
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const row=j*size,next=(j+1)%size*size,x=(i+1)%size
        for(const u of points)for(const v of points){
          const a=values[row+i]*(1-u)+values[row+x]*u,b=values[next+i]*(1-u)+values[next+x]*u
          energy+=((1-v)*a+v*b)**2
        }
      }
      for(let j=0;j<size/2;j++)for(let i=0;i<size/2;i++){
        const k=j*2*size+i*2
        values[j*size/2+i]=(values[k]+values[k+1]+values[k+size]+values[k+size+1])/4
      }
    }
    const actual=energy/(4*size*size),approx=first-fall*mip
    assert.ok(Math.abs(actual-approx)<.04,'nivel '+mip+' medido '+actual+' estimado '+approx)
    // Level four deliberately under-corrects rather than amplifying noise.
    const gain=1/Math.sqrt(Math.max(floor,approx))
    assert.ok(gain<=2)
    if(mip===4)assert.ok(actual*gain*gain<1)
  }
})
