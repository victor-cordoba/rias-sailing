// Monterreal, Baiona. Anchors traced in the 16 m/px PNOA atlas, heights
// sampled from the game MDT. Walls, elevations, towers, roof plan, groves
// and beaches are scenic reconstructions, not a measured heritage survey.
type Ground=(x:number,z:number)=>number
type Kind='ashlar'|'hip'|'balcony'|'tree'|'rock'|'pane'
type Site={
  put:(color:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind)=>void
}
type Area=(x:number,z:number,angle:number)=>Site
const atlas=(u:number,v:number)=>({x:-22016+u*16,z:-14848+v*16})
export const parador=atlas(746,1751)
export const rampart=[
  [738.2,1736.2,24],[741.5,1736.6,25],[744.3,1738.5,25],[747.4,1742,25],
  [748.6,1746,29],[751,1748.35,27],[756.3,1749.6,21],[760.3,1749.9,21],
  [761.9,1751.4,21],[761.1,1754,25],[758.4,1755.5,25],[754.8,1756.2,25],
  [751.8,1758.9,27],[751.6,1763.6,27],[751.9,1767.4,25],[749.7,1769.8,25],
  [749.9,1772,23],[746.5,1771,23],[743.9,1771.3,21],[741.5,1769,21],
  [739.45,1766.6,21],[740.1,1764.4,21],[739.8,1758.3,21],[740.7,1754,21],
  [740.1,1751.1,17],[740.7,1748.6,17],[736.7,1745,17],[735.8,1742,17],
  [736.9,1738.6,20]
].map(([u,v,top])=>({...atlas(u,v),top}))

// Applied to the existing terrain triangles, including their wet edge.
// Weight fades out before the wooded hill and the club on the east.
export function monterrealSand(x:number,z:number,y:number){
  if(y>6||y< -3||x< -10340||x> -9870||z<13260||z>13630)return 0
  const u=(x+22016)/16,v=(z+14848)/16
  const a=Math.hypot((u-736.8)/3.2,(v-1771.9)/3.25)
  const b=Math.hypot((u-755.15)/2.52,(v-1763.6)/5.3)
  const c=Math.hypot((u-756.7)/3.61,(v-1774.4)/2.88)
  return Math.min(1,Math.max(0,(1.19-Math.min(a,b,c))*2.1))*Math.min(1,(6-y)/3)
}

const granite=0xede8dc,slate=0x817970,lintel=0xbcb5a7,dark=0x343d3e
export function buildMonterreal(area:Area,height:Ground){
  // Clockwise edge, with its exposed stone face towards negative local V.
  rampart.forEach((p,i)=>{
    const q=rampart[(i+1)%rampart.length],dx=q.x-p.x,dz=q.z-p.z
    const span=Math.hypot(dx,dz),count=Math.ceil(span/10),width=span/count
    const {put}=area(p.x,p.z,Math.atan2(-dz,dx))
    for(let k=0;k<count;k++){
      const t=(k+.5)/count,u=t*span,top=p.top+(q.top-p.top)*t
      const foot=height(p.x+dx*t,p.z+dz*t)-3.6
      const tone=[0xd9d7cc,0xdddacc,0xe6e2d9,0xd2cfc6][(i*3+k)%4]
      put(tone,u,(foot+top)/2,0,width+.07,top-foot,4.8,'ashlar')
      put(0xc4c1b6,u,foot+3.03,-.41,width+.13,6.06,5.56,'ashlar')
      put(lintel,u,top-.31,-.26,width+.13,.64,5.72)
      if((i+k)%3===1)put(dark,u,top-2.02,-2.44,.47,.94,.11,'balcony')
    }
    // Projecting returns cover the joint of the two curtains.
    const foot=height(p.x,p.z)-4
    put(granite,0,(p.top+foot)/2,0,6,p.top-foot,6,'ashlar')
    put(lintel,0,p.top+.14,0,6.5,.38,6.5)
  })

  // Prince, Tenaza and the taller land gate. Layout and crowns approximate.
  for(const index of [0,8,16]){
    const p=rampart[index],square=index===16
    const top=p.top+(square?11:6.4),foot=height(p.x,p.z)-5,r=index===8?9.8:7.4
    for(let i=0;i<(square?1:4);i++){
      const {put}=area(p.x,p.z,.23+i*Math.PI/4)
      const width=square?r*2:r*.84
      put(granite,0,(top+foot)/2,0,width,top-foot,2*r,'ashlar')
      put(slate,0,top-1.47,0,width+.32,.38,2*r+.49)
      put(lintel,0,top-.43,0,width+.6,.84,2*r+1.03)
      for(const side of [-1,1]){
        put(dark,0,top-3.45,side*(r+.04),.71,1.44,.12)
        if(!square)for(const s of [-1,1])put(granite,s*r*.22,top+.47,side*r,1.41,1.11,.89,'balcony')
      }
      if(square){
        put(0x925640,0,top,0,15.94,3.7,15.94,'hip')
        put(lintel,0,top+4,0,3.3,4.02,3.3)
        put(dark,0,top+4.52,0,3.4,1.67,3.4)
        put(0x834c38,0,top+6,0,4.08,1.78,4.08,'hip')
      }
    }
  }
  hotel(area,height)
  landscape(area,height)
}

