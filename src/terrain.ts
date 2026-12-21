/// <reference types="vite/client" />
import * as T from 'three/webgpu'
import encoded from './vigo.b64?raw'

// Equirectangular local grid shared by rendering and chart queries.
// Coordinates in metres, east +x, south +z. The origin is off Vigo.
const metresPerDegree = 111195
const lonScale = metresPerDegree * Math.cos(42.244 * Math.PI / 180)
export function localPoint(lat: number, lon: number) {
  return { x: (lon + 8.728) * lonScale, z: (42.244 - lat) * metresPerDegree }
}
export function geographicPoint(x: number, z: number) {
  return { lat: 42.244 - z / metresPerDegree, lon: -8.728 + x / lonScale }
}

async function decode() {
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const view = new DataView(await new Response(stream).arrayBuffer())
  const width = view.getUint16(4, true), rows = view.getUint16(6, true)
  const x0 = view.getInt32(8, true), z0 = view.getInt32(12, true)
  const step = view.getUint32(16, true)
  const count = width * rows
  if (view.getUint32(0) !== 0x56494731 || !step || view.byteLength !== 20 + count * 2) {
    throw new Error('Tesela VIG1 inválida')
  }
  const land = new Float32Array(count)
  let y = 0
  for (let i = 0; i < count; i++) {
    if (i % width === 0) y = 0
    const v = view.getUint8(20+i) | (view.getUint8(20+count+i) << 8)
    y += (v >>> 1) ^ -(v & 1)
    land[i] = y
  }
  return { width, rows, x0, z0, step, land }
}

// A single surface feeds drawing, collision and the chart. Per-tile texture
// detail is optional. Navigation remains available while a new WebP loads.
export const bounds={x:-22016,z:-14848,width:38912,depth:30720}
const detail=new Set(['5-3','5-4','4-3','4-2','6-2','6-3','7-1','7-2','1-3','1-4','2-4'])
export const atlasURL='./geodata/ria.webp'

