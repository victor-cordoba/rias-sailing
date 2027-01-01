import {Color} from 'three/webgpu'

// Tres miradores y cuatro terrazas del frente granate. Se construyen con
// la propia casa de la tesela, incluso al volver desde otra orilla. Las
// cotas verticales van en plantas y los salientes, en metros.
type Vertex=(p:number[],n:number[],tint:number[],u:number,v:number)=>number
type Wall={
  origin:number[],normal:number[],length:number,low:number,ground:number,storey:number,
  lead:number,paint:number[],push:Vertex,idx:number[]
}

// El canal 20 es el acabado mate de las piezas de azotea de homesGeometry.
function flat(hex:number){
  const tint=new Color(hex).toArray().map(v=>Math.round(255*v))
  return [...tint,20]
}
const zinc=flat(0x939aa0),frame=flat(0x2e524e),rail=flat(0x546568),glass=flat(0xa2b3b7)
const reveal=flat(0x793640),shade=flat(0x592f37),render=flat(0x98424b)

export function salgueironWall(pattern:number,side:number,wall:Wall){
  const first=pattern===2
  if(side!==3&&!(first&&side===0))return false
  const {origin,normal,length,low,ground,storey,lead,paint,push,idx}=wall
  const [nx,,nz]=normal
  const at=(u:number,y:number,d:number)=>
    [origin[0]-nz*u+nx*d,ground+y*storey,origin[1]+nx*u+nz*d]
  const pair=(k:number)=>idx.push(k,k+2,k+1,k,k+3,k+2)

  // De izquierda a derecha según el anillo de la manzana. La normal sale
  // de cada quiebro, también en los laterales de los huecos.
  function panel(a:number,b:number,y:number,top:number,d:number,tint:number[],end=d,
    u0=lead,u1=u0+1,v0=y,v1=top){
    const along=b-a,out=end-d,len=Math.hypot(along,out)
    const n=[(nx*along+nz*out)/len,0,(nz*along-nx*out)/len]
    const k=push(at(a,y,d),n,tint,u0,v0)
    push(at(b,y,end),n,tint,u1,v0)
    push(at(b,top,end),n,tint,u1,v1)
    push(at(a,top,d),n,tint,u0,v1)
    pair(k)
  }
  function shelf(a:number,b:number,y:number,d:number,end:number,tint:number[]){
    const n=[0,Math.sign(d-end),0]
    const k=push(at(a,y,d),n,tint,0,0)
    push(at(b,y,d),n,tint,1,0)
    push(at(b,y,end),n,tint,1,1)
    push(at(a,y,end),n,tint,0,1)
    pair(k)
  }
  const foot=(low-ground)/storey
  if(first&&side===3){
    // La última crujía se abre por encima de la cuarta planta. El muro
    // del fondo queda 1,14 m detrás de las barandillas.
    const a=length*.75,b=length-.39,back=-1.14
    // Se ven las dos columnas de ventanas entre el balcón y el mirador.
    // El patrón automático deja ciega una de ellas al usar el tercer vano.
    panel(0,length/2,foot,8,0,paint,0,lead,lead+2)
    panel(length/2,a,foot,8,0,paint)
    panel(a,length,foot,4,0,paint,0,lead+1)
    panel(b,length,4,8,0,render)
    panel(a,b,7.88,8,0,render)
    panel(a,a,4,7.88,0,reveal,back)
    panel(b,b,4,7.88,back,reveal,0)
    const rear=[...paint.slice(0,3).map(v=>Math.round(v*.48)),255]
    panel(a,b,4,7.88,back,rear,back,lead+1)
    for(let i=4;i<8;i++){
      shelf(a,b,i,0,back,reveal)
      shelf(a,b,i+.88,back,0,shade)
      if(i<7)panel(a,b,i+.88,i+1,0,render)
      panel(a,b,i+.025,i+.35,-.07,glass)
      panel(a,b,i+.34,i+.37,-.05,rail)
      panel((a+b)/2-.025,(a+b)/2+.025,i,i+.36,-.04,rail)
    }
    // Toldo recogido sobre el balcón inferior.
    shelf(a,b,4.84,.25,0,frame)
    shelf(a,b,4.84,0,.25,rail)
    panel(a,b,4.78,4.84,.25,frame)
    for(let i=0;i<7;i++){
      const u=a+(b-a)*i/7
      panel(u,u+.15,4.78,4.84,.266,glass)
    }
  }else if(first){
    panel(0,length*.4,foot,8,0,paint,0,lead,lead+2)
    panel(length*.4,length*.8,foot,8,0,paint,0,lead,lead+2)
    panel(length*.8,length,foot,8,0,paint)
  }else{
    panel(0,length,foot,8,0,paint,0,lead+2,lead+6)
  }

  // Carpintería verde y antepecho de chapa. Cada paño aprovecha el cristal
  // del vano de su planta, con su reflejo del cielo y su luz de noche.
  // El hastial sureste linda con una cubierta de teja hasta la sexta planta.
  const start=side===0?6:4,bottom=start-.16
  const a=side===0 ? .38 : first ? .09 : 7.08
  const b=a+(first?2.07:2.46),d=side===0 ? .48 : .36
  panel(a,a,bottom,8,0,zinc,d)
  panel(b,b,bottom,8,d,zinc,0)
  panel(a,b,bottom,8,d,zinc)
  shelf(a,b,bottom,0,d,rail)
  shelf(a,b,8,d,0,zinc)
  for(let i=start;i<8;i++){
    panel(a,b,i+.12,i+.82,d+.016,frame)
    panel(a+.08,b-.08,i+.18,i+.76,d+.036,paint,d+.036,lead+.39,lead+.61,i+.36,i+.69)
    panel((a+b)/2-.033,(a+b)/2+.033,i+.14,i+.79,d+.056,frame)
    if(i===4||!first)panel(a,b,i+.56,i+.59,d+.056,frame)
  }
  return true
}
