// node scripts/costa/cangas-salgueiron.mjs /tmp/fuentes public/geodata
// Originales de Poly Haven, CC0. Plastered Wall 03, Rob Tuytel, 4 m.
// Corrugated Iron 02, Sergej Majboroda y Jenelle van Heerden, 2,70 m.
// En el juego solo se cargan los cuatro WebP locales de esta receta.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const [cache,output]=process.argv.slice(2)
if(!cache||!output)throw Error('Indica una carpeta de originales y otra de destino')
for(const dir of [cache,output])mkdirSync(dir,{recursive:true})
const photos={
  cal:{id:'plastered_wall_03',
    diff:'3d60687bae1d9cd2c14a46c4b2673e0fe753cf4b5eb82c22cc399271e16d8d5b',
    nor_gl:'c913b9c5f04e499b11f5f5a0214c0a388038f850ccf1084ca84087e1c59dd304',
    arm:'ab7cb38d62472e5fb23ec086873352c45bbca64c800b2e6d9b1efdb42c9ceb1a'},
  placa:{id:'corrugated_iron_02',
    diff:'7a7b43099d015c1b08ebb175da5965caeae44b86de65a727b3fffa20a7c69a93',
    nor_gl:'9743c93668689c36a67e9c4dc8d6a0870fe91202f82dcdaf70ddc330c12f9ecb',
    arm:'da4197f5b3e199ef693082836ca803f9d5cad2b4998a1c1c3dc4ac384f93a890'}
}
function original(photo,channel){
  const file=photo.id+'_'+channel+'_1k.jpg',path=join(cache,file)
  const url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+photo.id+'/'+file
  const data=existsSync(path)?readFileSync(path):execFileSync('curl',[
    '-fsSL','--proto','=https','--max-time','40','-A','RiasSailing/1.0 github.com/victor-cordoba/rias-sailing',url
  ],{maxBuffer:4<<20})
  if(createHash('sha256').update(data).digest('hex')!==photo[channel])throw Error('Revisar la fuente de '+file)
  if(!existsSync(path))writeFileSync(path,data)
  return path
}
const dims=n=>n+'x'+n
function rgb(path,size){
  return execFileSync('magick',[path,'-filter','Lanczos','-resize',dims(size)+'!','-depth','8','rgb:-'],{maxBuffer:4<<20})
}
function store(key,n,bytes,relief=false){
  const path=join(output,'salgueiron-'+key+'.webp')
  const mode=relief?['-define','webp:lossless=true']:['-quality','84']
  execFileSync('magick',['-size',dims(n),'-depth','8','rgb:-','-strip',...mode,'-define','webp:method=6',path],{input:bytes})
  console.log(path,readFileSync(path).length,'bytes')
}
for(const [key,photo] of Object.entries(photos)){
  const n=384,r=256,colour=rgb(original(photo,'diff'),n),normal=rgb(original(photo,'nor_gl'),r)
  const arm=original(photo,'arm'),occlusion=rgb(arm,n),roughness=rgb(arm,r)
  // Las cavidades de la propia superficie viajan en el difuso. La sombra
  // del alero y las marcas de escorrentía se calculan en metros en el juego.
  for(let i=0;i<colour.length;i+=3){
    const cavity=.35+.65*occlusion[i]/255
    for(let k=i;k<i+3;k++)colour[k]=Math.round(colour[k]*cavity)
  }
  // Dos componentes de la normal OpenGL y rugosidad perceptual. El canal
  // metálico del hierro no se usa como tal en la cubierta envejecida.
  const encode=v=>Math.min(255,Math.round(v/4)*4)
  for(let i=0;i<normal.length;i+=3){
    normal[i]=encode(normal[i])
    normal[i+1]=encode(normal[i+1])
    normal[i+2]=encode(roughness[i+1])
  }
  store(key,n,colour)
  store(key+'-relieve',r,normal,true)
}
