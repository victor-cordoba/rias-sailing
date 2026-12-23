// ambientCG Metal009. Source channels are registered at 1K. Reduce
// resolution together, keep linear micro-height, roughness and wear.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const size=384,packed=Buffer.alloc(size*size*3)
for(const [i,key,sha,mean,gain] of [
  [0,'Displacement','73095592a8cf4bb983cb2bd2a3bf771492fa9d4697a547f4e3e430d4d871951f',147,1],
  [1,'Roughness','6d06dfe8c240d3b6f33030740110284245bd8aefb2e10e8eb0c563444d9c0c5b',120,4],
  [2,'Color','e066e240ad0eaab6a73fb0f40fa7caa94365160770331babc91de2e8ce6a986f',149,7]
]){
  const input=execFileSync('unzip',['-p',process.argv[2],'Metal009_1K-JPG_'+key+'.jpg'])
  assert.equal(createHash('sha256').update(input).digest('hex'),sha)
  const grey=execFileSync('convert',['jpg:-','-colorspace','Gray','-resize',size+'x'+size,'-depth','8','gray:-'],{input})
  for(let j=0;j<grey.length;j++)packed[3*j+i]=Math.max(0,Math.min(255,128+(grey[j]-mean)*gain))
}
execFileSync('convert',['-size',size+'x'+size,'-depth','8','rgb:-','-strip',
  '-quality','94','public/j80/satin.webp'],{input:packed})
