import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// Original car carrier. Local +Z is aft. Stations give the waterline,
// bow flare and outer edge of the upper vehicle decks in game metres.
export const stations=[
  [-91,.08,.15,.11],[-89,1.81,4.55,3.12],[-86,4.34,8.14,7.38],
  [-81,7.64,11.77,11.7],[-76,9.97,13.62,13.61],[-69,12.36,14.83,14.89],
  [-60,14.02,15.39,15.52],[-48,15.14,15.69,15.76],[-34,15.55,15.79,15.8],
  [49,15.55,15.79,15.8],[71,15.36,15.79,15.8],[79,15.03,15.77,15.8],
  [86,14.14,15.68,15.72],[89,12.96,15.41,15.57],[91,11.32,14.87,15.12]
] as const
type Point=[number,number,number]
function plates(){
  const pos:number[]=[],rgb:number[]=[],strakes:number[]=[],ink=new T.Color()
  function face(a:Point,b:Point,c:Point,d:Point,tint:number,k=1,reverse=false,strake=0){
    ink.setHex(tint).multiplyScalar(k)
    for(const v of reverse?[a,c,b,a,d,c]:[a,b,c,a,c,d]){
      strakes.push(strake)
      pos.push(...v)
      rgb.push(ink.r,ink.g,ink.b)
    }
  }
  function triangle(a:Point,b:Point,c:Point,tint:number,reverse:boolean){
    ink.setHex(tint)
    for(const v of reverse?[a,c,b]:[a,b,c]){
      strakes.push(0)
      pos.push(...v)
      rgb.push(ink.r,ink.g,ink.b)
    }
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.computeVertexNormals()
    return g
  }
  return {face,triangle,geometry,strakes}
}

