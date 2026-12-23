// Pack the three registered CC0 linen channels for the common sail loft.
// R = grey albedo, G = roughness for a coated fibre, B = height.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const n=256,packed=Buffer.alloc(n*n*3)
for(const [channel,key,hash] of [
  [0,'diff','04897d7611d7390ddf5b2c6f7273f448dfc48341fdbd1f4f207fa30b331d7f57'],
  [1,'rough','734ad6718841a6e296aacaa6e9ee2e1686eed5f62bb8d71c915c5605e162bcb4'],
  [2,'disp','38b1cd43b45e5ef0c09df779787ef18a6bcf3c7665f78c7d698d755f5305ac65']
]){
  const file=join(process.argv[2],'rough_linen_'+key+'_1k.jpg')
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),hash)
  const plane=execFileSync('convert',[file,'-colorspace','Gray','-resize',n+'x'+n,'-depth','8','gray:-'])
  for(let i=0;i<n*n;i++){
    const v=plane[i]
    const value=channel===0?128+(v-168)*4:channel===1?209+(v-183)*1.6:128+(v-111)*1.6
    packed[i*3+channel]=Math.round(Math.max(0,Math.min(255,value)))
  }
}
execFileSync('convert',['-size',n+'x'+n,'-depth','8','rgb:-','-strip',
  '-define','webp:lossless=true','public/j80/weave.webp'],{input:packed})
