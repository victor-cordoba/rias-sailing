// Optional offline bake. See GEODATA.md. The game downloads only the derivative.
// The six digests lock the specialised GeoTIFF reader to the 2026 Work set.
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gzipSync,inflateSync} from 'node:zlib'

const hashes={
  'ria.jpg':'66c0fe1015c38bf18523ce95eed8244737c7f9f7ecfb149f44b4c88cda8ab092',
  'vigo-cangas-rande.jpg':'403427253788f3a062e9ad8200e2e4122f3d719bf1e9878f65868140c702becf',
  'ria.jgw':'e3ee3a39cad358cee000ce3357f85e89372844d5d91d0db66b226d12bfce8b1e',
  'vigo-cangas-rande.jgw':'9bd558addf6e9aa9b71b83c14b90f8f38c79f2e743fa90bc73d900471b2d38d3',
  'ria.tif':'722fb203d2d271a4098a475e530bf1f073a527787bc1c77708fe76605d3b1229',
  'vigo-cangas-rande.tif':'5f4e8abcd69032fc2a88ae9ee0514590248e35b878967f51823651d97fc537ef',
}

// GRS80 transverse Mercator, central meridian 9° W. The game uses an
// equirectangular chart. Its origin differs from the GLB model origin.
export function toETRS89(x,z){
  const rad=Math.PI/180
  const a=6378137,f=1/298.257222101,e=f*(2-f),e2=e*e,e3=e2*e,q=e/(1-e)
  const phi=(42.244-z/111195)*rad
  const dLon=(.272+x/(111195*Math.cos(42.244*rad)))*rad
  const s=Math.sin(phi),c=Math.cos(phi),t=s/c,T=t*t,C=q*c*c,A=dLon*c,B=A*A
  const n=a/Math.sqrt(1-e*s*s)
  const meridian=a*((1-e/4-3*e2/64-5*e3/256)*phi-(3*e/8+3*e2/32+45*e3/1024)*Math.sin(2*phi)
    +(15*e2/256+45*e3/1024)*Math.sin(4*phi)-(35*e3/3072)*Math.sin(6*phi))
  return [500000+.9996*n*A*(1+B*((1-T+C)/6+B*(5-18*T+T*T+72*C-58*q)/120)),
    .9996*(meridian+n*t*B*(.5+B*((5-T+9*C+4*C*C)/24+B*(61-58*T+T*T+600*C-330*q)/720)))]
}

function sampler(width,height,data,x,n,step,channels=1){
  return (e,north,channel=0)=>{
    const u=(e-x)/step-.5,v=(n-north)/step-.5
    if(u<0||v<0||u>=width-1||v>=height-1)return NaN
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    const k=(j*width+i)*channels+channel,l=k+width*channels
    return (data[k]*(1-a)+data[k+channels]*a)*(1-b)+(data[l]*(1-a)+data[l+channels]*a)*b
  }
}

// Only the two hash-checked Int16 Deflate TIFFs with horizontal predictor.
// No generic TIFF parsing, extension loading or colour conversion.
export function stripData(bytes,view,offsets,counts,i){
  const p=view.getUint32(offsets+4*i,true),size=view.getUint16(counts+2*i,true)
  if(!size||p+size>bytes.length)throw Error('Franja GeoTIFF inválida')
  return bytes.subarray(p,p+size)
}
function terrain(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  const u32=p=>view.getUint32(p,true),u16=p=>view.getUint16(p,true)
  const offset=u32(4),tags=new Map()
  for(let i=0;i<u16(offset);i++){
    const p=offset+2+12*i
    tags.set(u16(p),p+8)
  }
  const width=u16(tags.get(256)),height=u16(tags.get(257)),rows=u16(tags.get(278))
  // The Work rasters store StripOffsets as LONG and StripByteCounts
  // as SHORT. A 32 bit read here would feed adjacent streams to zlib.
  if(u16(tags.get(273)-6)!==4||u16(tags.get(279)-6)!==3)throw Error('Tipo de franja inesperado')
  const strips=u32(tags.get(273)),lengths=u32(tags.get(279))
  const step=view.getFloat64(u32(tags.get(33550)),true)
  const point=u32(tags.get(33922))
  const west=view.getFloat64(point+24,true),north=view.getFloat64(point+32,true)
  const data=new Int16Array(width*height)
  for(let y=0,i=0;y<height;y+=rows,i++){
    const b=inflateSync(stripData(bytes,view,strips,lengths,i))
    if(b.length!==width*rows*2)throw Error('Franja GeoTIFF incompleta')
    const strip=new DataView(b.buffer,b.byteOffset,b.length)
    for(let k=0;k<width*rows;k++){
      const j=y*width+k
      data[j]=strip.getInt16(k*2,true)+(k%width?data[j-1]:0)
    }
  }
  return sampler(width,height,data,west,north,step)
}

