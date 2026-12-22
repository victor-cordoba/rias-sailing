// Working port west of Trasatlánticos. Metres in the game grid.
// PNOA 4-3, 5-3 and 5-4 give plan views, not surveyed elevations,
// operations or the positions of individual vessels and cranes.
export const marketAxis={x:-581,z:733,angle:Math.atan2(660,338)}
export const yards={x:-1575,z:1180,angle:.39}
type Frame=typeof yards
type Point=[number,number,number]

export function fromFrame(f:Frame,u:number,v:number){
  const c=Math.cos(f.angle),s=Math.sin(f.angle)
  return {x:f.x+u*c+v*s,z:f.z-u*s+v*c}
}

export const fishApron={...fromFrame(marketAxis,0,-11.5),angle:marketAxis.angle+.019}
export const canopy={...fromFrame(marketAxis,203,187),angle:marketAxis.angle}
const plots=[
  // Along, inland, width, depth, skew, eaves above slab and roof colour.
  [-191,163,92,37,.14,15,0xc9c6bb],
  [-130,236,91,102,.08,22,0x608a9c],
  [-23,222,76,107,.14,27,0xb7bab5],
  [55,211,44,88,.08,18,0x99665b],
  [110,209,46,117,.09,25,0x889a9c],
  [168,211,48,87,-.01,14,0xafb3b3]
]

export const workshops=plots.map(([u,v,w,d,offset,h,color])=>({
  ...fromFrame(yards,u,v),angle:yards.angle+offset,w,d,h,color
}))
export const marketHalls=Array.from({length:7},(_,i)=>{
  const u=(i-3)*100
  return {...fromFrame(marketAxis,u,-4-u*.011),angle:marketAxis.angle+.36,w:86,d:69,h:[9,11,9,9,11,8,10][i]}
})

function inside(x:number,z:number,f:Frame,x0:number,x1:number,z0:number,z1:number){
  const c=Math.cos(f.angle),s=Math.sin(f.angle),dx=x-f.x,dz=z-f.z
  const u=dx*c-dz*s,v=dx*s+dz*c
  return u>x0&&u<x1&&v>z0&&v<z1
}

// Suppress the seeded houses at the replaced lots, including the access
// lanes. Consume their usual random choices so distant streets stay fixed.
export function inWorkingPort(x:number,z:number){
  if(x>0||x< -2130||z<250||z>1760)return false
  return inside(x,z,marketAxis,-392,392,-90,110)||
    inside(x,z,marketAxis,95,310,143,230)||
    inside(x,z,yards,-251,249,-16,139)||
    workshops.some(f=>inside(x,z,f,-f.w/2-21,f.w/2+21,-f.d/2-21,f.d/2+21))
}

type Site={
  solid:(x:number,z:number,w:number,d:number)=>void
  put:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:'pane'|'balcony'|'fitting'|'gable')=>void
  quay:(x:number,z:number,w:number,d:number,h:number)=>void
  facing:(w:number,edge:number,h:number)=>void
}
type Make=(x:number,z:number,angle:number)=>Site
const roofEdge=0x839192,steel=0x515e61,white=0xd4d3c8,shadow=0x35454a
function panels(p:Site,w:number,d:number,y:number,pitch:number,tone:number){
  const half=d/2,rise=half*Math.tan(pitch)
  // One closed prism per roof. The long eaves and the ridge cap cover
  // the junctions without stepped walls on the short ends.
  p.put(tone,0,y-.13,0,w+.78,rise+.22,d+.74,'gable')
  for(const sign of [-1,1])p.put(roofEdge,0,y-.07,sign*half,w+1,.57,.79)
  p.put(white,0,y+rise,0,w+1,.49,.68)
}

