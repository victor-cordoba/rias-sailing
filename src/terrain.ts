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

// A shared, procedural mottling for the distant hills. No aerial imagery.
function groundMaterial() {
  const size = 128, data = new Uint8Array(size * size * 4)
  let seed = 3471
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = data[i+1] = data[i+2] = 168 + (seed >>> 26)
    data[i+3] = 255
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, map })
}

export async function loadTerrain(scene: T.Scene) {
  const { width, rows, x0, z0, step, land } = await decode()
  const material = groundMaterial()
  const rock = new T.Color(0x90877b), meadow = new T.Color(0x839055)
  const forest = new T.Color(0x345342), low = new T.Color(0x777855)
  const tint = new T.Color()
  const saturate = (t:number) => Math.max(0,Math.min(1,t))

  // The skirt closes triangles at shore. Its negative side has no bathymetric meaning.
  const meshHeights = land.slice()
  for (let i = 0; i < land.length; i++) {
    if (land[i] === 0) {
      meshHeights[i] = -Math.max(2, land[i-width] || 0, land[i+width] || 0,
        land[i-1] || 0, land[i+1] || 0)
    }
  }

  // Small tiles are culled by the camera. Only triangles touching land are drawn.
  function tile(col:number, row:number) {
    const nx = Math.min(64,width-1-col), nz = Math.min(64,rows-1-row)
    const indices:number[] = []
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = (row+j)*width+col+i
      const a = j*(nx+1)+i, b = a+1, c = a+nx+1, d = c+1
      if (land[k] || land[k+1] || land[k+width]) indices.push(a,c,b)
      if (land[k+1] || land[k+width] || land[k+width+1]) indices.push(b,c,d)
    }
    if (!indices.length) return
    const count = (nx+1)*(nz+1)
    const pos = new Float32Array(count*3), colors = new Float32Array(count*3)
    const normals = new Float32Array(count*3), uv = new Float32Array(count*2)
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = col+i, v = row+j, k = v*width+u, q = j*(nx+1)+i
      const x = x0+u*step, z = z0+v*step, y = meshHeights[k]
      const dx = (meshHeights[k+Number(u<width-1)]-meshHeights[k-Number(u>0)])/(2*step)
      const dz = (meshHeights[k+(v<rows-1?width:0)]-meshHeights[k-(v>0?width:0)])/(2*step)
      const len = Math.hypot(dx,1,dz)
      normals[3*q]=-dx/len; normals[3*q+1]=1/len; normals[3*q+2]=-dz/len
      pos[3*q]=x; pos[3*q+1]=y; pos[3*q+2]=z
      uv[2*q]=x/230; uv[2*q+1]=z/230
      const patch = Math.sin(x*.009+z*.004)*Math.cos(x*.002-z*.008)
      tint.copy(low).lerp(forest,saturate((y+patch*40)/125))
        .lerp(meadow,saturate(patch*.6)).lerp(rock,saturate((len-1.03)*5))
      tint.toArray(colors,q*3)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos,3))
    g.setAttribute('normal', new T.BufferAttribute(normals,3))
    g.setAttribute('color', new T.BufferAttribute(colors,3))
    g.setAttribute('uv', new T.BufferAttribute(uv,2))
    g.setIndex(indices)
    scene.add(new T.Mesh(g,material))
  }
  for (let j=0;j<rows-1;j+=64) for (let i=0;i<width-1;i+=64) tile(i,j)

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
  return { height }
}
