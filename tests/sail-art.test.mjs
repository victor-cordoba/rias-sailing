import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {cuts} from '../src/player-boat.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {coastField} from '../src/height-field.ts'
import {paintSailArt} from '../src/sail-art.ts'

// Capture vector commands in Node. Project each point through the actual
// triangles of the flat sail instead of reusing the print's UV equations.
function print(cut,jib){
  const [,,height,foot,rake=0,rise=0]=cut
  const grid=[]
  shapeCloth({setXYZ(i,x,y,z){grid[i]=[z,height-y]}},height,foot,rake,0,1,0,rise,sailColumns,sailRows,cut[6])
  const paths=[]
  let active,saved=0
  function point(x,y){
    const u=x/512,t=y/1024
    assert.ok(u>.035&&u<.965&&t>.06&&t<.9,'El motivo rebasa el paño')
    if(cut[6]!==undefined){
      const panels=jib?5:8
      assert.ok(Math.abs(t*panels-Math.round(t*panels))/panels>.006,'Tapa un sable')
    }else for(const stripe of [.27,.52,.77])assert.ok(Math.abs(t-stripe)>.03,'Tapa una banda de forma')
    const a=u*(sailColumns-1),b=t*(sailRows-1),i=Math.floor(a),j=Math.floor(b)
    const k=i+j*sailColumns,du=a-i,dv=b-j
    const [p,q,r,s]=[grid[k],grid[k+1],grid[k+sailColumns],grid[k+sailColumns+1]]
    active.push(p.map((v,n)=>du+dv<=1?v+(q[n]-v)*du+(r[n]-v)*dv:
      s[n]+(r[n]-s[n])*(1-du)+(q[n]-s[n])*(1-dv)))
  }
  paintSailArt({
    canvas:{width:512,height:1024},
    save(){saved++},restore(){saved--},
    beginPath(){active=[]},closePath(){},
    moveTo:point,lineTo:point,
    bezierCurveTo(a,b,c,d,x,y){point(a,b);point(c,d);point(x,y)},
    fill(rule){
      assert.equal(rule,'evenodd')
      assert.ok(active.length>=3)
      paths.push(active)
    }
  },jib,cut)
  assert.equal(saved,0)
  return paths
}

test('Mayor · ESP de estribor arriba, el de babor en su sentido y Gaspar bajo la banda',()=>{
  for(const {main} of Object.values(cuts)){
    const paths=print(main,false)
    const [starboard,,,port]=paths
    assert.ok(starboard[0][0]>starboard[1][0]&&port[0][0]<port[1][0])
    assert.ok(starboard[10][1]<port[0][1])
    for(const e of [starboard,port]){
      const cap=e[10][1]-e[0][1]
      assert.ok(cap>=.25&&cap<=.45)
      assert.ok(Math.abs(e[0][0]-e[11][0])<.003,'La E se inclina con la baluma')
    }
    const logo=paths.slice(6).flat()
    assert.ok(logo.every(([,y])=>y>main[2]*.54))
    const breadth=logo.map(([x])=>x)
    const ratio=(Math.max(...breadth)-Math.min(...breadth))/main[3]
    assert.ok(ratio>.45&&ratio<.47)
  }
})

test('Foque · el horizonte de las Cíes sigue horizontal en ambos cortes y coincide con el MDT',async()=>{
  const file=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(await file('vigo'),await file('cies'))
  // Orthographic view from the east. Eight 8 m samples per 64 m column.
  const peaks=[],near=[]
  for(let z=5952;z>=-832;z-=64){
    let high=0,low=0
    for(let dz=-24;dz<=32;dz+=8)for(let x=-16000;x<=-12960;x+=8){
      const y=height(x,z+dz)
      high=Math.max(high,y)
      if(x> -14500)low=Math.max(low,y)
    }
    if(high)peaks.push(Math.round(high))
    if(low)near.push(Math.round(low))
  }
  for(const {jib} of Object.values(cuts)){
    if(!jib)continue
    const [,south,north,foreSouth,foreNorth]=print(jib,true)
    const horizon=south[0][1]
    for(const [a,b,heights,k] of [[south,north,peaks,.23],[foreSouth,foreNorth,near,.18]]){
      const edge=[]
      for(const strip of [a,b]){
        for(const [,y] of [strip[0],strip.at(-1)])assert.ok(Math.abs(y-horizon)<.001)
        for(const [,y] of strip.slice(1,-1))edge.push((horizon-y)*320/(k*.45*jib[3]))
      }
      assert.equal(edge.length,heights.length)
      for(const [i,n] of heights.entries())assert.ok(Math.abs(edge[i]-n)<.5)
    }
  }
})
