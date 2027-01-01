import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js'
import {grid as gridOf,sheet,sheetOf,type Grid} from './height-field.ts'

// Whole coasts of Ibiza in strips of relief of 2 m (scripts/mapas/poniente.py
// and those after it): pieces of up to 1024 m with a margin of 16 m, of which
// only some squares of 256 m belong to the strip. Neighbours share the samples
// of their edge, and a strip eases into the general relief only where it ends.
// PON1 is the west, from the Cap des Mossons to Es Cubells; FRA1 says its own
// origin, two whole numbers of metres, multiples of 1024 from that of the west.
// Three coasts at once would be 90 MB of heights. A piece stays packed, with one
// sample in eight for its distant mesh, and only the last ones asked for, those
// around the boat, are kept open.
export const square=256,rim=8,piece=1024
/** How many pieces are open at a time. */
export const open=16
export type Strip=Pick<Grid,'x0'|'z0'|'east'|'south'|'width'|'rows'|'step'|'surface'|'contains'|'sample'|'peak'>&{name:string,
  /** One sample in eight, always at hand. */
  rough:Grid,
  /** Opens the piece off the main thread, ahead of its first use. */
  warm:()=>Promise<void>,
  /** True where this piece, and not its margin, is the ground. */
  covers:(x:number,z:number)=>boolean}
const origin={x:-17408,z:-16640},wide=1024,key=(i:number,j:number)=>(j+wide/2)*wide+i+wide/2

export async function coastStrips(files:readonly {name:string,bytes:Uint8Array<ArrayBuffer>}[],under:(x:number,z:number)=>number){
  const own=new Set<number>(),raw:{name:string,c:number,f:number,bits:number,data:Uint8Array<ArrayBuffer>}[]=[]
  for(const {name,bytes} of files){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),kind=view.getUint32(0),apart=kind===0x46524131
    if(!apart&&kind!==0x504f4e31)throw Error('Franja de costa inválida '+name)
    const dc=apart?(view.getInt32(4,true)-origin.x)/piece:0,df=apart?(view.getInt32(8,true)-origin.z)/piece:0
    if(!Number.isInteger(dc)||!Number.isInteger(df))throw Error('Origen de franja inválido '+name)
    let at=apart?16:8
    for(let n=view.getUint32(at-4,true);n--;){
      const c=view.getUint8(at),f=view.getUint8(at+1),bits=view.getUint16(at+2,true),size=view.getUint32(at+4,true)
      raw.push({name:name.replace('.bin','')+'-'+c+'-'+f,c:c+dc,f:f+df,bits,data:bytes.subarray(at+8,at+8+size)})
      for(let b=0;b<16;b++)if(bits>>b&1){
        const k=key(4*(c+dc)+b%4,4*(f+df)+(b>>2))
        if(own.has(k))throw Error('Dos franjas en el mismo cuadro '+name)
        own.add(k)
      }
      at+=8+size
    }
  }
  /** Metres to the nearest square that is not of the strip, up to one square. */
  function inside(x:number,z:number){
    const u=(x-origin.x)/square,v=(z-origin.z)/square,i=Math.floor(u),j=Math.floor(v)
    let least=1
    for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){
      if(own.has(key(a,b)))continue
      least=Math.min(least,Math.hypot(Math.max(0,a-u,u-a-1),Math.max(0,b-v,v-b-1)))
    }
    return least*square
  }
  const index=new Map<number,Strip>()
  /** Where the strip ends, its relief gives way to the general one. */
  function ease(g:Grid){
    const {surface:y,width:w,rows:h,x0,z0,step}=g,side=square/step
    for(let b=-1;b*side+rim<h;b++)for(let a=-1;a*side+rim<w;a++){
      const i=Math.round((x0-origin.x)/square)+a,j=Math.round((z0-origin.z)/square)+b
      let calm=true
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)calm&&=own.has(key(i+u,j+v))
      // Amid the strip there is nothing to ease.
      if(calm)continue
      for(let v=Math.max(0,b*side+rim);v<Math.min(h,(b+1)*side+rim);v++)for(let u=Math.max(0,a*side+rim);u<Math.min(w,(a+1)*side+rim);u++){
        // Well within a square of the strip no other can be near, and well
        // within one that is not, nothing is drawn nor read.
        const du=u-a*side-rim,dv=v-b*side-rim
        if(Math.min(du,dv,side-du,side-dv)*step>=32)continue
        const x=x0+u*step,z=z0+v*step,d=inside(x,z)
        if(d>=32)continue
        const t=d/32,weight=t*t*(3-2*t),k=v*w+u
        y[k]=under(x,z)*(1-weight)+y[k]*weight
      }
    }
    return g
  }
  // The last asked for goes to the end; the first is the one to close.
  const kept=new Map<string,Grid>()
  function keep(name:string,g:Grid){
    kept.delete(name)
    kept.set(name,g)
    if(kept.size>open)kept.delete(kept.keys().next().value!)
    return g
  }
  async function prepare({name,c,f,bits,data}:typeof raw[number]){
    const first=ease(await sheet(data)),{x0,z0,east,south,width,rows,step,peak}=first
    const grid=()=>{
      const g=kept.get(name)
      return keep(name,g??ease(sheetOf(gunzipSync(data) as Uint8Array<ArrayBuffer>)))
    }
    const wide=(width-1)/8+1,deep=(rows-1)/8+1,some=new Float32Array(wide*deep)
    for(let j=0;j<deep;j++)for(let i=0;i<wide;i++)some[j*wide+i]=first.surface[8*(j*width+i)]
    // Nothing of the open piece may stay in the strip, or it would never close.
    const rough=gridOf(x0,z0,8*step,wide,deep,some,some,peak,'sheet')
    const covers=(x:number,z:number)=>{
      const i=Math.floor((x-origin.x)/square)-4*c,j=Math.floor((z-origin.z)/square)-4*f
      return i>=0&&j>=0&&i<4&&j<4&&!!(bits>>(4*j+i)&1)
    }
    const strip:Strip={x0,z0,east,south,width,rows,step,peak,name,covers,rough,contains:rough.contains,
      get surface(){return grid().surface},
      sample:(x,z)=>grid().sample(x,z),
      async warm(){if(!kept.has(name)){const g=ease(await sheet(data));if(!kept.has(name))keep(name,g)}}}
    for(let b=0;b<16;b++)if(bits>>b&1)index.set(key(4*c+b%4,4*f+(b>>2)),strip)
    return strip
  }
  const pieces:Strip[]=[]
  // By eights, so that they are never all open at once.
  for(let i=0;i<raw.length;i+=8)pieces.push(...await Promise.all(raw.slice(i,i+8).map(prepare)))
  const find=(x:number,z:number)=>index.get(key(Math.floor((x-origin.x)/square),Math.floor((z-origin.z)/square)))
  return {pieces,find,peak:Math.max(...pieces.map(p=>p.peak))}
}
