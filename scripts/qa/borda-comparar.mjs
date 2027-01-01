// Compare the two 896 × 504 ILCA views. In the old overcut the camera
// saw the flat blue-grey background through the gap. Count runs of that
// colour in the same patch of each picture, allowing for JPEG noise.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const [out,api='gl']=process.argv.slice(2)
assert.ok(out&&['gl','gpu'].includes(api),'Indica carpeta de capturas y gl o gpu')
for(const [id,x0] of [['laser',504],['laserBabor',174]]){
  const base=join(out,id+'-'+api)
  const {width,height,heel,green}=JSON.parse(readFileSync(base+'.json','utf8'))
  assert.deepEqual([width,height,Math.abs(heel),green],[896,504,36,true])
  const rgb=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',base+'.jpg',
    '-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:width*height*4})
  assert.equal(rgb.length,width*height*3)
  let longest=0,rows=0,dark=255,light=0
  for(let y=320;y<467;y++){
    let run=0,max=0
    for(let x=x0;x<x0+211;x++){
      const k=(y*width+x)*3
      light=Math.max(light,rgb[k+1])
      dark=Math.min(dark,rgb[k+1])
      const background=Math.abs(rgb[k]-178)<=3&&Math.abs(rgb[k+1]-191)<=3&&Math.abs(rgb[k+2]-200)<=3
      run=background?run+1:0
      max=Math.max(max,run)
    }
    if(max>=8)rows++
    longest=Math.max(longest,max)
  }
  assert.ok(light-dark>40,'La zona medida no contiene una escena visible')
  console.log({id,api,rows,longest})
  if(rows)process.exitCode=1
}