function photograph(jpeg,world,codec){
  const {width,height,data}=codec.decode(jpeg,{useTArray:true,formatAsRGBA:true})
  const [a,d,b,e,c,f]=world.trim().split(/\s+/).map(Number)
  if(d||b||a!==-e)throw Error('El JGW no está orientado al norte')
  return sampler(width,height,data,c-a/2,f-e/2,a,4)
}

const alcabre={west:-4544,north:1728,east:-3040,south:2848,source:'MDT05'}
const toralla={west:-6528,north:4256,east:-5664,south:5504,source:'MDT25'}
export function grid8(elevation,{west,north,east,south,source}=alcabre){
  const step=8
  const w=1+(east-west)/step,h=1+(south-north)/step
  const bytes=new Uint8Array(20+w*h*2),view=new DataView(bytes.buffer)
  view.setUint32(0,0x56494731)
  view.setUint16(4,w,true)
  view.setUint16(6,h,true)
  view.setInt32(8,west,true)
  view.setInt32(12,north,true)
  view.setUint32(16,step,true)
  for(let j=0;j<h;j++){
    let prev=0
    for(let i=0;i<w;i++){
      const y=elevation(...toETRS89(west+i*step,north+j*step))
      if(!Number.isFinite(y)||y< -10||y>500)throw Error('Fuera del '+source)
      const value=y>.25?Math.max(1,Math.round(y)):0
      const diff=value-prev,zigzag=(diff<<1)^(diff>>31),k=20+i+j*w
      bytes[k]=zigzag
      bytes[k+w*h]=zigzag>>>8
      prev=value
    }
  }
  return bytes
}

// Work 4-4 fades into the 10 m photo over 160 m at the south end.
// Adjacent tile 3-4 uses the wide photo alone, at half the texture size.
function tile(near,far,codec,west,north,step){
  const width=4096/step,height=width,data=new Uint8ClampedArray(width*height*4)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const [x,n]=toETRS89(west+(i+.5)*step,north+(j+.5)*step)
    const w=near?Math.min(1,Math.max(0,(n-4674010)/160)):0
    const land=(w>.5?near:far).height(x,n)
    const k=4*(j*width+i)
    if(land>.25)for(let c=0;c<3;c++){
      const base=w===1?0:far.photo(x,n,c)*(1-w)
      const local=w===0?0:near.photo(x,n,c)*w
      if(!Number.isFinite(base+local))throw Error('Fuera de la ortofoto')
      data[k+c]=base+local
    }
    if(!(land>.25)||Math.min(data[k],data[k+1],data[k+2])>245)data.set([92,106,88],k)
    data[k+3]=255
  }
  return codec.encode({data,width,height},86).data
}

// Coarse colour cues at 16 m. A dark green square can host trees and a
// warm red patch a roof. Never use these hints for land or collisions.
export function cover(photo,codec){
  const {data,width}=codec.decode(photo,{useTArray:true,formatAsRGBA:true})
  if(width!==1024||data.length!==width*width*4)throw Error('Escala de cubierta incorrecta')
  const rows=[]
  for(let z=2112;z<2848;z+=16){
    let line=''
    for(let x=-4128;x< -3040;x+=16){
      let canopy=0,tile=0
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const k=4*((z-1536)/4+j)*width+(x+5632)+4*i
        const r=data[k],g=data[k+1],b=data[k+2]
        if(r>127&&r-g>=11&&r-b>=14)tile++
        if(g-r>5&&g-b>=7&&g<125&&(r<88||g>=115))canopy++
      }
      line+=tile>=3?'r':canopy>=10?'T':canopy>=5?'t':'.'
    }
    rows.push("  '"+line+"'")
  }
  return [
    '// Generated by scripts/geo/alcabre.mjs. RGB candidates, not a cadastral map.',
    'export const coverWest=-4128,coverNorth=2112,coverStep=16',
    'export const coverRows=[',rows.join(',\n'),']',''
  ].join('\n')
}

