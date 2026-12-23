// Rebake a 1.204 × 2.42 m cockpit sole, 14 planks. The CC0 photo is
// sampled at identical coordinates for albedo, OpenGL normals and roughness.
// Run from the repository root with the folder containing the 3 sources.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const W=672,H=1344,N=1024
function source(name,hash){
  const input=join(process.argv[2],'wood_table_001_'+name+'_1k.jpg')
  assert.equal(createHash('sha256').update(readFileSync(input)).digest('hex'),hash)
  return execFileSync('convert',[input,'-depth','8','rgb:-'],{maxBuffer:4*N*N})
}
const photo=source('diff','460dd08d240f4a1f02982415048c3c5c200f385db212da18dc7e2df68bf4d0be')
const normal=source('nor_gl','9bf7ddf5721e225c20290f1772ae37f9bdfd49658f6d458259eb794e2149d3cf')
const rough=source('rough','a2ca9ae89dfe7b8e2e5e92f0aa43467845417de8a50205b5852ef0d57c7624f9')
const color=Buffer.alloc(W*H*3),slope=Buffer.alloc(W*H*3),finish=Buffer.alloc(W*H)
const sat=x=>Math.min(1,Math.max(0,x))
const byte=x=>Math.round(sat(x/255)*255)
const width=W/14
for(let x=0;x<W;x++)for(let y=0;y<H;y++){
  const i=Math.floor(x/width),u=x%width+.5
  const joint=i%3===0?H:Math.round(H*[.23,.63,.84,.48,.72][i%5])
  const lower=y>=joint,start=lower?joint:0,end=lower?H:joint
  const v=y+.5-start,dy=Math.min(v,end-y-.5),dx=Math.min(u,width-u)
  const t=i*161+Number(lower)*37,sign=t%3===1?-1:1
  // Rotate only through 180 degrees. Both normal slopes follow the cut.
  const a=(Math.floor(sign*u*1.22)+t+N)%N,b=(Math.floor(sign*v*1.22)+t*7+2*N)%N
  const k=3*(a+N*b),p=x+W*y
  const bevel=Math.min(dx,dy),rubber=sat(2.09-bevel)
  const peg=Math.hypot(u-width/2,dy-15)
  const plug=sat(3.55-peg)
  // Keep fastener wear and caulk local, and expose fresh grain along the ends.
  const lift=1+.063*Math.sin(t+2)-plug*.19+.104*sat(3-bevel)
  // Feet land either side of the central brace. Expose the lighter
  // grain where shoes have worn the surface and dull the two wet margins.
  const passage=sat(1-Math.abs(Math.abs(x-W/2)-158)/118)**2*sat((y-360)/402)
  const worn=passage*sat(.42+rough[k]/285+(normal[k]-128)*.04)
  const damp=sat(1-Math.min(x,W-x-1,y,H-y-1)/35)**2
  const light=1-.27*damp-.12*sat(1-Math.abs(y-411)/46)**2
  for(let c=0;c<3;c++){
    const oak=(photo[k+c]*[1.31,1.49,1.41][c]+[51,53,50][c]+worn*[10,17,18][c])*lift
    color[3*p+c]=byte(light*(oak*(1-rubber)+[56,49,44][c]*rubber))
  }
  const edge=.34*sat(1-Math.abs(bevel-1.68)/1.1)
  const nx=sign*(normal[k]-127.5)/82+(dx<dy?Math.sign(u-width/2)*edge:0)
  const ny=sign*(normal[k+1]-127.5)/82+(dy<=dx?Math.sign((end-start)/2-v)*edge:0)
  const length=Math.hypot(nx,ny,1)
  for(const [j,f] of [nx,ny,1].entries())slope[3*p+j]=byte(127.5*(1+f/length))
  finish[p]=byte(104+rough[k]*.94-36*worn-21*damp+20*rubber+16*plug)
}
for(const [name,data,quality] of [['color',color,88],['normal',slope,91],['rough',finish,91]]){
  execFileSync('convert',['-size',W+'x'+H,'-depth','8',name==='rough'?'gray:-':'rgb:-',
    '-quality',String(quality),'-define','webp:method=5','public/j80/sole-'+name+'.webp'],{input:data})
}
