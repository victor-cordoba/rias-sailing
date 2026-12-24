// Trazos comunes de los diseños del spinnaker. Todo en metros.
export type Brush=CanvasRenderingContext2D
export type Point=[number,number]

export const flood=(c:Brush,colour:string)=>{c.fillStyle=colour;c.fillRect(-5,-1,10,12)}
export const disc=(c:Brush,x:number,y:number,r:number,colour:string)=>{c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
/** Below a line of swell. */
export function swell(c:Brush,y:number,colour:string,high=.12,phase=0,long=1){
  c.fillStyle=colour
  c.beginPath();c.moveTo(-5,11)
  for(let x=-5;x<=5.01;x+=.1)c.lineTo(x,y+high*Math.sin(x*3.2/long+phase)+high*.45*Math.sin(x*7.1/long+1+phase))
  c.lineTo(5,11);c.fill()
}
/** A closed smooth outline through its points. */
export function outline(c:Brush,points:Point[],colour:string){
  const n=points.length,mid=(i:number):Point=>{const a=points[i%n],b=points[(i+1)%n];return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
  c.fillStyle=colour
  c.beginPath();c.moveTo(...mid(0))
  for(let i=1;i<=n;i++)c.quadraticCurveTo(...points[i%n],...mid(i))
  c.fill()
}
/** An open line that winds out from a point. */
export function spiral(c:Brush,x:number,y:number,r:number,turns:number,start:number,colour:string,wide:number){
  c.strokeStyle=colour;c.lineWidth=wide;c.lineCap='round'
  c.beginPath()
  const steps=Math.ceil(28*Math.abs(turns))
  for(let i=0;i<=steps;i++){
    const t=i/steps,a=start+turns*2*Math.PI*t
    c.lineTo(x+Math.cos(a)*r*t,y+Math.sin(a)*r*t)
  }
  c.stroke()
}
export function polygon(c:Brush,points:Point[],colour:string){
  c.fillStyle=colour
  c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill()
}
