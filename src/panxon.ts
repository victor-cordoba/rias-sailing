import {noise} from './noise.ts'

// Panxón and the top of Monteferro, placed over the 2023 orthophoto of the
// Xunta (© Instituto de Estudos do Territorio). The plans follow the
// photo; heights, openings, colours, boats and the way the monument faces
// are scenery read from public photographs, not surveyed.
type Kind='box'|'wall'|'house'|'balcony'|'pane'|'ashlar'|'rubble'|'hull'|'hip'|'car'
type Site={
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  solid:(u:number,v:number,w:number,d:number)=>void
  quay:(u:number,v:number,w:number,d:number,top?:number)=>void
  at:(u:number,v:number)=>{x:number,z:number}
}
type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
type Ground=(x:number,z:number)=>number

const granite=0xcfc3a4,weathered=0xb9ad90,dark=0x3b3731,white=0xf1efe6,blue=0x2f5f96,steel=0x7d8686

// The breakwater leaves the quay heading south and bends to the south-east.
export const panxonMole={x:-7985,z:11313,angle:.571,length:97,root:46,width:7}
export const temple={x:-7828,z:10884,angle:1.047}
export const marina={x:-9581,z:10035,angle:-.39}
const club={x:-8007,z:11288}
const apron={x:-7963,z:11238,angle:.55,width:28,length:56}

/** No house of the 2009 flight stands inside the church, the club or the monument. */
export const panxonPads=[
  {x:temple.x,z:temple.z,r:27},{x:temple.x-12,z:temple.z-7,r:16},{x:temple.x+14,z:temple.z+8,r:16},
  {x:club.x,z:club.z,r:19},{x:marina.x,z:marina.z,r:14}
]

/** Contacts and the two silhouettes, known to the world from the first frame. */
export function buildPanxon(area:Area,height:Ground){
  harbour(area,height)
  moorings(area,height)
  votive(area,height)
  monument(area,height)
}

function harbour(area:Area,height:Ground){
  const {width,length,root}=panxonMole,top=3.4
  const quay=area(apron.x,apron.z,apron.angle)
  quay.quay(0,0,apron.width,apron.length,2.9)
  // Boats hauled out, a van and fish boxes on the apron.
  for(let i=0;i<5;i++){
    const r=noise(i*3.7,9.1),p=quay.at(-7+3.4*i,-16+9*r)
    area(p.x,p.z,apron.angle+.5+r,false).put([white,0x2d5a7c,0xdfe6e4,0xb5463a,white][i],0,3.35,0,1.9,.9,4.6+r,'hull')
  }
  for(let i=0;i<4;i++)quay.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba][i],9,2.96,4+3.1*i,1,1,1,'car')
  for(let i=0;i<6;i++)quay.put(i%2?0x2f6f9c:0xd98b2b,-10+1.3*(i%3),3.3+.5*Math.floor(i/3),20,1.1,.5,.8,'balcony')

  const stem=area(panxonMole.x,panxonMole.z-root/2,0)
  stem.quay(0,0,width+2,root,top)
  stem.put(0xbdb7a8,-width/2-.4,top+.75,0,1,1.5,root,'wall')
  const arm=area(panxonMole.x,panxonMole.z,panxonMole.angle)
  arm.quay(0,length/2-2,width,length+4,top)
  // Parapet on the seaward side and the armour stone heaped against it.
  arm.put(0xbdb7a8,-width/2+.5,top+.8,length/2,1,1.6,length,'wall')
  arm.solid(-width/2-6,length/2+2,12,length+10)
  arm.solid(0,length+3,27,24)
  for(let j=0;j<6;j++)for(let i=0;i<84;i++){
    const r=noise(i*5.3+1,j*7.9),s=noise(i*2.9,j*4.3+6),t=noise(i*8.1+4,j*1.7)
    const reach=.9+1.7*j+r
    // The last fourteen stones of each row wrap around the head.
    const bend=i>69?(i-69.5)/14*Math.PI:0
    const along=i>69?length+2+(width/2+reach)*Math.sin(bend):-4+i*(length+6)/69+1.4*s
    const out=i>69?-(width/2+reach)*Math.cos(bend):-width/2-reach
    const p=arm.at(out,along)
    if(height(p.x,p.z)>top+1)continue
    area(p.x,p.z,6.28*t).put(r<.4?0x9a9285:s<.5?0xb4ac9e:0x7d776d,0,top-.2-.72*j+.4*t,0,1.5+1.1*r,1.2+.9*s,1.5+1.1*t,'rubble')
  }
  for(let v=8;v<length;v+=14)arm.put(0x30363a,width/2-.7,top+.4,v,.4,.5,.4,'balcony')
  // Green beacon with its lantern on the head.
  arm.put(0xd8d5ca,0,top+.5,length-1.5,2.2,.9,2.2,'ashlar')
  arm.put(0x2f8a57,0,top+3.6,length-1.5,1,5.4,1,'balcony')
  arm.put(white,0,top+3.2,length-1.5,1.06,.9,1.06,'balcony')
  arm.put(0x2a2f2e,0,top+6.6,length-1.5,1.5,.25,1.5,'balcony')
  arm.put(0xdff3e2,0,top+7.05,length-1.5,.6,.7,.6,'balcony')

  // Club on the root of the mole: white with a blue line and an upper
  // lookout, as in the photographs of the port.
  const y=Math.max(2.6,height(club.x,club.z))
  const house=area(club.x,club.z,0)
  house.put(0x9c988c,0,y-1.6,0,27,3.6,35,'ashlar')
  house.put(white,0,y+2.1,0,24,3.8,32,'house',1)
  house.put(blue,0,y+4.1,0,24.5,.3,32.5,'balcony')
  house.put(0xdedcd3,0,y+4.35,0,24.2,.2,32.2)
  house.put(white,3,y+6,-4,11,3.2,13,'house',1)
  house.put(blue,3,y+7.7,-4,11.5,.3,13.5,'balcony')
  house.put(white,3,y+8.5,-4,6,1.3,7,'wall')
  house.put(blue,3,y+9.25,-4,6.4,.2,7.4,'balcony')
  house.put(steel,3,y+11.4,-4,.16,4.2,.16,'balcony')
}

