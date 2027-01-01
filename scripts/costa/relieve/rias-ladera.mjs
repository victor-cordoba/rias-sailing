// node scripts/costa/relieve/rias-ladera.mjs [destino.webp]
// Vegetation groups and roof footprints already derived from the Xunta
// flight. No new downloads. A 32 m cell corresponds to one vertex interval
// on the main Vigo sheet. Data texture, north at the top, linear channels.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {span,vigo} from '../../../src/sheets.ts'
import {extent} from '../../../src/rias-horizonte-monte.ts'

const base=new URL('../../../public/geodata/',import.meta.url)
const {size,step,west,north}=extent
const cells=span/step
const byte=f=>Math.max(0,Math.min(255,Math.round(f*31)*8+Math.round(f*7)))

export function coverage(keys=vigo.trees){
  const roof=new Float32Array(size*size),grove=new Float32Array(roof.length),tiles=new Uint8Array(roof.length)
  let crowns=0,buildings=0
  // A bilinear splat, centred on the middle of the ground cell. Deposit
  // across tile boundaries before smoothing so there are no straight seams.
  function add(plane,x,y,share){
    const i=Math.floor(x),j=Math.floor(y)
    const u=x-i,v=y-j
    for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++){
      if(i+dx<0||i+dx>=size||j+dz<0||j+dz>=size)continue
      plane[(j+dz)*size+i+dx]+=share*(dx?u:1-u)*(dz?v:1-v)
    }
  }
  for(const key of keys){
    const [i,j]=key.split('-').map(Number)
    const left=(vigo.x+i*span-west)/step,top=(vigo.z+j*span-north)/step
    assert.ok(left>=0&&top>=0&&left+cells<=size&&top+cells<=size,key)
    for(let k=top;k<top+cells;k++)tiles.fill(1,k*size+left,k*size+left+cells)
    for(const trees of [true,false]){
      const data=readFileSync(new URL((trees?'arboles-':'casas-')+key+'.bin',base))
      const stride=trees?6:10,count=data.readUInt32LE(4)
      assert.equal(data.toString('ascii',0,4),trees?'ARB1':'CAS1')
      assert.equal(data.length,8+stride*count)
      for(let n=0;n<count;n++){
        const offset=8+n*stride,x=left+data.readUInt16LE(offset)/(10*step)-.5
        const y=top+data.readUInt16LE(offset+2)/(10*step)-.5
        if(trees){
          // The flight groups trees in cells of 12 m along the shore and
          // 27 m inland. A group whose crowns cover >75% carries bit 5.
          const kind=data[offset+5],pitch=kind&16?27:12
          const strength=(kind&32?.90:.55)*(.75+.25*Math.min(1,data[offset+4]/48))
          add(grove,x,y,(pitch/step)**2*strength)
          crowns++
        }else{
          const width=data[offset+4]/2,depth=data[offset+5]/2
          add(roof,x,y,Math.min(2.5,width*depth/(step*step)))
          buildings++
        }
      }
    }
  }
  const pixels=Buffer.alloc(3*size*size)
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
    const i=y*size+x
    const blur=p=>(4*p[i]+2*(p[i-1]+p[i+1]+p[i-size]+p[i+size])+
      p[i-size-1]+p[i-size+1]+p[i+size-1]+p[i+size+1])/16
    // 45% roof cover reads as a continuous neighbourhood. Forest cover
    // stays continuous at the transition from the coastal to inland flight.
    pixels[i*3]=byte(blur(roof)/.45)
    pixels[i*3+1]=byte(blur(grove)/.78)
    pixels[i*3+2]=byte(blur(tiles))
  }
  return {pixels,crowns,buildings}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {pixels,crowns,buildings}=coverage()
  const out=process.argv[2]??fileURLToPath(new URL('rias-ladera.webp',base))
  const encoded=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-s',size+'x'+size,'-pix_fmt','rgb24','-i','-',
    '-frames:v','1','-pix_fmt','bgra','-c:v','libwebp','-lossless','1','-compression_level','6','-f','webp','-'],{input:pixels})
  const check=execFileSync('ffmpeg',['-v','error','-i','-','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],
    {input:encoded,maxBuffer:pixels.length*2})
  assert.ok(pixels.equals(check),'Se ha alterado alguna cobertura al codificar la textura')
  writeFileSync(out,encoded)
  console.log({out,tiles:vigo.trees.length,crowns,buildings,size,bytes:encoded.length})
}
