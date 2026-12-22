import {districtFooting} from './district-footing.ts'
import {coverWest,coverNorth,coverStep,coverRows} from './alcabre-cover.ts'
import {alcabreSand,alongMuseum,breakwater,gallery,pierSlabs} from './alcabre-site.ts'
import {noise} from './noise.ts'

type Kind='box'|'balcony'|'pane'|'wall'|'gable'|'tree'|'rubble'|'ashlar'|'hip'|'house'
type Point=[number,number,number]
type Site={
  at:(x:number,z:number)=>{x:number,z:number}
  put:(colour:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(colour:number,a:Point,b:Point,w:number,kind?:Kind)=>void
  solid:(x:number,z:number,w:number,d:number)=>void
}
type Area=(x:number,z:number,angle:number)=>Site
type Ground=(x:number,z:number)=>number
const slate=0x818886,granite=0xd3cbb6,limestone=0xe5ddc8
const glass=0x496572,iron=0x354849,zinc=0xabb1ad,paint=0xe7e6dc

// Two ranks of pitched sheds separated by a narrow glazed link. Original
// architectural interpretation of the light and dark bands on the PNOA.
function halls(site:Site,count:number,length:number,eave:number,modern:boolean){
  const {put,beam}=site
  const pitch=modern?10.6:10.9,span=pitch*count
  put(granite,0,4.3,0,length+2.4,6,span+2.3,'wall')
  put(modern?limestone:granite,0,(eave+6.95)/2,0,length,eave-6.95,span,'wall')
  for(let i=0;i<count;i++){
    const z=(i+.5)*pitch-span/2,top=modern?2.15:2.68
    put(modern?zinc:slate,0,eave,z,length+.86,top,pitch,'gable')
    put(iron,0,eave-.12,z,length+.69,.26,pitch)
    put(modern?zinc:paint,0,eave+top,z,length+.97,.19,.36,'balcony')
    put(zinc,0,eave+top*.76,z-1.58,length*.73,.43,.72,'balcony')
    for(const end of [-1,1]){
      const x=end*(length/2+.06)
      if(modern){
        put(glass,x,10.34,z,.19,4.1,pitch-1.25,'pane')
        put(iron,x+end*.12,10.79,z,.11,.12,pitch-1.24,'balcony')
        for(let j=-2;j<=2;j++)put(zinc,x+end*.12,10.34,z+j*1.65,.11,4.16,.095,'balcony')
      }else{
        for(let j=-1;j<=1;j++){
          const v=z+j*3.07
          put(iron,x,10.38,v,.31,3.3,1.81,'balcony')
          put(glass,x+end*.17,10.38,v,.11,2.98,1.56,'pane')
          put(limestone,x+end*.19,8.86,v,.44,.17,2.26,'balcony')
          put(zinc,x+end*.23,10.38,v,.08,2.98,.082,'balcony')
        }
      }
      for(const s of [-1,1]){
        beam(paint,[x+end*.39,eave,z+s*pitch/2],[x+end*.39,eave+top,z],.21,'balcony')
        put(limestone,x,10.27,z+s*(pitch/2-.27),.54,6.1,.54)
      }
      put(iron,x+end*.43,eave+.69,z,.14,.56,2.04,'balcony')
    }
  }
  // Side passage, deep reveals and repeated stone pillars.
  for(const side of [-1,1]){
    const z=side*(span/2+.07)
    const bays=Math.round(length/4)
    for(let i=0;i<bays;i++){
      const x=length*((i+.5)/bays-.5)
      put(glass,x,10.54,z,modern?3.44:2.18,2.44,.17,'pane')
      put(zinc,x,10.54,z+side*.1,.11,2.46,.11,'balcony')
      put(limestone,x,9.26,z,3.58,.2,.52,'balcony')
    }
  }
}

function museum(area:Area){
  const {x,z,angle}=gallery
  const {put,at}=area(x,z,angle)
  const rear=at(-31,-13),front=at(27,-7)
  halls(area(rear.x,rear.z,angle+Math.PI/2),5,51,13.54,false)
  halls(area(front.x,front.z,angle+Math.PI/2),4,39,13.11,true)
  // Covered bridge between the two sets of halls.
  put(iron,1,9.52,-11,11,.44,5.2)
  put(glass,1,11.2,-11,10.8,3,4.83,'pane')
  put(zinc,1,12.84,-11,11.23,.32,5.4)
  for(let i=-3;i<=3;i++)put(paint,1+i*1.36,11.2,-13.47,.14,3.28,.14,'balcony')
  // Aquarium and roof terrace on the landward end of the walk.
  const pier=area(breakwater.x,breakwater.z,breakwater.angle)
  pier.put(granite,8,3.56,0,16,4.88,18,'wall')
  pier.put(limestone,8,7.54,0,14,3.26,16,'wall')
  pier.put(glass,8,8.06,-8.07,11.6,1.73,.26,'pane')
  pier.put(slate,8,9.37,0,14.73,.44,16.6)
}

// Octagonal decks and an open metal frame. No charted light character.
function lighthouse({put,beam}:Site,area:Area){
  const u=138,v=9.5
  const {x,z}=alongMuseum(u,v)
  const umber=0x974130
  function round(color:number,y:number,r:number,h:number,kind:Kind='box'){
    for(let i=0;i<4;i++)area(x,z,i*Math.PI/4).put(color,0,y,0,2*r,h,r*.828,kind)
  }
  round(granite,4.58,3.67,2,'wall')
  round(iron,5.66,3.12,.26)
  round(iron,15.64,3.31,.36)
  round(umber,15.93,3.2,.23)
  round(glass,17.35,1.77,2.71,'pane')
  round(umber,18.78,2.16,.34)
  round(umber,19.04,1.83,.24)
  round(umber,19.33,1.35,.36)
  put(iron,u,20.39,v,.14,2.09,.14)
  // The central access shaft and ladders are seen through the bracing.
  put(zinc,u,10.59,v,1.24,10,1.24)
  for(let i=0;i<30;i++)put(iron,u,5.76+i*.32,v-.68,.72,.052,.14,'balcony')
  const polar=(a:number,y:number,r:number):Point=>[u+r*Math.cos(a),y,v+r*Math.sin(a)]
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=a+Math.PI/4
    beam(iron,polar(a,16,1.85),polar(a,18.65,1.85),.135,'balcony')
    beam(iron,polar(a,15.94,3),polar(a,17.13,3),.083,'balcony')
    for(const y of [16.58,17.13])beam(iron,polar(a,y,3),polar(b,y,3),.075,'balcony')
    if(i%2)continue
    for(let j=0;j<3;j++){
      const h=5.7+3.3*j,r=2.95-.32*j
      const l=polar(a,h,r),q=polar(a+Math.PI/2,h,r)
      const t=polar(a,h+3.3,r-.32),s=polar(a+Math.PI/2,h+3.3,r-.32)
      beam(umber,l,t,.29)
      beam(iron,t,s,.16)
      beam(umber,l,s,.14,'balcony')
      beam(umber,q,t,.14,'balcony')
    }
  }
}