/** Small craft at their buoys in the lee of the mole: x, z, heading and
 * length. A fixed sequence, because each one is also a contact. */
export function panxonFleet(height:Ground){
  const list:[number,number,number,number,number][]=[]
  const {x:mx,z:mz,angle,length}=panxonMole,sin=Math.sin(angle),cos=Math.cos(angle)
  for(let i=0;i<34;i++){
    const r=noise(i*4.71+2,3.3),s=noise(i*1.93,8.8+i),t=noise(i*7.3,i*2.1+1)
    const x=-7962+118*((i*.618+.3*r)%1),z=11272+112*((i*.382+.35*s)%1)
    const size=4.4+2.6*t,turn=.9+.5*(r-.5)
    if([[0,0],[0,size],[0,-size],[size,0],[-size,0]].some(([u,v])=>height(x+u,z+v)!==0))continue
    // Clear of the mole and of its armour.
    const along=(x-mx)*sin+(z-mz)*cos,across=(x-mx)*cos-(z-mz)*sin
    if(along<length+14&&across<14)continue
    list.push([x,z,turn,size,i])
  }
  return list
}

/** Footprint of the stone, for the sea floor map. */
export function onPanxonMole(x:number,z:number,margin=0){
  const {x:mx,z:mz,angle,length,root,width}=panxonMole
  if(Math.abs(x-mx)<=width/2+1+margin&&z>=mz-root&&z<=mz)return true
  const along=(x-mx)*Math.sin(angle)+(z-mz)*Math.cos(angle),across=(x-mx)*Math.cos(angle)-(z-mz)*Math.sin(angle)
  return along>=-2&&along<=length+2+margin&&across>= -width/2-10-margin&&across<=width/2+margin
}

function moorings(area:Area,height:Ground){
  const tints=[white,white,0xe4e9e6,0x2d5a7c,0xb5463a,0x3f7f6a,0xe8dcc0,white]
  for(const [x,z,turn,size,i] of panxonFleet(height)){
    const boat=area(x,z,turn,true)
    boat.solid(0,0,2,size)
    boat.put(tints[i%tints.length],0,.26,0,2,.92,size,'hull')
    if(i%3===0){
      boat.put(white,0,.92,.1*size,1.3,.8,.3*size)
      boat.put(0x23424a,0,1.02,.1*size,1.34,.34,.24*size,'pane')
    }else boat.put(0x8a6a4a,0,.66,0,1.5,.06,.5*size)
    boat.put(0xe8662d,0,.22,-size/2-1.6,.45,.45,.45,'balcony')
  }
}

