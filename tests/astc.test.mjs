import test from 'node:test'
import assert from 'node:assert/strict'
import {halve,packBlocks,packLevels} from '../src/astc.ts'

// Reads the blocks back as the format says, without using the encoder.
export function unpack(data,width,height){
  const columns=Math.ceil(width/4),out=new Uint8Array(width*height*4)
  for(let k=0;k<data.length/16;k++){
    const bit=n=>data[16*k+(n>>3)]>>(n&7)&1,read=(at,size)=>{let v=0;for(let n=0;n<size;n++)v|=bit(at+n)<<n;return v}
    assert.equal(read(0,11),0x53)
    assert.equal(read(11,2),0)
    assert.equal(read(13,4),8)
    const e=[0,1,2,3,4,5].map(n=>read(17+8*n,8))
    assert.ok(e[1]+e[3]+e[5]>=e[0]+e[2]+e[4],'ends in order')
    for(let i=0;i<16;i++){
      const q=bit(127-3*i)|bit(126-3*i)<<1|bit(125-3*i)<<2
      let w=q<<3|q
      if(w>32)w++
      const x=k%columns*4+i%4,y=Math.floor(k/columns)*4+(i>>2)
      if(x<width&&y<height)for(let n=0;n<4;n++)out[4*(y*width+x)+n]=n===3?255:(e[2*n]*(64-w)+e[2*n+1]*w+32)>>6
    }
  }
  return out
}
const error=(a,b)=>{let s=0;for(let k=0;k<a.length;k++)if(k%4<3)s+=(a[k]-b[k])**2;return Math.sqrt(s/(a.length*.75))}

test('a flat block keeps its colour and a ramp stays close',()=>{
  const flat=Uint8Array.from({length:64},(_,k)=>[37,121,210,255][k%4])
  assert.deepEqual(unpack(packBlocks(flat,4,4),4,4),flat)
  const ramp=new Uint8Array(64*64*4)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)ramp.set([40+2*x,70+x+y,90+y,255],4*(64*y+x))
  assert.ok(error(ramp,unpack(packBlocks(ramp,64,64),64,64))<1.2)
})

test('opposed channels and sides that are not multiples of four survive',()=>{
  const two=new Uint8Array(7*5*4)
  for(let k=0;k<35;k++)two.set(k%3?[200,30,60,255]:[20,160,90,255],4*k)
  assert.ok(error(two,unpack(packBlocks(two,7,5),7,5))<1)
})

test('the levels reach one pixel and average light, not numbers',()=>{
  const levels=packLevels(new Uint8Array(12*8*4).fill(90),12,8,true)
  assert.deepEqual(levels.map(l=>[l.width,l.height,l.data.length]),[[12,8,96],[6,4,32],[3,2,16],[1,1,16]])
  const pair=Uint8Array.from([0,0,0,255,255,255,255,255,0,0,0,255,255,255,255,255])
  assert.equal(halve(pair,2,2,true)[0],188)
  assert.equal(halve(pair,2,2,false)[0],128)
})