export function carrierHull(){
  const {face,triangle,geometry,strakes}=plates()
  const keel=0x532f2a,primer=0x914832,boot=0x342e28,navy=0x204151
  const chalk=0xe1e1d8,drain=0xabb1a8,lip=0xb07546
  // Sharp knuckles at the rubbing strake and gutter. Rounded shoulders
  // longitudinally, with less variation in the paint than the wet boot.
  const bands=[keel,primer,primer,boot,navy,navy,navy,navy,lip,chalk,chalk,chalk,chalk,drain,chalk,0x87928b]
  const outlines:Array<Array<[number,number]>>=[]
  for(const [z,b,w,roof] of stations){
    const lift=Math.max(0,(-z-62)/29)**2
    const lower=10.88+1.6*lift
    outlines.push([
      [0,-3.26],[b*.79,-3.1],[b*.968,-1.42],[b,.31],[b,.68],
      [b+.021,1.7],[b*.52+w*.48,5.31],[w,lower-.62],[w+.02,lower],
      [w+.03,lower+.41],[roof,15],[roof,19.8],[roof,24.6],[roof,27.74],
      [roof+.02,27.98],[roof+.02,28.66],[0,28.66]
    ])
  }
  for(let i=0;i<stations.length;i++){
    const z=stations[i][0],cross=outlines[i]
    for(let j=0;j<bands.length;j++){
      const vertex=(i:number,j:number,side:number):Point=>[outlines[i][j][0]*side,outlines[i][j][1],stations[i][0]]
      if(i+1<stations.length){
        for(const side of [-1,1]){
          face(vertex(i,j,side),vertex(i,j+1,side),vertex(i+1,j+1,side),
            vertex(i+1,j,side),bands[j],.98+.02*Math.sin(j*8.4+i*.24),side<0,side*(j+1))
        }
      }
      if((i===0||i===stations.length-1)&&j>0&&j<cross.length-2){
        face(vertex(i,j,-1),vertex(i,j,1),vertex(i,j+1,1),vertex(i,j+1,-1),bands[j],.95,z<0)
      }
    }
    if(i===0||i===stations.length-1){
      // The tank top is flat. Only the keel needs a triangular end plate.
      const [width,y]=cross[1]
      triangle([-width,y,z],[width,y,z],[0,cross[0][1],z],keel,z>0)
    }
  }
  const g=geometry()
  const {position:p,normal:n}=g.attributes,uv=new Float32Array(2*p.count)
  // Smooth only along a strake. A seam at the rail, stem and transom
  // should not smear their normals into the topsides or the roof.
  const long=new Map<string,T.Vector3>()
  const keys:string[]=[]
  const normal=new T.Vector3()
  for(let j=0;j<p.count;j++){
    // Read the ship's lettering from either side. End caps use a blank
    // span of paint to keep the name off the ramp and the stem.
    const u=strakes[j]?-Math.sign(strakes[j])*p.getZ(j):71+p.getX(j)
    uv[2*j]=(94+u)/188
    uv[2*j+1]=(p.getY(j)+4)/34
    if(!strakes[j])continue
    const key=strakes[j]+','+p.getZ(j)+','+p.getY(j)+','+p.getX(j)
    keys[j]=key
    if(!long.has(key))long.set(key,new T.Vector3())
    long.get(key)!.add(normal.fromBufferAttribute(n,j))
  }
  for(let j=0;j<p.count;j++)if(keys[j]){
    normal.copy(long.get(keys[j])!).normalize()
    n.setXYZ(j,normal.x,normal.y,normal.z)
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  return g
}

// One model and one instance tint per car. The black base includes a
// contact shadow, raising the shoulder and glazing off the concrete.
export function parkedCar(){
  const {face,geometry}=plates()
  const paint=0xf9fbff,glass=0x303b40,rubber=0x1b2326
  for(const s of [-1,1]){
    face([s*.84,.03,-1.93],[s*.84,.31,-1.99],[s*.84,.31,1.99],[s*.84,.03,1.93],rubber,1,s<0)
    face([s*.92,.24,-2.18],[s*.92,.96,-2.12],[s*.92,1.01,2.12],[s*.92,.24,2.18],paint,.81,s<0)
    face([s*.915,.93,-1.52],[s*.69,1.45,-.74],[s*.69,1.45,1.25],[s*.915,1,1.72],glass,1,s<0)
    face([-.92,.24,s*2.18],[.92,.24,s*2.18],[.92,1,s*2.12],[-.92,1,s*2.12],paint,.84,s<0)
    const u=s<0?-1.52:1.72,v=s<0?-.74:1.25
    face([-.92,1,u],[.92,1,u],[.69,1.45,v],[-.69,1.45,v],glass,1,s<0)
    face([-.92,1,s*2.12],[.92,1,s*2.12],[.92,1,u],[-.92,1,u],paint,1,s<0)
  }
  face([-.69,1.45,1.25],[.69,1.45,1.25],[.69,1.45,-.74],[-.69,1.45,-.74],paint)
  return geometry()
}

// Original stencil for a fictional ship. Coordinates are metres on the
// casing. The cap height stays below the louvre band on both sides.
function lettering(u:number,y:number){
  if(y<14||y>24.8||Math.abs(u)>32)return 0
  const x=u-(y-19)*.13,v=y-19
  const ring=Math.hypot(x+12,v)
  if(ring>=2.43&&ring<=3.95&&(x< -12||Math.abs(v)>1.48))return 1
  if(Math.abs(x+5.47)<.84&&Math.abs(v)<3.91)return 1
  if(v>=4.32&&v<=5.74&&Math.abs(x+5.89-(v-4.32)*1.27)<.86)return 1
  if(x>=-2.06&&x<=4.58&&Math.abs(v)<=3.91&&
    (x<-.48||Math.abs(v)>=2.52||Math.abs(v)<.66&&x<3.65))return 1
  const dx=(x-10.16)/1.31
  const band=(offset:number)=>Math.abs(Math.hypot(dx,v-offset)-1.94)<.72
  if(v>=0?band(1.94)&&(dx<0||v>=2.38):band(-1.94)&&(dx>0||v<=-2.38))return 1
  if(Math.abs(v)<.68&&Math.abs(dx)<.84)return 1
  // Underline and sea stripes near the shoulder, in oxide red.
  if(Math.abs(x+.75)<14.27&&v> -4.98&&v< -4.53)return 2
  if(Math.abs(x)>19&&Math.abs(x)<28-.53*Math.abs(v)&&
    Math.abs(v)<2.29&&Math.abs(v-1.64*Math.round(v/1.64))<.39)return 2
  return 0
}

// Linear reflectance multiplier. A single strip spans 188 m, attached
// to the hull so neither the static grime nor the seams move with waves.
// Port and starboard share the same material, independent of the yard.
export function hullCoating(){
  const w=1024,h=192,pixels=new Uint8ClampedArray(w*h*4)
  const seam=(a:number,b:number)=>Math.abs(a/b-Math.round(a/b))*b
  for(let i=0;i<w;i++){
    const z=(i+.5)*188/w-94
    const rust=Math.max(0,(noise(z*2.3,1)-.61)*2.46)
    const light=noise(z*.112,4)*.073
    const hinge=Math.max(0,1-seam(z-1,9.3)*3.68)
    for(let j=0;j<h;j++){
      const y=(j+.5)*34/h-4,k=4*(i+w*j)
      const fleck=noise(z*3,y*3),panel=noise(z*.45,y*.34)
      const band=seam(y-1.4,2.68)
      const dirt=rust*Math.max(0,1-Math.abs(y-25.36)*.095)*(.27+.73*panel)
      const lower=1-T.MathUtils.smoothstep(y+.21*fleck,.37,2.5)
      const joint=(.041+.04*panel)*(Math.max(0,1-6*band)+hinge)
      const tone=.819+light+.076*panel+.047*fleck-joint-.28*lower
      pixels[k]=255*(tone-.13*dirt)
      pixels[k+1]=255*(tone-.31*dirt+.018*lower)
      pixels[k+2]=255*(tone-.44*dirt-.054*lower)
      const ink=lettering(z,y)
      if(ink){
        const wear=tone*(.91+.09*fleck)
        pixels[k]=(ink===1?6:159)*wear
        pixels[k+1]=(ink===1?21:34)*wear
        pixels[k+2]=(ink===1?34:12)*wear
      }
      pixels[k+3]=255
    }
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
