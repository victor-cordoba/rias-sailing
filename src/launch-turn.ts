// Coordenadas del dedo en la pantalla relativas al eje. El buje del
// dibujo tiene radio 20 en un diámetro de 160. Se usa también al timón.
export type Grip={x:number,y:number}
export function wheelStep(a:Grip,b:Grip,radius:number){
  const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy
  if(!len2)return 0
  // El navegador puede agrupar varios movimientos en uno. Comprobar
  // la cuerda entera evita dar media vuelta al deslizar por el eje.
  const t=Math.max(0,Math.min(1,-(a.x*dx+a.y*dy)/len2))
  const x=a.x+t*dx,y=a.y+t*dy
  if(x*x+y*y<radius*radius)return 0
  // Ángulo corto con signo, positivo al girar a estribor (Y crece hacia abajo).
  return Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y)
}
