// Guixar, PNOA 5-3. The long edge runs from (745,638) to (750,458).
// U increases north along the existing 662 m berth, V east onto the yard.
// Elevations, hardware, crane poses and loading scene are approximations.
export const guixarFrame={x:1454,z:-368,angle:Math.atan2(180,5),length:662,width:140,top:5.16}
const c=Math.cos(guixarFrame.angle),s=Math.sin(guixarFrame.angle)
const half=guixarFrame.length/2,bay=guixarFrame.length/32
export function guixarPoint(u:number,v:number){
  return {x:guixarFrame.x+c*u+s*v,z:guixarFrame.z-s*u+c*v}
}

// Trim only the signed, interpolated 8 m display surface. The original sea
// mask, surveyed vertices and neighbouring quays remain in the input grid.
export function guixarHeight(x:number,z:number,h:number){
  if(h<=0||x<1398||x>1610||z< -713||z> -20)return h
  const dx=x-guixarFrame.x,dz=z-guixarFrame.z,u=c*dx-s*dz,v=s*dx+c*dz
  if(Math.abs(u)>half+9||v< -45||v>145)return h
  // Continue under the end caps for one grid cell. The negative skirt
  // closes the gap at low water. It does not encode a sounding.
  return Math.min(h,4.8,Math.max(-7,(v-5)*.875))
}

export const guixarFenders=Array.from({length:32},(_,i)=>({
  u:-half+(i+.5)*bay,v:-.4,width:2.12,depth:.8
}))

type P=[number,number,number]
type Detail='balcony'|'fitting'|'pane'|'ashlar'|'cargo'
type Site={
  put:(color:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Detail)=>void
  beam:(color:number,a:P,b:P,w:number,kind?:Detail)=>void
}
const steel=0x576465,shadow=0x394143,iron=0x262f31,cream=0xe3ded0,yellow=0xd8a143

// Use the existing port batches. Only the narrow tidal stain moves.
// The stone, the ladders, the rails and the rubber fenders stay fixed.
export function buildGuixar(site:Site,wet:Pick<Site,'put'>){
  const {put,beam}=site
  const {length,width,top}=guixarFrame
  put(0x817d73,0,.8,70.05,length-.4,7.6,width-.1)
  put(0xada99d,0,top-.28,70.5,length,.56,width-1)
  put(shadow,0,4.69,.46,length,.14,1.08)
  put(0xcac3b2,0,4.95,.43,length,.42,1.14)
  wet.put(0x454d43,0,-1.08,-.014,length,2.58,.032)
  for(const side of [-1,1]){
    for(let i=0;i<14;i++)put(0xf3f1ea,side*(half-.10),1.36,5+i*10,.2,6.54,10,'ashlar')
    wet.put(0x495146,side*(half+.009),-.99,70,.024,2.68,width)
  }
  for(const [i,f] of guixarFenders.entries()){
    const {u}=f,edge=u-bay/2,face=f.v-f.depth/2
    // Two ashlar panels per bay, a deep joint and irregular salt marks.
    for(const side of [-1,1]){
      const tint=[0xe0ded5,0xeeeae4,0xf2f1ec,0xdcded8][(i*5+side+1)%4]
      put(tint,u+side*bay/4,1.36,.08,bay/2,6.54,.16,'ashlar')
    }
    if(i)put(shadow,edge,2.78,-.013,.075,4.66,.044,'balcony')
    for(let j=-1;j<=1;j++){
      const wave=i*3+j,stain=.29+.11*Math.cos(wave*.54)+.092*Math.sin(wave*2.29)
      wet.put(wave%3?0x565a49:0x505742,u+j*bay/3,.155+stain*.5,-.033,bay/3,stain,.033)
    }
    if(i%3!==1){
      const drop=1.1+.81*Math.cos(i*2.53)
      put(0x7e7465,u+5,4.23-drop*.5,-.018,.28,drop,.045,'balcony')
      put(iron,u+5,4.19,-.051,.49,.16,.16,'balcony')
    }
    // Elastomer behind the fixed face plate. Twin side restraints and
    // wear strips use the near fittings batch, never another material.
    put(shadow,u,2.27,-.29,1.39,2.96,.61)
    put(0x242b2b,u,2.28,face+.16,f.width,3.76,.24)
    for(const side of [-1,1]){
      put(0x39413f,u+side*.54,2.28,face+.021,.37,3.5,.042,'fitting')
      beam(steel,[u+side*.89,3.54,-.52],[u+side*1.88,4.38,-.06],.08,'fitting')
    }
    put(iron,u+1.91,5.24,1.0,1.31,.18,.99,'balcony')
    put(shadow,u+1.91,5.54,1.0,.66,.54,.63)
    put(i%4===0?yellow:steel,u+1.91,5.84,.89,.97,.19,.98,'balcony')
    if(i%4===2){
      // Eight recessed ladder bays. Ladder rungs remain below the coping.
      put(iron,edge,2.12,-.042,.91,5.11,.05,'balcony')
      for(const side of [-1,1]){
        const x=edge+side*.315
        put(0x9eaaa5,x,2.25,-.186,.078,5.84,.087,'balcony')
        put(yellow,x,5.46,-.186,.089,.66,.088,'fitting')
        beam(yellow,[x,5.79,-.186],[x,5.79,.54],.086,'fitting')
        put(yellow,x,5.47,.54,.086,.64,.086,'fitting')
        put(yellow,edge+side*.79,4.96,-.157,.59,.34,.046,'balcony')
      }
      for(let j=0;j<18;j++)put(0xbac2bb,edge,-.32+j*.308,-.187,.626,.055,.058,'fitting')
    }
  }
  for(const v of [3,27])put(steel,0,5.23,v,645,.14,.44)
  for(let i=0;i<5;i++)gantry(site,-268+i*134,i)
}

