import type {Grid} from './height-field.ts'

type Point={x:number,y:number,z:number}
type Box={min:Point,max:Point}
export type Hidden=(box:Box,dy:number)=>boolean

// From the Atlantic looking inland, a column of the fine mesh can hide
// entire batches of port scenery. Only reject geometry if a continuous
// barrier covers the full projected box. Never use this for navigation.
export function ridgeScreen(grid:Grid,eye:Point):Hidden|undefined {
  const {x0,z0,width,rows,step,surface}=grid
  const x=(eye.x-x0)/step,z=(eye.z-z0)/step
  if(step!==8||eye.y<.5||!Number.isFinite(x+z+eye.y))return

  // Start over a full cell of open water beyond the near clipping plane.
  // Outside the replacement patch the visible triangles may be coarser.
  const col=Math.floor(x),row=Math.floor(z)
  if(col<1||row<1||col+2>=width||row+2>=rows)return
  for(let i=col-1;i<=col+2;i++)for(let j=row-1;j<=row+2;j++){
    if(surface[i+j*width]>0)return
  }

  return ({min,max},dy)=>{
    const near=min.x-eye.x,far=max.x-eye.x
    if(near<3000||far<near||min.y>max.y||min.z>max.z)return false
    // Tangents in the XZ plane. The extremes come from the four corners.
    const a=min.z-eye.z,b=max.z-eye.z
    const low=Math.min(a/near,a/far),high=Math.max(b/near,b/far)
    const roof=Math.max(0,(max.y+dy-eye.y)/near)
    const foot=Math.min(0,(min.y+dy-eye.y)/near)
    const last=Math.min(width-2,col+96)
    for(let i=col+2;i<=last;i++){
      const d=x0+i*step-eye.x
      if(eye.y+d*foot<.1)break
      const first=Math.floor(z+d*low/step),end=Math.ceil(z+d*high/step)
      if(first<1||end>=rows-1||first>end)break
      const limit=eye.y+d*roof+1
      // Height is linear between consecutive vertices on this edge.
      // The whole ray bundle must enter the solid side of a land triangle.
      let j=first
      while(j<=end&&surface[j*width+i]>limit)j++
      if(j>end)return true
    }
    return false
  }
}
