// Node 24 + curl + ImageMagick 7. Sources and terms in docs/ASSETS.md.
// node scripts/costa/rande-cargadero.mjs /tmp/coto-origen /tmp/coto-mapas
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
const [cache,dest]=process.argv.slice(2)
if(!cache||!dest)throw new Error('Indica los directorios de originales y mapas')
for(const dir of [cache,dest])mkdirSync(dir,{recursive:true})
const sources={
  concrete_layers_02:[
    'cca314fbb793e3928111912f1d6d4d79edf4420402e56019d70fec0bdc2efca5',
    'ee35d817b5fa26f824479ef9d3a5ab308f4f33846c7d62d6583457dc900c6049',
    'ceb9ecc305b5d8da143b239aec678d0671fa0cd46d008913fd3ba9105edca7e6'],
  rusty_metal_05:[
    'c48e9064ef1a1a1f745c605669adfac9391980c31a68f4f06808a2ab25aeaca8',
    '065502cb4ab8f403ac59b42c081a0833277842f71032d692d387f8b3ee21ae97',
    '51654e02097ad58e50f29c2b1f215603e9cb6355ea6b07e566fa50526e8a3997'],
  wet_mossy_concrete_wall:['921a8ba7f3577383d9446756274122dc9b1d78ac57924afca947f267fe5038b1']
}
const origin='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'
function original(name,i){
  const kind=['diff','nor_gl','arm'][i],file=join(cache,name+(i?'_'+kind:'')+'.jpg')
  let input
  if(existsSync(file))input=readFileSync(file)
  else{
    const folder=name==='wet_mossy_concrete_wall'?'ph-aovyc35lxk66ecb6c4fk6zc6/':''
    const url=origin+name+'/'+folder+name+'_'+kind+'_1k.jpg'
    input=execFileSync('curl',['--fail','--silent','--show-error','--location','--proto','=https','--max-time','40',url],{maxBuffer:4<<20})
  }
  if(createHash('sha256').update(input).digest('hex')!==sources[name][i])throw new Error('Original distinto en '+file)
  if(!existsSync(file))writeFileSync(file,input)
  return file
}
function rgb(file,n){
  return execFileSync('magick',[file,'-filter','Lanczos','-resize',n+'x'+n+'!','-depth','8','rgb:-'],{maxBuffer:4<<20})
}
function save(name,n,data,linear=false){
  const output=join(dest,'coto-'+name+'.webp')
  const mode=linear?['-define','webp:lossless=true']:['-quality','86']
  execFileSync('magick',['-size',n+'x'+n,'-depth','8','rgb:-','-strip',...mode,'-define','webp:method=6',output],{input:data})
  console.log(output,n,readFileSync(output).length)
}
for(const [key,label,n,r] of [['concrete_layers_02','hormigon',512,384],['rusty_metal_05','acero',384,256]]){
  const base=rgb(original(key,0),n)
  const linear=rgb(original(key,1),r)
  const arm=original(key,2),occlusion=rgb(arm,n),rough=rgb(arm,r)
  // Bake the cavity term at the scale of pits, not the shadow of the bridge.
  for(let i=0;i<base.length;i+=3){
    const gain=.34+.66*occlusion[i]/255
    for(let c=i;c<i+3;c++)base[c]=Math.round(base[c]*gain)
  }
  // Two signed components centred on 128, plus perceptual roughness. Keep
  // them out of YUV chroma subsampling. Only 1–2 code values of error.
  const step=x=>Math.min(255,Math.round(x/4)*4)
  for(let i=0;i<linear.length;i+=3){
    linear[i]=step(linear[i])
    linear[i+1]=step(linear[i+1])
    linear[i+2]=step(rough[i+1])
  }
  save(label,n,base)
  save(label+'-relieve',r,linear,true)
}
save('lavado',256,rgb(original('wet_mossy_concrete_wall',0),256))