// Templo Votivo do Mar: granite nave with battlements, lantern over the
// crossing, square belfry and the slender turret beside it.
function votive(area:Area,height:Ground){
  const {x,z,angle}=temple,site=area(x,z,angle),skew=area(x,z,angle+Math.PI/4)
  const {put}=site
  let base=Infinity,high=-Infinity
  for(const [u,v] of [[0,0],[12,20],[-12,20],[12,-22],[-12,-22]]){
    const p=site.at(u,v),h=height(p.x,p.z)
    base=Math.min(base,h);high=Math.max(high,h)
  }
  const y=high,foot=y-base+3
  const block=(c:number,u:number,v:number,w:number,h:number,d:number,from=0)=>put(c,u,y+from+(h-(from?0:foot))/2,v,w,h+(from?0:foot),d)
  block(weathered,0,3,24,8,31)
  block(granite,0,3,14.5,14,35)
  block(granite,0,20,15.5,16.5,1.4)
  for(let v=-13;v<=19;v+=2.6)for(const u of [-7,7])put(granite,u,y+14.5,v,.7,1,1.3)
  for(let v=-11;v<=17;v+=2.9)for(const u of [-11.8,11.8])put(weathered,u,y+8.45,v,.6,.9,1.4)
  for(let u=-6.5;u<=6.5;u+=2.6)put(granite,u,y+17,20,1.3,1,1.4)
  // Door, tympanum and rose window of the south-east front.
  put(0x6a2a22,0,y+2.6,20.75,3.6,5.2,.2,'balcony')
  put(dark,0,y+6.2,20.74,5,2,.2,'balcony')
  put(0x2c2f36,0,y+11.3,20.75,3.6,3.6,.2,'pane')
  for(const side of [-1,1])for(let v=-9;v<=15;v+=6)put(0x2c2f36,side*7.3,y+10.6,v,.2,3,1.5,'pane')
  // Lantern over the crossing and the apse behind it: two squares at 45°.
  for(const s of [site,skew]){
    const at=(u:number,v:number)=>s===site?[u,v]:[(u-v)*Math.SQRT1_2,(u+v)*Math.SQRT1_2]
    const [cu,cv]=at(0,-13),[au,av]=at(0,-22)
    s.put(granite,cu,y+9.5-foot/2,cv,13,19+foot,13)
    s.put(weathered,cu,y+19.6,cv,10.6,1.6,10.6)
    s.put(weathered,cu,y+21,cv,7.4,1.4,7.4)
    s.put(weathered,cu,y+22.2,cv,3.6,1.2,3.6)
    s.put(granite,au,y+5.5-foot/2,av,9,11+foot,9)
    // Slender turret at the corner of the belfry.
    const [tu,tv]=at(5,21)
    s.put(granite,tu,y+14-foot/2,tv,2.5,28+foot,2.5)
    s.put(weathered,tu,y+28.3,tv,3.5,.6,3.5)
    s.put(granite,tu,y+30.4,tv,1.9,3.8,1.9)
    s.put(granite,tu,y+33.2,tv,1.2,1.8,1.2)
    s.put(granite,tu,y+34.8,tv,.6,1.6,.6)
  }
  put(dark,5,y+36.6,21,.12,2,.12,'balcony')
  put(dark,5,y+37,21,.8,.12,.12,'balcony')
  // Square belfry with merlons and one opening on each side.
  block(granite,9.2,16.6,6.6,24,6.6)
  for(const a of [-1,1])for(const b of [-1,1])put(granite,9.2+a*2.7,y+24.8,16.6+b*2.7,1.3,1.6,1.3)
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])put(dark,9.2+a*3.31,y+20,16.6+b*3.31,a?.1:1.7,3.6,a?1.7:.1,'balcony')
}

// Monumento á Mariña Universal: stepped granite monolith of some 25 m on
// the summit, with its portico, the cross, the Virgin and the bronze wreath.
function monument(area:Area,height:Ground){
  const {x,z,angle}=marina,{put}=area(x,z,angle)
  const y=height(x,z)
  const stone=(c:number,v:number,from:number,w:number,h:number,d:number)=>put(c,0,y+from+h/2,v,w,h,d)
  stone(weathered,1,-4,17,5.6,16)
  stone(granite,0,1.6,11,6,10)
  // Portico: four pillars in front of a dark recess, under a lintel.
  put(dark,0,y+3.8,5.02,8.4,4,.2,'balcony')
  for(let i=0;i<4;i++)put(granite,-4.2+2.8*i,y+3.7,6.2,1.1,4.2,1.1)
  stone(granite,5.9,5.8,11,1.5,2.6)
  stone(granite,0,7.6,9,7,8)
  stone(granite,0,14.6,7.6,5.5,6.8)
  stone(granite,0,20.1,6.2,4,5.6)
  stone(weathered,0,24.1,4.6,1.4,4.4)
  // The Virgin above the portico, the cross on the shaft and the wreath.
  put(0xe9e5da,0,y+9.4,4.7,1.5,3.6,1.2)
  put(0xe9e5da,0,y+11.6,4.7,.8,.9,.8)
  put(weathered,0,y+17.4,3.65,1.3,6,.6)
  put(weathered,0,y+18.6,3.65,3.8,1.3,.6)
  put(0x3d352b,0,y+22.6,2.95,2,2,.35,'balcony')
  put(granite,0,y+22.6,3.05,1,1,.3)
}