function seawall(site:Site,height:Ground,area:Area){
  const {put,solid,at}=site
  for(const {u,v,length,width,top} of pierSlabs){
    solid(u,v,length,width)
    put(granite,u,(top-3)/2,v,length,top+3,width,'wall')
    put(0xb9b4a8,u,top+.09,v,length+.18,.18,width+.17)
    put(limestone,u,top+.22,v+width/2-.3,length,.32,.86)
    const n=Math.round(length/4)
    for(let i=0;i<n;i++){
      const x=u+length*((i+.5)/n-.5)
      put(iron,x,top+.79,v+width/2-.3,.094,1.09,.094,'balcony')
      for(const y of [.67,1.36])put(iron,x,top+y,v+width/2-.3,length/n+.03,.073,.082,'balcony')
    }
  }
  put(granite,70,4.32,-3.08,112,1.42,1.9,'wall')
  put(limestone,70,5.07,-3.08,112,.18,2.08)
  put(0x908f87,69,3.74,5.33,109,.092,5.11)
  // Dress existing dry stone. The last intertidal metres keep the actual
  // sloping mesh, without extra solid boxes or hidden collision discs.
  for(let j=0;j<4;j++)for(let i=0;i<63;i++){
    const r=noise(i*7.7,j*9.17)
    const u=19+2*i+2*r,v=-5.61-j*2.74+1.87*noise(i*3.13,j*4.7)
    const p=at(u,v),y=height(p.x,p.z)
    if(y<.7)continue
    const a=noise(i*4.13+3,j*3.1),b=noise(i*9.4,j*2.1+4)
    const stone=area(p.x,p.z,6.28*b)
    stone.put(r<.46?0x868178:0xb1aaa0,0,y-.53+a*.48,0,2.71+2*a,1.63+2.85*r,3+1.67*b,'rubble')
  }
}

