import {canopy,curtain} from './monterreal-trace.ts'

// Monterreal, Baiona. Anchors traced in the 16 m/px PNOA atlas, heights
// sampled from the game MDT. Walls, roofs and crowns follow the 2023 photograph
// and the LiDAR relief of the Xunta. Elevations are scenic, not a survey.
type Ground=(x:number,z:number)=>number
type Kind='ashlar'|'hip'|'balcony'|'tree'|'rock'|'pane'
type Site={
  put:(color:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind)=>void
}
type Area=(x:number,z:number,angle:number)=>Site
const atlas=(u:number,v:number)=>({x:-22016+u*16,z:-14848+v*16})
export const parador=atlas(746,1751)
export const rampart=curtain.map(([x,z,top])=>({x,z,top}))

// Applied to the existing terrain triangles, including their wet edge.
// Weight fades out before the wooded hill and the club on the east.
// Ribeira, Frades and Barbeira, as strips of dry sand on the photograph.
const strands=[[-9908,13305,-9934,13447,17],[-10176,13478,-10196,13536,30],[-9926,13562,-9986,13648,23]]
export function monterrealSand(x:number,z:number,y:number){
  if(y>6||y< -3||x< -10240||x> -9880||z<13280||z>13680)return 0
  let inside=0
  for(const [ax,az,bx,bz,r] of strands){
    const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
    inside=Math.max(inside,Math.min(1,(r+5-Math.hypot(ax+t*dx-x,az+t*dz-z))/9))
  }
  return Math.max(0,inside)*Math.min(1,(6-y)/3)
}

const granite=0xede8dc,slate=0x817970,lintel=0xbcb5a7,dark=0x343d3e
export function buildMonterreal(area:Area,height:Ground){
  hotel(area,height)
  landscape(area,height)
}

// Roof plans of the 2023 photograph: centre, length, width, axis from the
// x axis (1 along the ridge of the hill, 2 across it) and eaves height.
const ridge=Math.atan2(143,114)
const wings=[
  [556,466,64,14,1,9.6],[509,457,64,13,1,9.6],[529,431,38,10,2,8.4],[490,442,15,14,1,7.6],
  [540,500,38,13,1,7.8],[586,501,40,15,1,9.6],[599,519,34,11,2,10.4],[562,520,32,12,2,7.8],
  [552,540,68,13,1,7.6],[591,561,56,16,1,7.6],[560,615,66,7,3,3.6],[579,587,40,6,3,3],
  [756,546,29,17,4,5.4],[699,580,22,17,4,5.2]
]
function hotel(area:Area,height:Ground){
  for(const [i,[px,pz,length,width,axis,eaves]] of wings.entries()){
    const x=px-10624,z=pz+12640
    const angle=axis===1?ridge:axis===2?ridge-Math.PI/2:axis===3?.64:-.15
    const c=Math.cos(angle),s=Math.sin(angle)
    // One floor level for the whole Parador, on the levelled hilltop.
    const site=area(x,z,-angle),{put}=site
    let low=Infinity,high=-Infinity
    for(const u of [-.5,0,.5])for(const v of [-.5,.5]){
      const y=height(x+c*u*length-s*v*width,z+s*u*length+c*v*width)
      low=Math.min(low,y);high=Math.max(high,y)
    }
    const base=i<10?Math.max(high,height(parador.x,parador.z))+.2:high+.2,top=base+eaves
    const shed=axis===3
    put(shed?0xcfc6b4:0xe4dccb,0,(top+low-1)/2,0,length,top-low+1,width)
    put(i%3?0xb06f52:0xa8654b,0,top,0,length+1.1,Math.min(4,width*.24),width+1.3,'hip')
    put(lintel,0,top-.22,0,length+.5,.44,width+.55)
    if(shed){
      for(let u=-length/2+2;u<length/2;u+=3.4)for(const side of [-1,1])put(dark,u,base+1.5,side*(width/2+.03),2.2,2.5,.08,'pane')
      continue
    }
    // Granite plinth, quoins and rows of framed windows on every storey.
    put(granite,0,(low-1+base+1)/2,0,length+.24,base-low+2,width+.24,'ashlar')
    const floors=Math.max(1,Math.round(eaves/3.1)),n=Math.max(2,Math.round(length/4.2)),rise=eaves/floors
    for(const side of [-1,1]){
      for(const end of [-1,1])put(granite,end*(length/2-.45),(base+top)/2,side*(width/2-.4),1.05,eaves,1,'ashlar')
      for(let k=0;k<floors;k++)for(let j=0;j<n;j++){
        const u=length*((j+.5)/n-.5),y=base+rise*(k+.52)
        put(slate,u,y,side*(width/2+.05),1.75,2.1,.16,'balcony')
        put(dark,u,y,side*(width/2+.14),1.25,1.68,.06,'pane')
      }
    }
    for(const end of [-1,1])for(let k=0;k<floors;k++)for(const v of [-.24,.24])
      put(dark,end*(length/2+.05),base+rise*(k+.52),v*width,.1,1.68,1.25,'pane')
    if(i<10)for(const end of [-1,1])put(lintel,length*end*.29,top+2.4,0,1.5,3.4,1.2)
  }
}

function roofed(x:number,z:number){
  return wings.some(([px,pz,length,width,axis])=>{
    const a=axis===1?ridge:axis===2?ridge-Math.PI/2:axis===3?.64:-.15,dx=x+10624-px,dz=z-12640-pz
    const u=dx*Math.cos(a)+dz*Math.sin(a),v=dz*Math.cos(a)-dx*Math.sin(a)
    return Math.abs(u)<length/2+2.5&&Math.abs(v)<width/2+2.5
  })
}

function landscape(area:Area,height:Ground){
  const {put}=area(0,0,0)
  // Each crown of the LiDAR flight, with its class of height.
  for(const [i,[x,z,tall]] of canopy.entries()){
    const y=height(x,z)
    if(!(y>1.6)||roofed(x,z))continue
    const h=Math.min(17,tall*(.82+.09*(i*7%5))),w=Math.max(6.4,h*(.62+.07*(i*3%4)))
    const crown=h*(tall>15?.62:.8)
    if(tall>10)put(0x615448,x,y+h*.3,z,.46,h*.66,.46,'balcony')
    put([0x9fb093,0xb2b795,0xa3ab8c,0x93a78f][i%4],x,y+h-crown/2,z,w,crown,w,'tree')
  }
}
