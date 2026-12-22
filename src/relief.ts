import type {Grid} from './height-field.ts'

// Broad relief shading, not an additional elevation layer. Use unmodified
// ground samples (never the below-water skirts). Three spatial scales keep
// narrow gullies distinct from long ridge lines at several kilometres.
export function reliefShade({land:h,step,width:w,rows}:Pick<Grid,'width'|'rows'|'step'|'land'>){
  const bytes=new Uint8Array(w*rows).fill(255)
  const sat=(v:number)=>v<0?0:v>1?1:v
  const bend=(i:number,n:number)=>(h[i+n]+h[i-n]+h[i+n*w]+h[i-n*w]-4*h[i])/(4*n*step)
  for(let j=15;j<rows-15;j++)for(let x=15;x<w-15;x++){
    const k=j*w+x,y=h[k]
    if(y<=5)continue
    const b=.42*bend(k,2)+.37*bend(k,6)+.21*bend(k,15)
    const slope=Math.hypot(h[k+2]-h[k-2],h[k+2*w]-h[k-2*w])/(4*step)
    const shadow=sat(.21*sat((slope-.035)/.23)+.34*sat(b*9)-.105*sat(-b*10))
    bytes[k]=Math.round(255*(1-shadow*sat((y-5)/14)))
  }
  return bytes
}
