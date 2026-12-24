import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {cuts} from '../src/player-boat.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {logoPath,skyline} from '../scripts/geo/samil-horizon.mjs'
import horizon from '../src/samil-horizon.json' with {type:'json'}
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

test('Cíes · perfil desde la playa de Samil para la insignia, el icono y los foques',async()=>{
  // The drawing keeps the MDT05 it was chosen with. The finer relief now in
  // the game moves the ridges by about a unit out of 320.
  const now=await skyline()
  assert.deepEqual(now.map(bank=>bank.length),horizon.map(bank=>bank.length))
  now.forEach((bank,i)=>bank.forEach(([x,y],k)=>assert.ok(Math.abs(x-horizon[i][k][0])<1&&Math.abs(y-horizon[i][k][1])<1,x+' '+y)))
  const [south,north]=horizon
  assert.equal(horizon.length,2)
  // A low horizon with open water at the Freu, a sand spit at Rodas
  // and three distinct ridges, each under five percent of the span.
  assert.ok(south.at(-1)[0]<=105&&north[0][0]>=126)
  for(const [a,b] of [[0,104],[127,194],[199,320]]){
    const top=Math.max(...horizon.flat().filter(([x])=>x>=a&&x<=b).map(([,y])=>y))
    assert.ok(top>12&&top<16)
  }
  assert.ok(north.some(([x,y])=>x>193&&x<199&&y<1))
  for(const file of ['public/insignia-cies.svg','docs/portada/ocaso/ocaso-cies.svg','docs/opciones-logos/02-velero-cies.svg','docs/opciones-logos/02-icono-cuadrado.svg']){
    const svg=await readFile(new URL('../'+file,import.meta.url),'utf8')
    assert.ok(svg.includes('d="'+logoPath(horizon)+'"'),file)
  }
})

test('Foque · la inclinación del grátil no deforma el contorno de las islas',()=>{
  for(const {jib} of Object.values(cuts)){
    if(!jib)continue
    const [,south,north]=print(jib,true)
    const [left,level]=south[0],scale=.45*jib[3]/320
    for(const [bank,expected] of [[south,horizon[0]],[north,horizon[1]]]){
      assert.equal(bank.length,expected.length)
      for(const [i,[x,y]] of bank.entries()){
        const [u,h]=expected[i]
        assert.ok(Math.abs(x-left-u*scale)<.001)
        assert.ok(Math.abs(level-y-h*scale)<.001)
      }
    }
  }
})