// The sea-facing girder pivots up when parked. Keep the machinery house,
// portal and trolley on their rails, including the berth of the feeder.
function gantry({put,beam}:Site,x:number,i:number){
  const paint=[0xb55d3b,0xb95831,0xae5335,0xc0673b,0xb45534][i]
  const angle=[1.13,0,1.26,0,0][i],rise=Math.sin(angle),reach=Math.cos(angle)
  const trolley=[14,-9,18,-22,-31][i],hook=[25,20,24,22.8,19.6][i]
  const tip=(side:number,d:number):P=>[x+side*9.8,37.2+rise*d,5.6-reach*d]
  for(const side of [-1,1]){
    const leg=x+side*10.6,boom=x+side*9.8,head:P=[x+side*8.4,62.7,18.84]
    for(const end of [-1,1]){
      const v=15+end*12
      put(shadow,leg,6.06,v,5.42,1.54,2.28)
      put(paint,leg,7.19,v,5.06,.88,2.42)
      beam(paint,[leg,7.23,v],[boom,35.6,15+end*5.68],1.94)
      beam(paint,[boom,37.6,15+end*5.68],head,1.28)
      for(const d of [-1,1])put(steel,leg+d*1.47,5.73,v,.88,.84,2.46,'balcony')
    }
    beam(paint,[leg,10.1,3.6],[leg,10.1,26.4],1.24)
    beam(0x8f4d36,[leg,10.1,3.6],[boom,34.6,20.8],.54,'balcony')
    beam(0x8f4d36,[leg,10.1,26.4],[boom,34.6,9.2],.54,'balcony')
    put(paint,boom,37.2,27.6,2.1,2.46,44)
    beam(paint,tip(side,0),tip(side,48.2),2.11)
    beam(cream,head,[boom,38.4,48.5],.31)
    for(const d of [21.4,44.6])beam(cream,head,tip(side,d),.27)
    // Operator walkway and hinge on the outer face.
    put(cream,boom+side*1.21,36.29,27.45,.66,.21,43.7,'balcony')
    put(steel,boom+side*.93,37.2,5.6,.49,2.58,2.38,'balcony')
    beam(cream,[x-side*8.4,62.7,18.84],[boom,40,18.84],.28,'balcony')
    for(const end of [-1,1]){
      const wire=x+side*5.62
      beam(shadow,[wire,35.68,trolley+end*1.54],[wire,hook,trolley+end*1.03],.188)
    }
  }
  put(paint,x,62.7,18.84,18.59,1.58,1.73)
  beam(paint,tip(-1,48.2),tip(1,48.2),1.72)
  // Transverse ties stop the folded jibs reading as two unattached posts.
  if(angle)for(let j=0;j<4;j++){
    const side=j%2?-1:1
    beam(paint,tip(-1,12*j),tip(1,12*j),.45)
    beam(0x93432c,tip(side,12*j),tip(-side,12*(j+1)),.39)
  }
  for(const v of [5.6,22,48.5])put(paint,x,36.94,v,19.61,1.48,1.48)
  put(cream,x,40.89,36.45,18.91,5.1,11.79)
  put(0x979894,x,43.54,36.45,19.5,.32,12.32)
  for(let k=-2;k<=2;k++)put(steel,x+k*3.6,41.13,30.48,2.94,1.44,.18,'balcony')
  put(steel,x,35.55,trolley,20.32,1.28,5.31)
  put(cream,x-7.6,33.51,trolley,3.47,3.2,4.39)
  put(0x38606b,x-7.6,33.3,trolley-.13,3.56,1.89,4.42,'pane')
  put(yellow,x,hook,trolley,12.29,1.03,2.51)
  for(const side of [-1,1])put(shadow,x+5.62*side,hook+.59,trolley,.72,.86,2.42)
  if(i===3)put(0x7b4940,x,hook-1.81,trolley,12.15,2.59,2.44,'cargo')
  // Service stair and apron lights.
  for(const side of [-1,1])put(steel,x+13.29,20.57,22+side*2.42,.23,30.82,.23,'balcony')
  for(let j=0;j<7;j++){
    const y=5.25+j*4.4,d=j%2===0?1:-1
    put(paint,x+13.29,y,22+d*2.42,2.25,.19,1.11,'balcony')
    beam(cream,[x+13.29,y,22+d*2.42],[x+13.29,y+4.4,22-d*2.42],.72,'balcony')
  }
  put(paint,x+11.65,36,19.68,5.16,.38,1.4,'balcony')
  put(steel,x+51,19.96,109,.49,30,.49)
  put(steel,x+51,34.96,109,5.7,.3,.7)
  for(let j=-1;j<=1;j++)put(cream,x+51+j*1.6,35.5,109,1.18,.95,1.1)
}