function hotel(area:Area,height:Ground){
  const angle=-.44,c=Math.cos(angle),s=Math.sin(angle)
  // Two galleries and two wings around a sunken courtyard. The granite
  // basement extends through the steeper hillside under the seaward corner.
  const base=height(parador.x,parador.z)+2.2
  for(let i=0;i<4;i++){
    const side=i%2?1:-1,u=i<2?0:side*29,v=i<2?side*22:0
    const x=parador.x+c*u+s*v,z=parador.z-s*u+c*v
    const {put}=area(x,z,angle+(i<2?0:Math.PI/2))
    const width=i<2?73:33,top=base+(i<2?10.71:11.46),n=i<2?17:8
    const lower=base-.12
    put(0xdfd7c3,0,(top+lower)/2,0,width,top-lower,14.05)
    put(0x99604a,0,top,0,width+.92,3.1,15.39,'hip')
    put(lintel,0,top-.37,0,width+.57,.65,14.88)
    for(let j=0;j<n;j++){
      const a=width*((j+.5)/n-.5)
      put(granite,a,base-9.51,0,width/n,19.1,14.36,'ashlar')
      for(let k=0;k<3;k++){
        const y=base+1.91+k*3.18
        put(slate,a,y,side*7.09,1.86,2.34,.23,'balcony')
        put(dark,a,y,side*7.22,1.45,2.01,.08,'pane')
      }
    }
    for(const end of [-1,1]){
      if(i<2)for(let k=0;k<3;k++)for(const z of [-3.4,0,3.4]){
        put(dark,end*(width/2+.04),base+1.91+k*3.18,z,.12,1.99,1.43,'pane')
      }
      const a=width*end*.31
      put(lintel,a,top+2.61,0,1.87,5.38,1.82)
      put(slate,a,top+5.28,0,2.32,.34,2.35)
    }
  }
  const tower=area(parador.x+34,parador.z-9,angle)
  tower.put(granite,0,base+2,0,13.9,25.6,13.9,'ashlar')
  tower.put(lintel,0,base+14.51,0,14.72,.66,14.72)
  tower.put(0x8d513d,0,base+14.83,0,15.31,3.74,15.31,'hip')
  for(let j=-1;j<=1;j++){
    tower.put(dark,j*3.52,base+12.16,0,1.68,2.3,14.1)
    tower.put(dark,0,base+12.16,j*3.52,14.1,2.3,1.68)
  }
}

function landscape(area:Area,height:Ground){
  // Local sequence keeps the port generator and other towns unchanged.
  let seed=1973
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const {put}=area(0,0,0)
  // Pine groups in the dark bands of the atlas. Preserve the Parador,
  // granite curtains, crest paths and the marina access below the east wall.
  for(const [u,v,rx,rz,count] of [[742,1741,4.6,5,91],[747,1745,4.7,5,104],
    [754,1752,7.3,4,151],[747,1761,5.2,7.2,195],[744,1766,4.5,3.1,61]]){
    for(let j=0;j<count;j++){
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd()),{x,z}=atlas(u+rx*r*Math.cos(a),v+rz*r*Math.sin(a))
      const y=height(x,z)
      if(y<12||Math.hypot(x-parador.x,z-parador.z)<60)continue
      if(rampart.some((p,i)=>{
        const q=rampart[(i+1)%rampart.length],dx=q.x-p.x,dz=q.z-p.z
        const t=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz)))
        return (p.x+t*dx-x)**2+(p.z+t*dz-z)**2<110
      }))continue
      const h=5.6+rnd()*(Math.abs(z-parador.z)<83?4.1:7.8),w=h*(.86+.68*rnd())
      put(0x615448,x,y+.23*h,z,.41,h*.92,.41,'balcony')
      put([0xc4d3c1,0xd7d4bd,0xc3ccac,0xaebeb2][j%4],x,y+.71*h,z,w,h*.91,w,'tree')
    }
  }
  // Weathered granite at the western and northern edges. Keep the visible
  // perimeter above the maximum manual tide to avoid uncharted obstacles.
  for(let i=0;i<860;i++){
    const {x,z}=atlas(731+24*rnd(),1731+39*rnd()),y=height(x,z)
    if(y<=1.2||y>8.4||(x> -10108&&z>13055)||monterrealSand(x,z,y)>.08)continue
    const w=5.4+12.4*rnd(),d=4.6+7.1*rnd()
    const r=Math.max(w,d)*.6
    let dry=true
    for(let n=0;n<8;n++){
      const turn=Math.PI*n/4
      if(height(x+r*Math.cos(turn),z+r*Math.sin(turn))<=1.2){dry=false;break}
    }
    if(!dry)continue
    area(x,z,rnd()*Math.PI).put([0x958a75,0x7b7567,0x827d72,0x69655e][i%4],0,y+.42,0,w,w*.53,d,'rock')
  }
}
