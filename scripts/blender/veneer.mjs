// Align the three channels from Poly Haven White Oak Veneer. One linear
// texel holds the value of the wood, cross-grain slope and surface wear.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const w=512,h=768,packed=Buffer.alloc(w*h*3)
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
for(const [i,channel,sha,avg,gain] of [
  [0,'diff','8fdec14fd3c06de907693c9c3241037dc93327ad907296371a2f74a0becd8187',123,4.2],
  [1,'nor_gl','9e8dd65e443d92107caa4cd30403d78946a8b8c5a6029e6446c7368865b1d1c0',128,6],
  [2,'rough','a8670e80f203bd031ac3c80f0f606383be51a0ee108e016fa19cad6b9bd373e7',187,5]
]){
  const path=join(process.argv[2],'white_oak_veneer_'+channel+'_1k.jpg')
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),sha)
  const cmd=i===1?['-channel','R','-separate']:['-colorspace','Gray']
  const source=execFileSync('convert',[path,...cmd,'-resize',w+'x'+h+'!','-depth','8','gray:-'])
  assert.equal(source.length,w*h)
  for(let j=0;j<source.length;j++)packed[j*3+i]=byte(128+(source[j]-avg)*gain)
}
execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgb:-','-strip','-quality','93',
  'public/j80/veneer.webp'],{input:packed,maxBuffer:2<<20})