export function buildBerbes(area:Make,crane:(x:number,z:number,a:number,scale:number,offset:number)=>void){
  const on=(f:Frame)=>area(f.x,f.z,f.angle)
  const quay=on(fishApron)
  quay.quay(0,0,736,115,4.08)
  quay.facing(736,-57.5,4.08)
  // Overlap the discs at the vertical face. The narrow ILCA fits
  // between tangent circles before its centre reaches a fender.
  for(let u=-366;u<=366;u+=4)quay.solid(u,-53.42,9,9)
  for(const s of [-1,1]){
    for(let v=-51.5;v<=-43.5;v+=4)quay.solid(s*364,v,9,9)
    const q=fromFrame(fishApron,s*368,0)
    area(q.x,q.z,fishApron.angle-s*Math.PI/2).facing(115,0,4.08)
  }
  for(const [i,hall] of marketHalls.entries()){
    const p=on(hall),{w,d,h}=hall,y=4.24+h
    p.put([0xb4b7b1,0xc8c4b9,0xc1c3ba][i%3],0,y-h/2,0,w,h,d)
    panels(p,w,d,y,.075,i%2?0xbec4be:0xb2b8b4)
    for(const side of [-1,1]){
      const edge=side*d/2
      p.put(shadow,0,6.12,edge,w-1.2,3.64,.24)
      p.put(0x39515b,0,y-1.84,edge,w-.45,1.62,.42,'pane')
      p.put(white,0,8.06,edge+side*2.12,w+.8,.31,5.21)
      for(let j=-4;j<=4;j++){
        const u=j*9.41
        p.put(white,u,6.12,edge+side*3.95,.37,3.8,.37,'balcony')
        p.put(steel,u,y-1.84,edge+side*.31,.23,1.65,.23,'balcony')
        if(j!==4)p.put((i+j)%3?0x7a8684:0x546569,u+4.7,5.95,edge+side*.15,7.9,3.32,.25,'balcony')
      }
    }
    for(const side of [-1,1])p.put(steel,side*w/2,y-2,0,.3,1.8,d-1,'pane')
    for(let j=0;j<3;j++)p.put(roofEdge,-26+15*j,y+2.93,0,6,.95,3.8)
  }

  const finger=on(canopy)
  finger.quay(0,0,172,36,4.08)
  finger.facing(172,-18,4.08)
  panels(finger,132,15,10.86,.137,0xdadcd8)
  for(const side of [-1,1]){
    finger.put(steel,0,10.44,side*6.4,132,.53,.48)
    for(let j=-5;j<=5;j++)finger.put(white,j*13,7.24,side*6.4,.57,6.1,.57)
  }

  // Keep the apron clear. The large roof strips in the aerial are further inland.
  const yard=on(yards)
  yard.quay(0,57.5,454,115,4.08)
  yard.facing(454,0,4.08)
  for(let i=0;i<4;i++){
    const q=fromFrame(yards,i*105-166,12)
    crane(q.x,q.z,yards.angle,.78+i*.09,1.26)
  }
  for(const z of [3,22])yard.put(steel,0,4.31,z,443,.14,.44)
  for(const [i,f] of workshops.entries()){
    const p=on(f),{w,d,h,color}=f,y=4.1+h
    p.put(i%2?0xa5b0ae:0xb9bcb5,0,(y+2)/2,0,w,y-2,d)
    panels(p,w,d,y,.116,color)
    const edge=-d/2
    const bays=w>70?3:2,bay=.88*w/bays
    p.put(0x40545c,0,y-2.42,edge,w-.37,2.3,.39,'pane')
    for(let j=0;j<bays;j++){
      const x=(j+.5-bays/2)*bay
      p.put(shadow,x,4+h*.34,edge-.25,.88*bay,.68*h,.5)
      const raised=(i+j)%4===2
      p.put(raised?0x536669:0x788a89,x,4+h*(raised?.56:.33),edge-.49,.81*bay,(raised?.19:.64)*h,.39)
      for(let n=0;n<5;n++)p.put(steel,x,y-4.9-.62*n,edge-.7,.82*bay,.08,.15,'balcony')
      p.put(roofEdge,x,y-4.27,edge-.65,.9*bay,.39,1.76)
    }
    for(const side of [-1,1]){
      p.put(0x506069,side*w/2,y-2.5,0,.32,2,d-2,'pane')
      for(let n=0;n<=6;n++)p.put(roofEdge,side*w/2,y-h/2,d*(n/6-.5),.68,h,.58,'balcony')
    }
  }
}
