// Low amplitude scuffs on the clear resin. Keep the registered slope and
// roughness fields from ambientCG Plastic001, never its dark blue pigment.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const size=512
function source(name,hash){
  const file=execFileSync('unzip',['-p',process.argv[2],'Plastic001_1K-JPG_'+name+'.jpg'],{maxBuffer:3<<20})
  assert.equal(createHash('sha256').update(file).digest('hex'),hash)
  return execFileSync('convert',['jpg:-','-resize',size+'x'+size,'-depth','8','rgb:-'],{input:file})
}
const packed=source('NormalGL','444a36dbccaefc1786aa066fc3e1848e9328558a6789ba0c3b1f84a78dba2649')
const rough=source('Roughness','c7861daf83f7de44b58bd19d91d0e737f760709f84df0898ccd91209376063c1')
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
for(let i=0;i<packed.length;i+=3){
  // Store the two tangent slopes with headroom for compression.
  for(let j=0;j<2;j++)packed[i+j]=byte(128+(packed[i+j]-128)*4)
  packed[i+2]=byte(127+(rough[i]-76)*1.7)
}
execFileSync('convert',['-size',size+'x'+size,'-depth','8','rgb:-','-strip',
  '-quality','91','public/j80/polyester.webp'],{input:packed})
