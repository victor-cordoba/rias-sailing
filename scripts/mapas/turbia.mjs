// Agua encerrada de los mapas del litoral catalán: puertos, dársenas y bocas.
//
//   node --experimental-strip-types scripts/mapas/turbia.mjs maresme barcelona garraf daurada dauradasur delta
//
// Escribe public/geodata/<mapa>/turbia.png, 32 m por píxel, gris: 0 mar abierto,
// 255 agua de puerto. Desde cada punto se lanzan 32 rayos de 720 m; cuenta los
// que tropiezan con tierra, con un dique del relieve de 2 m o con uno de
// obras.json. Una costa recta tapa la mitad, una cala dos tercios y un puerto
// casi todos. Las calas cerradas sin obra cerca siguen claras. Es un reparto de color, no una medida de transparencia.
import {readFile,writeFile} from 'node:fs/promises'
import {crc32,deflateSync} from 'node:zlib'
import {farField} from '../../src/far-field.ts'

const cell=16,reach=45,rays=32
const png=(w,h,grey)=>{
  const chunk=(type,data)=>{const b=Buffer.concat([Buffer.from(type),data]),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc32(b));return Buffer.concat([n,b,c])}
  const head=Buffer.alloc(13);head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8
  const raw=Buffer.alloc((w+1)*h);for(let j=0;j<h;j++)raw.set(grey.subarray(j*w,(j+1)*w),j*(w+1)+1)
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
const inside=(p,x,z)=>{let r=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])r=!r;return r}
for(const id of process.argv.slice(2)){
  const far=(await import(`../../src/world-${id}.ts`))[id],at=n=>new URL(`../../public/geodata/${id}/${n}`,import.meta.url)
  const {height}=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'),
    await Promise.all(far.crags.map(async c=>new Uint8Array(await readFile(at(c.name+'.bin'))))))
  const {x:x0,z:z0,width,depth}=far.bounds,w=width/cell,h=depth/cell,land=new Uint8Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    // A breakwater is narrower than a cell: any dry sample closes it.
    for(let n=0;n<16&&!land[j*w+i];n++)if(height(x0+i*cell+2+n%4*4,z0+j*cell+2+(n>>2)*4)>.3)land[j*w+i]=1
  }
  const works=JSON.parse(await readFile(at('obras.json'),'utf8'))
  // Barcelona is a harbour from end to end; elsewhere a closed cove without works stays clear.
  const spots=works.flatMap(({p})=>p.flatMap((v,i)=>i%2?[]:[[v,p[i+1]]])),near=(x,z)=>id==='barcelona'||spots.some(([a,b])=>Math.hypot(a-x,b-z)<260)
  // Between two groynes there is a beach, and its water thins out to the sand.
  const {beaches}=await import(`../../src/${id}-playas.ts`),shores=beaches.flatMap(({sand})=>sand.flatMap(([a,b],i)=>{const [c,d]=sand[(i+1)%sand.length],n=Math.ceil(Math.hypot(c-a,d-b)/20)||1;return Array.from({length:n},(_,k)=>[a+(c-a)*k/n,b+(d-b)*k/n])}))
  const bathing=(x,z)=>{let l=90;for(const [a,b] of shores)if(Math.abs(a-x)<90)l=Math.min(l,Math.hypot(a-x,b-z));return Math.max(0,Math.min(1,(l-25)/65))}
  for(const {c,a,p} of works)if(c==='dique'){
    const mark=(x,z)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);if(i>=0&&j>=0&&i<w&&j<h)land[j*w+i]=1}
    for(let k=0;k+3<p.length;k+=2){const l=Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1]),n=Math.ceil(l/6)||1;for(let s=0;s<=n;s++)mark(p[k]+(p[k+2]-p[k])*s/n,p[k+1]+(p[k+3]-p[k+1])*s/n)}
    if(a){const xs=p.filter((_,i)=>!(i%2)),zs=p.filter((_,i)=>i%2);for(let z=Math.min(...zs);z<Math.max(...zs);z+=8)for(let x=Math.min(...xs);x<Math.max(...xs);x+=8)if(inside(p,x,z))mark(x,z)}
  }
  const dirs=Array.from({length:rays},(_,k)=>[Math.cos(k*2*Math.PI/rays),Math.sin(k*2*Math.PI/rays)])
  let shut=new Float32Array(w*h).fill(-1)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(!land[j*w+i]){
    let hits=0
    for(const [a,b] of dirs)for(let s=1;s<=reach;s++){const u=Math.round(i+a*s),v=Math.round(j+b*s);if(u<0||v<0||u>=w||v>=h)break;if(land[v*w+u]){hits++;break}}
    const t=Math.min(1,Math.max(0,(hits/rays-.74)/.16));shut[j*w+i]=t&&near(x0+i*cell,z0+j*cell)?t*t*(3-2*t)*bathing(x0+i*cell,z0+j*cell):0
  }
  // Dry cells take the water beside them, so that no clear rim is left at a quay.
  for(let n=0;n<4;n++){const next=shut.slice();for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++)if(shut[j*w+i]<0){let s=0,c=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=shut[(j+v)*w+i+u];if(q>=0){s+=q;c++}}if(c)next[j*w+i]=s/c}shut=next}
  const W=w/2,H=h/2,grey=new Uint8Array(W*H);let full=0
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let s=0;for(const k of [0,1,w,w+1])s+=Math.max(0,shut[2*j*w+2*i+k]);grey[j*W+i]=Math.round(s*255/4);if(s>3.9)full++}
  const file=png(W,H,grey);await writeFile(at('turbia.png'),file)
  console.log(id,W+'x'+H,(full*.001024).toFixed(2)+' km² de puerto',(file.length/1024).toFixed(0)+' KB')
}
