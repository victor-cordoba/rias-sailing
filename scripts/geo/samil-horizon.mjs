// Artwork only. Project the Cíes relief from the sand at Samil onto a
// vertical picture plane. The terrain, camera and chart never use this file.
import {readFile,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {coastField} from '../../src/height-field.ts'
import {sandEdge} from '../../src/samil-site.ts'

const root=fileURLToPath(new URL('../../',import.meta.url))

export async function skyline(){
  const tile=name=>readFile(root+'src/'+name+'.b64','utf8')
  const {height}=await coastField(await tile('vigo'),await tile('cies'))
  const z0=3670,x0=sandEdge(z0)+12
  // West is in front, north on the right. Keep distance in the projection
  // so the nearer shore of San Martiño hides the slopes behind it.
  const land=[]
  let south=Infinity,north=-Infinity
  for(let z=6000;z>=-896;z-=8)for(let x=-16000;x<=-12960;x+=8){
    const y=height(x,z)
    if(!(y>0))continue
    const westward=x0-x,northward=z0-z
    const angle=Math.atan2(northward,westward)
    south=Math.min(south,angle)
    north=Math.max(north,angle)
    land.push([westward,northward,y])
  }
  const centre=(north+south)/2,focal=160/Math.tan((north-south)/2)
  const c=Math.cos(centre),s=Math.sin(centre),high=new Float64Array(321)
  for(const [west,n,y] of land){
    const f=focal/(west*c+n*s)
    const i=Math.round(160+(n*c-west*s)*f)
    high[i]=Math.max(high[i],y*f)
  }
  // Smooth the ridge within each bank. Never carry any ink over the Freu.
  const banks=[]
  for(let i=0;i<high.length;i++){
    if(!high[i])continue
    const start=i
    while(high[i+1])i++
    const points=[[start,0]]
    for(let u=start+2;u<i;u+=2){
      const at=j=>high[Math.min(i,Math.max(start,j))]
      const y=(20*at(u)+15*(at(u-1)+at(u+1))+6*(at(u-2)+at(u+2))+at(u-3)+at(u+3))/64
      // A small lift for the 44 px button, shared by the jib and icon.
      points.push([u,Math.round(y*1.8*10)/10])
    }
    points.push([i,0])
    banks.push(points)
  }
  return banks
}

export function logoPath(banks){
  const scale=244.7/320,round=x=>Number(x.toFixed(2))
  return banks.map(points=>'M'+points.map(([x,y])=>
    round(5.65+x*scale)+' '+round(147.5-y*scale)).join('L')+'Z').join('')
}

if(import.meta.main){
  const banks=await skyline()
  if(banks.length!==2)throw Error('Comprobar el Freu da Porta en el relieve')
  await writeFile(root+'src/samil-horizon.json',JSON.stringify(banks)+'\n')
  const render=(src,dest,width)=>execFileSync('inkscape',[src,'-w',String(width),'-o',dest],{cwd:root})
  const dir='docs/opciones-logos/'
  const svg=await readFile(root+'public/insignia-cies.svg','utf8')
  const emblem=svg.replace(/<path fill="#0D263E" d="[^"]+"\/>/,
    '<path fill="#0D263E" d="'+logoPath(banks)+'"/>')
  const square=emblem.replace('0 0 256 256','5.65 5.65 244.7 244.7')
    .replace(/  <circle cx="128"[^\n]+\n/,'')
    .replace(/<path fill="#D74B26"[^>]+>/,'<path fill="#D74B26" d="M0 0H256V148H0Z"/>')
    .replace(/<path fill="#094657"[^>]+>/,'<path fill="#094657" d="M0 148H256V256H0Z"/>')
    .replace('M5.36 146.3H250.64L250.15 149.3H5.85Z','M0 146.3H256V149.3H0Z')
  await writeFile(root+'public/insignia-cies.svg',emblem)
  await writeFile(root+dir+'02-velero-cies.svg',emblem)
  const dusk=await readFile(root+'docs/portada/ocaso/ocaso-cies.svg','utf8')
  await writeFile(root+'docs/portada/ocaso/ocaso-cies.svg',dusk.replace(/<path fill="#0D263E" d="[^"]+"\/>/,
    '<path fill="#0D263E" d="'+logoPath(banks)+'"/>'))
  await writeFile(root+dir+'02-icono-cuadrado.svg',square)
  render('public/insignia-cies.svg',dir+'02-velero-cies.png',640)
  for(const size of [180,192,512])render(dir+'02-icono-cuadrado.svg','public/insignia-cies-'+size+'.png',size)
}
