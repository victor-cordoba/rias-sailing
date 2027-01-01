// node scripts/qa/rande-ladera.mjs control variante destino [nombres...]
// Use the same order on both runs to compare cache state as well as pictures.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const [a,b,out,...ids]=process.argv.slice(2)
assert.ok(out,'Indica dos series de capturas y un directorio de salida')
const views={
  'nautico-cangas':[176,130,[489,240,70,13]],
  'cangas-vigo':[176,130,[75,250,91,12]],
  aproximacion:[75,300,[650,285,52,15]],
  monteferro:[172,174,[250,238,210,45]],
  baiona:[190,166,[373,254,155,15]]
}
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-threads','2',...args],{maxBuffer:8*1024*1024})
function box(bytes,x,y,w,h){
  const total=[0,0,0]
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)for(let c=0;c<3;c++)total[c]+=bytes[(j*960+i)*3+c]
  return total.map(c=>+(c/(w*h)).toFixed(2))
}
mkdirSync(out,{recursive:true})
for(const name of ids.length?ids:Object.keys(views)){
  const paths=[a,b].map(root=>join(root,name))
  const meta=paths.map(path=>JSON.parse(readFileSync(path+'.json','utf8')))
  const [m,n]=meta
  assert.equal(m.width,960)
  assert.equal(m.height,540)
  for(const key of ['shot','renderer','width','height','eye','direction','quality','verticalFov','sim','utc','boat','wind','from','sheet','level','hull','heading','heel']){
    assert.deepEqual(m[key],n[key],name+' · '+key)
  }
  for(const key of ['triangles','visible'])assert.equal(m.homes[key],n.homes[key],name+' · viviendas '+key)
  for(const info of meta)assert.deepEqual(info.errors,[])
  const [y,height,region]=views[name]
  const pair=paths.map(path=>ff('-i',path+'.jpg','-pix_fmt','rgb24','-f','rawvideo','-'))
  const detail=pair.map(bytes=>box(bytes,...region))
  const change=(start,end)=>{
    let sum=0
    for(let i=start*960*3;i<end*960*3;i++)sum+=Math.abs(pair[0][i]-pair[1][i])
    return +(sum/((end-start)*960*3)).toFixed(4)
  }
  const result={name,region,detail,sky:change(0,64),sea:change(448,540),coast:change(y,y+height),
    homes:n.homes.triangles,stats:meta.map(info=>info.stats)}
  console.log(JSON.stringify(result))
  writeFileSync(join(out,name+'.json'),JSON.stringify(result,null,2)+'\n')
  ff('-y','-i',paths[0]+'.jpg','-i',paths[1]+'.jpg','-filter_complex',
    '[0:v]crop=960:'+height+':0:'+y+'[a];[1:v]crop=960:'+height+':0:'+y+'[b];[a][b]vstack',
    '-frames:v','1','-c:v','libwebp','-quality','93',join(out,name+'.webp'))
}
