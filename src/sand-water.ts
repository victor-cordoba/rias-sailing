// Scenic tint only. Tie it to the eastern edge of Rodas, never to the
// observer's position or an invented sounding.
export function sandWater(edges:number[]){
  const end=edges.length-1
  function smooth(x:number){
    const t=Math.min(1,Math.max(0,x))
    return t*t*(3-2*t)
  }
  return (x:number,z:number)=>{
    if(x< -14500||x> -13100||z<1910||z>2910)return 0
    const i=(z-2010)/4
    const where=Math.min(end,Math.max(0,i))
    const k=Math.min(end-1,Math.floor(where)),f=where-k
    const east=x-((1-f)*edges[k]+f*edges[k+1])
    if(east<0)return 0
    const ends=smooth((Math.min(i,end-i)+25)/49)
    const band=640+92*Math.sin(z*.013)+32*Math.cos(z*.023)
    return ends*(1-smooth(east/band))
  }
}