// Quantise roof, canopy and shallow-water colour cues from the full
// PNOA before the neutral marine mask is applied to the display JPEG.
// Neither the water tint nor the roof classes are measurements of depth
// or height. A cell is never used to change a navigable boundary.
export function coruxo({photo,height}){
  function rows(x0,z0,w,h,step,water){
    const lines=[]
    for(let j=0;j<h;j++){
      let line=''
      for(let i=0;i<w;i++){
        const x=x0+i*step,z=z0+j*step
        const [e,n]=toETRS89(x,z)
        const y=height(e,n)
        if(water){
          // Green and blue separation on the eastern side of Toralla.
          const r=photo(e,n,0),g=photo(e,n,1),b=photo(e,n,2)
          const v=Math.min(1,(g-77)/95,(g-r-9)/52,(g-b+41)/34)
          line+=Math.max(0,Math.round(15*v)).toString(16)
          continue
        }
        let roof=false,green=0,dark=0
        if(y>1.9)for(const a of [-5,5])for(const d of [-5,5]){
          const r=photo(e+a,n+d,0),g=photo(e+a,n+d,1),b=photo(e+a,n+d,2)
          if(r>135&&r>g&&r>b+7&&b>73)roof=true
          if(r<123&&g>r+6&&g>b+3)green++
          if(g<89&&r<84&&b<99)dark++
        }
        line+=roof?'r':green>=3||dark>=3?'T':green+dark>=2?'t':'.'
      }
      lines.push("  '"+line+"'")
    }
    return lines.join(',\n')
  }
  return [
    '// Generated from the original 10 m PNOA by scripts/geo/alcabre.mjs.',
    '// Coarse colour hints only. Keep out of collision and depth data.',
    'export const plots={west:-5600,north:4592,step:16,rows:[',
    rows(-5600,4592,141,168,16,false),']}',
    'export const lagoon={west:-6144,north:4240,step:10,rows:[',
    rows(-6144,4240,168,114,10,true),']}',''
  ].join('\n')
}

export function bake(read,codec){
  function checked(path){
    const bytes=read(path)
    if(createHash('sha256').update(bytes).digest('hex')!==hashes[path])throw Error('Origen incorrecto en '+path)
    return bytes
  }
  function layer(id){
    const height=terrain(checked(id+'.tif'))
    const photo=photograph(checked(id+'.jpg'),checked(id+'.jgw').toString('ascii'),codec)
    return {height,photo}
  }
  const near=layer('vigo-cangas-rande'),far=layer('ria')
  return {grid:grid8(near.height),photo:tile(near,far,codec,-5632,1536,4),
    island:grid8(far.height,toralla),west:tile(null,far,codec,-9728,1536,8),
    south:tile(null,far,codec,-5632,5632,8),index:coruxo(far)}
}

if(import.meta.main){
  const [root,out,jpegModule]=process.argv.slice(2)
  if(!root||!out||!jpegModule)throw Error('Uso: alcabre.mjs Ria-de-Vigo destino ruta-a-jpeg-js')
  const codec=createRequire(import.meta.url)(resolve(jpegModule))
  const {grid,photo,island,west,south,index}=bake(path=>readFileSync(join(root,path)),codec)
  mkdirSync(out,{recursive:true})
  writeFileSync(join(out,'alcabre.b64'),gzipSync(grid,{level:9}).toString('base64')+'\n')
  writeFileSync(join(out,'4-4.bin'),photo)
  writeFileSync(join(out,'alcabre-cover.ts'),cover(photo,codec))
  writeFileSync(join(out,'toralla.b64'),gzipSync(island,{level:9}).toString('base64')+'\n')
  writeFileSync(join(out,'3-4.bin'),west)
  writeFileSync(join(out,'4-5.bin'),south)
  writeFileSync(join(out,'coruxo-index.ts'),index)
  for(const bytes of [grid,photo,island,west,south])console.log(createHash('sha256').update(bytes).digest('hex'),bytes.length)
}