export async function loadTerrain(scene:T.Scene) {
  const {width,rows,x0,z0,step,land}=await decode()
  if(x0!==bounds.x||z0!==bounds.z||step!==32||(width-1)*step!==bounds.width||
     (rows-1)*step!==bounds.depth)throw Error('El atlas y la malla no comparten extensión')
  const loader=new T.TextureLoader()
  const atlas=await loader.loadAsync(atlasURL)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const material=new T.MeshStandardMaterial({map:atlas,roughness:1})
  const tiles:Array<{cx:number,cz:number,update:(distance:number)=>void}>=[]
  let loaded=0
  const levels=new Map<string,number>()
  const span=4096/step

  // The skirt closes triangles at shore. Its negative side has no bathymetric meaning.
  const meshHeights = land.slice()
  for (let i = 0; i < land.length; i++) {
    if (land[i] === 0) {
      meshHeights[i] = -Math.max(2, land[i-width] || 0, land[i+width] || 0,
        land[i-1] || 0, land[i+1] || 0)
    }
  }


  // All levels retain the perimeter samples. Fan triangles connect these
  // vertices to the coarser interior without vertical gaps at LOD changes.
  function tile(col:number,row:number){
    const nx=Math.min(span,width-1-col),nz=Math.min(span,rows-1-row)
    const stride=nx+1
    let present=false
    for(let j=0;j<=nz&&!present;j++){
      for(let i=0;i<=nx;i++)if(land[(row+j)*width+col+i]){present=true;break}
    }
    if(!present)return
    const count=stride*(nz+1)
    const pos=new Float32Array(count*3),normals=new Float32Array(count*3)
    const uv=new Float32Array(count*2)
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=col+i,v=row+j,k=v*width+u,q=j*stride+i
      const dx=(meshHeights[k+Number(u<width-1)]-meshHeights[k-Number(u>0)])/(2*step)
      const dz=(meshHeights[k+(v<rows-1?width:0)]-meshHeights[k-(v>0?width:0)])/(2*step)
      const len=Math.hypot(dx,1,dz)
      normals[3*q]=-dx/len;normals[3*q+1]=1/len;normals[3*q+2]=-dz/len
      pos[3*q]=x0+u*step;pos[3*q+1]=meshHeights[k];pos[3*q+2]=z0+v*step
      uv[2*q]=u/(width-1);uv[2*q+1]=1-v/(rows-1)
    }
    function indices(d:number){
      const list:number[]=[]
      function tri(a:number,b:number,c:number){
        if(pos[a*3+1]>0||pos[b*3+1]>0||pos[c*3+1]>0)list.push(a,b,c)
      }
      for(let j=0;j<nz;j+=d)for(let i=0;i<nx;i+=d){
        const a=j*stride+i,b=a+d,c=a+d*stride,e=c+d
        if(d===1||(i>0&&j>0&&i+d<nx&&j+d<nz)){
          tri(a,c,b);tri(b,c,e)
        }else{
          const mid=(a+e)/2
          function side(p:number,delta:number,onEdge:boolean){
            if(!onEdge){tri(mid,p,p+d*delta);return}
            for(let n=0;n<d;n++)tri(mid,p+delta*n,p+delta*(n+1))
          }
          side(a,stride,i===0);side(c,1,j+d===nz)
          side(e,-stride,i+d===nx);side(b,-1,j===0)
        }
      }
      return new T.Uint16BufferAttribute(list,1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    const name=col/span+'-'+row/span
    let tileMaterial=material
    const cx=x0+(col+nx/2)*step,cz=z0+(row+nz/2)*step
    // Preserve the narrow headlands on the horizon, even at 15 km.
    const isles=col<=span*2&&col>=span&&row>=span*3&&row<=span*5
    // Each LOD owns a stable index buffer. Switching the index of a mesh
    // already rendered by the WebGL fallback could leave its old draw range
    // cached until the next material / lighting change.
    const groups=new Map<number,T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>>()
    let level=0,requested=false
    function update(distance:number){
      const d=distance<4600?1:distance<9200||isles?2:4
      if(level!==d){
        let next=groups.get(d)
        if(!next){
          const geometry=new T.BufferGeometry()
          for(const [key,attribute] of Object.entries(g.attributes))geometry.setAttribute(key,attribute)
          geometry.setIndex(indices(d))
          next=new T.Mesh(geometry,tileMaterial)
          next.name='Terreno '+name+' · '+(d*step)+' m'
          scene.add(next)
          groups.set(d,next)
        }
        for(const mesh of groups.values())mesh.visible=mesh===next
        level=d
        levels.set(name,d*step)
      }
      if(requested||distance>4900||!detail.has(name))return
      requested=true
      loader.load('./geodata/'+name+'.webp',map=>{
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=4
        map.repeat.set((width-1)/span,(rows-1)/span)
        map.offset.set(-col/span,1-(rows-1-row)/span)
        tileMaterial=new T.MeshStandardMaterial({map,roughness:1})
        for(const mesh of groups.values())mesh.material=tileMaterial
        loaded++
      },undefined,()=>console.warn('Se conserva el mosaico base en '+name))
    }
    tiles.push({cx,cz,update})
  }
  for(let j=0;j<rows-1;j+=span)for(let i=0;i<width-1;i+=span)tile(i,j)
  let lastX=Infinity,lastZ=Infinity
  function updateTerrain(x:number,z:number){
    if(Math.abs(lastX-x)+Math.abs(lastZ-z)<64)return
    lastX=x;lastZ=z
    for(const t of tiles)t.update(Math.hypot(t.cx-x,t.cz-z))
  }
  // Interpolate the same triangle as the 3D mesh. 0 means open water, never depth.
  function height(x:number,z:number) {
    const a=(x-x0)/step, b=(z-z0)/step
    if (a<0 || b<0 || a>width-1 || b>rows-1) return NaN
    const i=Math.min(Math.floor(a),width-2), j=Math.min(Math.floor(b),rows-2)
    const k=j*width+i, u=a-i, v=b-j
    const north=meshHeights[k], east=meshHeights[k+1]
    const south=meshHeights[k+width], last=meshHeights[k+width+1]
    return Math.max(0, u+v<=1 ? north*(1-u-v)+east*u+south*v
      : last*(u+v-1)+south*(1-u)+east*(1-v))
  }
  function detailAt(x:number,z:number){
    const tile=Math.floor((x-x0)/4096)+'-'+Math.floor((z-z0)/4096)
    return {tile,step:levels.get(tile),loaded}
  }
  return {height,updateTerrain,detailAt,atlas:atlas.image as HTMLImageElement,loaded:()=>loaded}
}