function coastline(area:Area,height:Ground){
  const {put}=area(0,0,0)
  for(let j=0;j<coverRows.length;j++)for(let i=0;i<coverRows[j].length;i++){
    const cell=coverRows[j][i]
    if(cell==='.')continue
    const x=coverWest+(i+.5)*coverStep,z=coverNorth+(j+.5)*coverStep
    if(z<2254&&x> -3510&&x< -3350)continue
    const y=height(x,z)
    if(y<4||alcabreSand(x,z,y)>0)continue
    if(cell==='r'){
      const r=noise(i*3,j*5),w=11.8,d=9.79,h=r<.3?6.22:9.14
      const angle=-.43+.19*r
      const base=districtFooting(height,x,z,angle,w,d,y,h)
      if(base===undefined)continue
      const {put}=area(x,z,angle)
      put(granite,0,(base+y)/2,0,w+.1,y-base+.1,d+.1,'ashlar')
      put(r<.6?paint:limestone,0,y+h/2,0,w,h,d,'house',h<8?2:3)
      put(r<.5?0x9a5c42:0xaf7258,0,y+h-.04,0,w+.5,2.11,d+.5,'hip')
      continue
    }
    for(let t=0;t<(cell==='T'?3:1);t++){
      const east=x+13*(noise(i*4.1+t,j*5.7)-.5),south=z+13*(noise(i*7.19,j*9.16+t)-.5)
      const ground=height(east,south)
      if(ground<3.5)continue
      const r=noise(east/4.7,south/7.2),h=5+10*r
      put(r<.37?0x71805b:0x526449,east,ground+.37*h,south,h*.77,h,h*.67,'tree')
    }
  }
  // Dress the granite tongues above the surf. Never seed a collision.
  for(let j=0;j<61;j++)for(let i=0;i<142;i++){
    const x=-4090+i*7+3*noise(i*6,j),z=2136+j*10+6*noise(i,j*4)
    const y=height(x,z)
    if(y<1.46||y>5.53||alcabreSand(x,z,y)>.06)continue
    if(Math.min(height(x-9,z),height(x,z-9),height(x+9,z))>1.45)continue
    if(x> -3500&&x< -3390&&z<2195)continue
    const r=noise(i+7,j)
    area(x,z,5.4*r).put(0xb7afa4,0,y-.66,0,4.6+r*5,3+r*2.35,4.37+r*4,'rubble')
  }
}

export function buildAlcabre(area:Area,height:Ground){
  const pier=area(breakwater.x,breakwater.z,breakwater.angle)
  seawall(pier,height,area)
  lighthouse(pier,area)
  museum(area)
  coastline(area,height)
}
