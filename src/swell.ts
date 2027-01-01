import {windSea} from './wind-sea.ts'
import {galicia} from './world.ts'

type Land=(x:number,z:number)=>number
// Extent of the shelter grid, also sampled by the sea shader.
export const shelterGrid={west:-38400,north:-68096,step:64,cols:569,rows:1209}
const {west,north,step,cols,rows}=shelterGrid
// Where the swell has died out: short of Vigo, further in up the two rías
// of the north, whose mouths lie more to the east.
// That of Muros and Noia opens further out, and Noia lies in still water.
const inner=(z:number)=>-8192+6144*smooth((-7000-z)/4000)-15000*smooth((-50000-z)/4000)
const tau=2*Math.PI
const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v)

// Deep water dispersion, in world coordinates. Both hull and breakers
// query these phases. Only the coarse ocean grid filters short waves.
const w=tau/7.6,w2=tau/5.3,k=w*w/9.81,k2=w2*w2/9.81
export const swells=[
  {kx:k,kz:0,omega:w,amplitude:.38},
  {kx:k2*.96,kz:k2*.28,omega:w2,amplitude:.115}
] as const
// How much of the nominal swell is running. Real weather raises or lowers
// it; hull, mesh and shader all read the same share. 1 is the game's own sea.
export const nominalSwell=1.1
let share=1
export const swellShare=()=>share
export function setSwellShare(next:number){share=Math.min(2.5,Math.max(.25,next))}
export const swellFade=(train:number,size:number)=>train?smooth((21-size)/11):smooth((44-size)/24)
export function atlantic(x:number,z:number,t:number,size=0){
  return swells[0].amplitude*swellFade(0,size)*Math.sin(k*x-w*t)+
    swells[1].amplitude*swellFade(1,size)*Math.sin(k2*(.96*x+.28*z)-w2*t)
}

// Simulated Atlantic swell travelling east. March energy downwind on a
// 64 m grid. A land cell blocks it and adjacent open rays spread some of
// their energy sideways. This is a visual shelter model, not diffraction,
// bathymetry, a measured sea state or a navigational assessment.
export function islandSea(height:Land){
  const energy=new Float32Array(rows*cols)
  // Other seas have only the waves that their own wind raises.
  if(galicia)for(let i=0;i<cols;i++){
    const x=west+i*step
    for(let j=0;j<rows;j++){
      const k=i+j*cols,z=north+j*step
      if(height(x,z)>0||height(x-step/2,z)>0)continue
      energy[k]=!i||!j||j===rows-1?1:energy[k-1]*.8+
        (energy[k-1-cols]+energy[k-1+cols])*.1
    }
  }
  function exposure(x:number,z:number){
    const a=Math.max(0,(x-west)/step),b=(z-north)/step
    if(a>=cols-1||b<=0||b>=rows-1)return 0
    const i=Math.floor(a),j=Math.floor(b),k=i+j*cols,u=a-i,v=b-j
    const power=(1-v)*((1-u)*energy[k]+u*energy[k+1])+
      v*((1-u)*energy[k+cols]+u*energy[k+cols+1])
    // Blend to the existing short waves inside the ría and outside
    // the measured sector. Never create a wave discontinuity at a tile.
    const blend=smooth(Math.min(b,rows-1-b)/24)*smooth((inner(z)-x)/3840)
    return blend*Math.sqrt(power)
  }
  let direction=15,localSea=windSea(direction)
  function setWind(from:number){
    if(direction===from)return
    direction=from
    localSea=windSea(from)
  }
  function surface(x:number,z:number,t:number,chop=1,size=0){
    const local=localSea(x,z,t,chop,size)
    const e=exposure(x,z)
    if(e===0)return local
    return local+e*share*atlantic(x,z,t,size)
  }
  return {surface,exposure,setWind,get direction(){return direction}}
}
