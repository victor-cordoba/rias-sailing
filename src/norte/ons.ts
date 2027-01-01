import type {Area as Plain,Site as Brushes,Zone} from './zone.ts'
import {at,flashes} from './at.ts'
import {noise} from '../noise.ts'

// Ons and Onza. Plans of the pier, the lighthouse and the houses of O Curro,
// rocks and beaches are read on the 2023 orthophoto and the 2 m relief of the
// Xunta (© Instituto de Estudos do Territorio. Xunta de Galicia). Faces of the
// lighthouse, of the pier and of the village after photographs of Wikimedia
// Commons. Heights of houses, doors and windows are scenery, not surveyed.
type P=readonly [x:number,z:number]
type Ground=(x:number,z:number)=>number
type Kind=NonNullable<Parameters<Brushes['put']>[7]>|'house'|'hip'|'slab'
/** Brushes of port.ts that the type of the zones leaves out. */
type Site=Omit<Brushes,'put'>&{put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void}
type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
const white=0xf4f2ea,granite=0xa2937c,deckStone=0xc9c3b4,tile=0x9a5a3f,redTile=0x84382d,glass=0x26434c,iron=0x30363a

/** Frame along a segment: u forward from the first point, v to the right. */
const run=(a:P,b:P)=>({x:a[0],z:a[1],angle:Math.atan2(a[1]-b[1],b[0]-a[0]),length:Math.hypot(b[0]-a[0],b[1]-a[1])})

// Axis of the pier from the beach of As Dornas, then its square head.
const pier:{from:P,to:P,width:number}[]=[
  {from:[-16760,-14793.5],to:[-16691,-14802.5],width:5.6},
  {from:[-16693,-14802.3],to:[-16649,-14807.6],width:6},
  {from:[-16650,-14807.4],to:[-16572,-14807],width:7.6},
  {from:[-16573,-14810.7],to:[-16548.5,-14810.7],width:15}
]
const top=3.7
/** Houses of O Curro: ends of the ridge, span, eaves and storeys. */
const houses:{a:P,b:P,span:number,eaves:number,storeys:number}[]=[
  // The inn and the yards around it, above the pier.
  {a:[-16815.2,-14801.5],b:[-16822.5,-14778.5],span:6,eaves:3.4,storeys:1},
  {a:[-16808.5,-14796],b:[-16791,-14789.5],span:5.4,eaves:3.6,storeys:1},
  {a:[-16781.5,-14798],b:[-16789.5,-14770.5],span:9.5,eaves:6.2,storeys:2},
  {a:[-16804.5,-14778],b:[-16793,-14773.5],span:6,eaves:5.6,storeys:2},
  {a:[-16797.5,-14769],b:[-16805.5,-14756.5],span:13,eaves:6,storeys:2},
  // The white front over the sea wall.
  {a:[-16778,-14765],b:[-16785.5,-14745],span:12.5,eaves:6.2,storeys:2},
  {a:[-16786,-14747],b:[-16790.5,-14733],span:9.5,eaves:6,storeys:2},
  {a:[-16776,-14744.5],b:[-16776,-14727],span:11.5,eaves:6.4,storeys:2},
  {a:[-16805,-14708.5],b:[-16777.5,-14708],span:7.5,eaves:3.6,storeys:1},
  {a:[-16804.5,-14709],b:[-16807,-14699.5],span:6,eaves:3.6,storeys:1},
  // The two rows that climb to the church.
  {a:[-16798,-14740],b:[-16814,-14731],span:5.2,eaves:3.4,storeys:1},
  {a:[-16824,-14720],b:[-16811,-14726.5],span:9,eaves:5.8,storeys:2},
  {a:[-16825,-14719.5],b:[-16838.5,-14712.5],span:5.2,eaves:3.4,storeys:1},
  {a:[-16850,-14703.5],b:[-16839,-14707.5],span:9,eaves:5.8,storeys:2},
  {a:[-16816,-14749.5],b:[-16848,-14741],span:7.6,eaves:5.6,storeys:2},
  {a:[-16778.5,-14816.5],b:[-16777.5,-14806],span:5.6,eaves:3.2,storeys:1},
  // Above the track.
  {a:[-16899,-14813],b:[-16902,-14793.5],span:9,eaves:3.8,storeys:1},
  {a:[-16886,-14818],b:[-16887,-14806],span:6,eaves:3.4,storeys:1},
  {a:[-16913.5,-14757],b:[-16913,-14746.5],span:6,eaves:3.4,storeys:1},
  {a:[-16880.5,-14742.5],b:[-16882,-14727],span:9.4,eaves:3.8,storeys:1},
  {a:[-16897.5,-14725],b:[-16905,-14696.5],span:6,eaves:3.6,storeys:1},
  {a:[-16893,-14713.5],b:[-16895,-14699],span:7.4,eaves:3.8,storeys:1},
  {a:[-16884,-14723.5],b:[-16887,-14713.5],span:5.4,eaves:3.3,storeys:1},
  {a:[-16944.5,-14719.5],b:[-16938.5,-14691.5],span:7,eaves:3.8,storeys:1},
  {a:[-16950,-14697],b:[-16941,-14700.2],span:6.4,eaves:3.4,storeys:1},
  {a:[-16935,-14719],b:[-16932.5,-14709],span:5.4,eaves:3.3,storeys:1}
]
const church={a:[-16856.5,-14741] as P,b:[-16853,-14725] as P,span:11,eaves:5.6,tower:[-16857.6,-14743.5] as P}
// Top of the wall along the road, a few metres out because the 32 m relief
// spreads its foot towards the sea.
const seaWall:readonly (readonly [x:number,z:number,top:number])[]=[
  [-16763,-14789,5.2],[-16758,-14772,5.1],[-16753,-14752,5.4],[-16751,-14734,5.6],[-16754,-14716,6.2],[-16765,-14701,6.4],[-16783,-14690,6.6],[-16800,-14682,6.8]]
/** Rocks awash round the pier: centre, width, length and height over the sea. */
const rocks:readonly (readonly [x:number,z:number,w:number,d:number,h:number])[]=[
  [-16679,-14779,13,32,1.7],[-16645,-14776,10,30,1.6],[-16660,-14738,13,30,1.8],[-16722,-14736,9,10,1.2],
  [-16706,-14697,11,28,1.6],[-16682,-14687,13,40,2],[-16691,-14636,11,34,1.1],[-16662,-14708,10,22,1.1],
  [-16639,-14943,19,21,2.6],[-16612,-14913,10,13,1.6],[-16635,-14918,10,11,1],[-16677,-14843,8,17,1.5],[-16646,-14843,15,16,.7],
  [-16667,-14893,9,18,1.9],[-16648,-14820,20,12,1.3],[-16672,-14822,16,14,1.5],[-16694,-14818,12,12,1.5]]
// Back of each beach on the photo, with the sea on the right hand. The sand
// runs from there to the shore of the relief.
const beaches:readonly P[][]=[
  // As Dornas, Area dos Cans and Canexol.
  [[-16686,-14902],[-16715,-14887],[-16746,-14853],[-16755,-14815],[-16756,-14799]],
  [[-16822,-14647],[-16850,-14632],[-16873,-14596],[-16886,-14545],[-16891,-14495],[-16880,-14440],[-16860,-14402]],
  [[-16877,-14097],[-16902,-14091],[-16940,-14052],[-16958,-14008],[-16969,-13950],[-16992,-13912]]
]
const lighthouse=at(42.38245,-8.93631),camoucos=at(42.39496,-8.9122)
/** Passenger ferry alongside and the yacht off Melide of the 2023 photo. */
const ferry={x:-16612,z:-14799.2,size:26,beam:6.4}
const yacht={x:-16069.5,z:-16092,size:10}

export const onsWorks={pier,houses,rocks,seaWall,beaches,ferry,yacht}

function works(plain:Plain,ground:Ground){
  const area=plain as unknown as Area
  // If the sheet failed to load there is no height here: take it as sea.
  const height=(x:number,z:number)=>ground(x,z)||0
  landing(area)
  for(const [i,h] of houses.entries())house(area,height,h,i)
  chapel(area,height)
  wall(area,height)
  sand(area,height)
  reef(area)
  light(area,height)
  beaconTower(area)
  boats(area,height)
}

function landing(area:Area){
  for(const {from,to,width} of pier){
    const {x,z,angle,length}=run(from,to),site=area(x,z,angle)
    site.quay(length/2,0,length,width,top)
    site.put(deckStone,length/2,top+.2,0,length,.06,width-.2)
    // Kerbs on both edges, with bollards along the berths.
    for(const side of [-1,1])site.put(0xb3ab9b,length/2,top+.34,side*(width/2-.25),length,.34,.5)
  }
  const berth=run(pier[2].from,pier[2].to),site=area(berth.x,berth.z,berth.angle)
  for(let u=6;u<berth.length;u+=11)for(const side of [-1,1]){
    site.put(iron,u,top+.75,side*3.3,.4,.55,.4,'balcony')
    site.put(0x23282a,u+4,1.7,side*3.95,.8,1.9,.36,'balcony')
  }
  // Landing steps on the south side.
  for(let i=0;i<9;i++)site.put(0xa49d8d,56+i*.9,(top-.35*i)/2,4.6,.95,top-.35*i,1.6)
  for(const q of [[-16630,-14811],[-16600,-14810.4],[-16571,-14817]] as P[]){
    const lamp=area(q[0],q[1],0)
    lamp.put(0x7d8686,0,top+2.6,0,.14,5.2,.14,'balcony')
    lamp.put(0xdfe3df,0,top+5.2,.5,.26,.14,1,'balcony')
  }
  // Red light of Almacén, by the outer corner.
  const red=area(-16551,-14809,0)
  red.put(deckStone,0,top+.5,0,1.4,.9,1.4)
  red.put(0xb4342a,0,top+2.9,0,.42,4.2,.42)
  red.put(0xb4342a,0,8.95,0,.6,.5,.6)
}

type Plan=typeof houses[number]
function house(area:Area,height:Ground,p:Plan,i:number,wall=white){
  const {x,z,angle,length}=run(p.a,p.b),site=area(x,z,angle),mid=site.at(length/2,0),y=height(mid.x,mid.z)
  if(y<.5)return
  const long=length+1,roof=[tile,0x935339,0xa26347,0x8d543d][i%4],rise=p.span*.2,eaves=y+p.eaves
  site.put(wall,length/2,y+p.eaves/2-.2,0,long,p.eaves+.4,p.span,'house',p.storeys)
  // Its base runs down the slope, so that no corner floats.
  site.put(granite,length/2,y-1.6,0,long+.1,3.2,p.span+.1)
  for(const side of [-1,1])site.slope(roof,length/2,side*p.span/4,long+.6,.2,p.span/2+.4,side<0?eaves:eaves+rise,side<0?eaves+rise:eaves)
  for(const end of [-.4,length+.4])for(let j=0;j<4;j++)
    site.put(wall,end,eaves+rise*(j+.5)/4-.08,0,.2,rise/4+.03,p.span*(1-(j+.6)/4))
  if(p.span>5.5){
    site.put(0xa9553c,length*.28,eaves+rise+.35,.6,.6,1.1,.6)
    site.put(iron,length*.28,eaves+rise+.95,.6,.7,.1,.7,'balcony')
  }
}

// San Xaquín: a broad white nave and a square belfry with open sides.
function chapel(area:Area,height:Ground){
  house(area,height,{...church,storeys:1},1)
  const [x,z]=church.tower,{angle}=run(church.a,church.b),y=height(x,z),s=area(x,z,angle)
  if(y<.5)return
  s.put(white,0,y+4,0,3.8,10,3.8)
  s.put(0xdcd6c8,0,y+9.1,0,4.2,.24,4.2)
  for(const u of [-1.5,1.5])for(const v of [-1.5,1.5])s.put(white,u,y+10.4,v,.8,2.6,.8)
  s.put(0x8c7440,0,y+10.3,0,.8,.9,.8)
  s.put(white,0,y+11.9,0,4.2,.5,4.2)
  s.put(0x4a4a46,0,y+13,0,.14,1.8,.14,'balcony')
  s.put(0x4a4a46,0,y+13.2,0,.14,.14,.9,'balcony')
}

// Rubble wall of the road round the village, with its pale parapet.
function wall(area:Area,height:Ground){
  seaWall.slice(1).forEach((b,i)=>{
    const a=seaWall[i],{x,z,angle,length}=run([a[0],a[1]],[b[0],b[1]]),parts=Math.max(2,Math.round(length/6))
    const site=area(x,z,angle)
    for(let k=0;k<parts;k++){
      const t=(k+.5)/parts,u=t*length,crest=a[2]+(b[2]-a[2])*t,q=site.at(u,0),foot=Math.min(height(q.x,q.z),crest)-2
      const tone=noise(q.x*.3,q.z*.3)
      site.put(tone<.35?0x93876f:tone<.7?0xa2967f:0xb0a48b,u,(crest+foot)/2,0,length/parts+.12,crest-foot,.9,'wall')
      site.put(0xd3ccbb,u,crest+.1,0,length/parts+.12,.22,1.1)
    }
  })
}

// Pale shell sand laid on the relief in strips from the back to the water.
function sand(area:Area,height:Ground){
  for(const line of beaches){
    // Walk the back of the beach at even steps and smooth its heading.
    const spots:{x:number,z:number,heading:number}[]=[]
    line.slice(1).forEach((b,i)=>{
      const a=line[i],long=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(long/2)
      for(let k=0;k<n;k++)spots.push({x:a[0]+(b[0]-a[0])*k/n,z:a[1]+(b[1]-a[1])*k/n,heading:Math.atan2(b[0]-a[0],b[1]-a[1])})
    })
    spots.forEach((p,i)=>{
      const near=spots.slice(Math.max(0,i-9),i+10),heading=near.reduce((t,q)=>t+q.heading,0)/near.length
      // v runs out to sea, to the left of the walk.
      const site=area(p.x,p.z,heading+Math.PI/2),fringe=2.5*noise(p.x*.13,p.z*.13),step=5
      for(let v=-fringe;v<80;v+=step){
        const level=(d:number)=>{const q=site.at(0,d),h=height(q.x,q.z);return h>.02?h+.22:-.7}
        const from=level(v),to=level(v+step)
        if(from<0&&to<0)continue
        const wet=Math.min(from,to)<.75
        site.slope(wet?0xa3957a:noise(i*.21,v*.3)<.5?0xc4b799:0xbfb192,0,v+step/2,3.4,.3,step+.3,from,to)
      }
    })
  }
}

// Flat granite, split along the same north to south grain as on the photo.
function reef(area:Area){
  rocks.forEach(([x,z,w,d,h],i)=>{
    const site=area(x,z,-.12)
    site.solid(0,0,w,d)
    const n=Math.max(6,Math.round(w*d/11))
    for(let k=0;k<n;k++){
      const r=noise(k*3.7+i*11,i*2.3),s=noise(k*1.9+5,i*7.1+k),t=noise(k*5.3,i+k*2.7)
      // Higher in the middle, broken at the edges.
      const u=r-.5,v=s-.5,rise=h*(1.25-1.9*Math.hypot(u,v)),q=site.at(u*w*.9,v*d*.9)
      area(q.x,q.z,6.28*noise(k*2.3,i*5.9)).put(t<.3?0x6f6656:t<.7?0x857b68:0x968b75,0,rise*.35,0,3+2.4*t,rise*1.7+1.3,3.4+2.2*r,'rubble')
    }
    // A dark wet foot ties the stones together at the waterline.
    site.put(0x4b483c,0,-.25,0,w*.9,1.1,d*.95,'rubble')
  })
}

/** Exact octagon: four boxes across, each as wide as one of its sides. */
function octagon(area:Area,x:number,z:number,turn:number,c:number,y0:number,y1:number,r:number,kind:Kind='box'){
  for(let i=0;i<4;i++)area(x,z,turn+i*Math.PI/4).put(c,0,(y0+y1)/2,0,2*r*Math.tan(Math.PI/8),y1-y0,2*r,kind)
}

// White tiled walls between granite corners, two galleries and a glazed
// lantern under a white dome: the tower of 1926 on the west front of its house.
function light(area:Area,height:Ground){
  const turn=.066,c=area(lighthouse.x,lighthouse.z,turn),{x,z}=lighthouse
  const earth=Math.max(100,height(x,z)),floor=Math.max(115.2,earth),eaves=floor+4.7
  // The tower of the chart is its lamp; the house reaches east and both ways.
  for(const [u,v,w,d] of [[6.6,-12.6,15.2,14.6],[6.6,10.4,15.2,15.4],[2.2,-1.2,6.4,8.6]] as const){
    c.put(0x85796a,u,floor-2.4,v,w+.5,5.2,d+.5)
    c.put(white,u,floor+2.5,v,w,4.6,d)
    c.put(granite,u,eaves-.1,v,w+.5,.55,d+.5)
    c.put(redTile,u,eaves+.15,v,w+1,d<10?1:2.3,d+1,'hip')
    if(d<10)continue
    for(const i of [-1,1])for(const j of [-1,1])c.put(granite,u+i*w/2,floor+2.3,v+j*d/2,.9,4.7,.9)
    // Arched windows in granite frames, four to a side.
    for(const side of [-1,1]){
      for(let k=0;k<4;k++)opening(c,u+side*(w/2+.03),floor+2.4,v+(k-1.5)*3.5,true)
      for(let k=0;k<3;k++)opening(c,u+(k-1)*4.2,floor+2.4,v+side*(d/2+.03),false)
    }
  }
  c.put(redTile,13,eaves+2,12.5,.6,1.8,.6)
  // Tower: stone foot, eight white panels, cornice and first gallery.
  const shaft=floor+7.4,drum=shaft+2.5
  octagon(area,x,z,turn,0x85796a,earth-5,floor+.3,3)
  octagon(area,x,z,turn,granite,floor+.3,shaft,2.62)
  for(let i=0;i<8;i++){
    const face=area(x,z,turn+i*Math.PI/4)
    face.put(white,0,(floor+.5+shaft)/2,2.6,1.45,shaft-floor-.9,.2)
    face.put(white,0,(shaft+drum)/2+.1,1.92,1.05,drum-shaft-.5,.16)
    for(const h of i%2?[]:[floor+2.4,floor+5.6]){
      face.put(granite,0,h,2.72,.95,1.7,.06,'balcony')
      face.put(glass,0,h,2.76,.6,1.3,.06,'balcony')
    }
    for(const [y,r] of [[shaft+.35,3.25],[drum+.25,2.6]] as const){
      const side=2*r*Math.tan(Math.PI/8)
      for(const h of [.45,.95])face.put(0xe9ebe6,0,y+h,r-.08,side,.06,.06,'balcony')
      for(const u of [-.5,0])face.put(0xe9ebe6,u*side,y+.5,r-.08,.07,1,.07,'balcony')
    }
    // Glazing of the lantern, with its crossed bars.
    face.put(0xeef0ec,0,drum+1.65,1.72,.09,2.6,.09)
    face.put(0xeef0ec,.66,drum+1.65,1.7,.1,2.6,.1)
  }
  octagon(area,x,z,turn,granite,shaft-.35,shaft+.35,3.3)
  octagon(area,x,z,turn,granite,shaft+.35,drum,1.95)
  octagon(area,x,z,turn,granite,drum-.2,drum+.25,2.7)
  octagon(area,x,z,turn,0xeef0ec,drum+.25,drum+.8,1.8)
  octagon(area,x,z,turn,0x6f8f98,drum+.8,drum+2.9,1.62,'pane')
  for(const [r,h] of [[1.95,0],[1.75,.35],[1.4,.75],[.9,1.08],[.35,1.4]])octagon(area,x,z,turn,0xf1f2ee,drum+2.85+h,drum+3.3+h,r)
  c.put(0xd9dcda,0,drum+5.2,0,.08,1.3,.08,'balcony')
  // Walled garden, and the sheds by the drive.
  const fence:P[]=[[-17224,-15416],[-17105,-15426],[-17098,-15376],[-17098,-15349],[-17144,-15349],[-17173,-15376],[-17224,-15416]]
  fence.slice(1).forEach((b,i)=>{
    const r=run(fence[i],b),parts=Math.ceil(r.length/8),s=area(r.x,r.z,r.angle)
    for(let k=0;k<parts;k++){
      const q=s.at((k+.5)*r.length/parts,0)
      s.put(0xa69b86,(k+.5)*r.length/parts,height(q.x,q.z)+.3,0,r.length/parts+.1,1.9,.5)
    }
  })
  house(area,height,{a:[-17102,-15385],b:[-17102,-15374],span:4.2,eaves:3,storeys:1},0)
}
function opening(c:Site,u:number,y:number,v:number,across:boolean){
  const box=(tint:number,h:number,w:number,t:number,dy=0)=>across?c.put(tint,u,y+dy,v,t,h,w,'balcony'):c.put(tint,u,y+dy,v,w,h,t,'balcony')
  box(granite,2.4,1.5,.12)
  box(granite,.4,1,.12,1.35)
  box(0xe9eae4,2,1.02,.18)
  box(glass,1.8,.38,.22)
}

// Os Camoucos: a red tower on the shoal that closes the channel to the north.
function beaconTower(area:Area){
  const {x,z}=camoucos,s=area(x,z,0)
  s.solid(0,0,9,9)
  s.put(0x6b6455,0,-.2,0,11,2.2,10,'rubble')
  s.put(0x857a66,1.5,.2,-1,7,2.4,7,'rubble')
  octagon(area,x,z,0,0xa9a293,-1,2.6,2.5)
  octagon(area,x,z,0,0xb4342a,2.6,10.4,1.35)
  octagon(area,x,z,0,0xd8d5ca,10.4,10.7,1.9)
  octagon(area,x,z,0,0xb4342a,10.7,12.3,.45)
  for(let i=0;i<8;i++)area(x,z,i*Math.PI/4).put(0xd8d5ca,0,11.2,1.8,1.4,.07,.07,'balcony')
}

function boats(area:Area,height:Ground){
  {
    const {x,z,size,beam}=ferry,b=area(x,z,-Math.PI/2+.005,true)
    b.solid(0,0,beam,size)
    b.put(0xf1f1ec,0,.95,0,beam,2.5,size,'hull')
    b.put(0x1f4f86,0,.5,0,beam+.05,.5,size*.97,'hull')
    b.put(white,0,3,.06*size,beam*.84,2.1,size*.62)
    b.put(glass,0,3.3,.06*size,beam*.855,.9,size*.58,'pane')
    b.put(0x1f4f86,0,4.1,.06*size,beam*.87,.14,size*.64)
    b.put(white,0,5.1,-.16*size,beam*.62,1.9,size*.16)
    b.put(glass,0,5.4,-.165*size,beam*.64,.7,size*.16,'pane')
    b.put(white,0,6.1,-.15*size,beam*.68,.12,size*.2)
    b.put(0xd9dcda,0,7.6,-.12*size,.14,3,.14)
    for(const side of [-1,1]){
      b.put(0xe3e5e0,side*beam*.41,5.1,.16*size,.06,.06,size*.42,'balcony')
      b.put(0xe3e5e0,side*beam*.41,4.65,.16*size,.06,.06,size*.42,'balcony')
      for(let i=0;i<7;i++)b.put(0xe3e5e0,side*beam*.41,4.65,(-.04+.066*i)*size,.06,1,.06,'balcony')
    }
    for(let i=0;i<5;i++)b.put(0x2b6ca3,0,4.5,(.02+.075*i)*size,beam*.6,.4,.5,'balcony')
    for(const k of [-.3,0,.3])b.put(0xe0672c,beam*.3,6.4,(-.15+k*.2)*size,.7,.5,.7,'balcony')
  }
  {
    const {x,z,size}=yacht,b=area(x,z,.5,true)
    b.solid(0,0,3.2,size)
    b.put(white,0,.4,0,3.2,1.4,size,'hull')
    b.put(white,0,1.2,-.05*size,1.9,.5,size*.4)
    b.put(glass,0,1.25,-.05*size,1.94,.18,size*.32,'pane')
    b.put(0xd9dcda,0,7.4,-.1*size,.14,12.4,.16)
    b.put(0x24486a,0,2.4,.1*size,.3,.34,.36*size)
  }
  // Dornas and skiffs hauled up on the sand beside the root of the pier.
  for(const [i,[x,z,a]] of ([[-16757,-14801.5,1.4],[-16754,-14803.5,1.7],[-16760,-14810,1.2],[-16779,-14822,1.5],[-16778,-14824.5,1.6],[-16763,-14816,.9]] as const).entries()){
    const y=height(x,z)
    if(y<.3)continue
    const b=area(x,z,a)
    b.put([white,0x2d5a7c,0xc9603a,white,0xe7e9e4,0x3f7f6a][i],0,y+.4,0,1.5,.8,4.2,'hull')
    b.put(0x8a6a4a,0,y+.72,.3,1,.05,2.2,'balcony')
  }
}

// Gorse, pines and boulders that the flight of 2009 took for houses, checked
// one by one on the photo of 2023. What stays standing is a real roof.
const thickets:readonly P[]=[
  [-16830,-16983],[-16269,-16630],[-17218,-15546],[-17379,-15525],[-17388,-15459],[-17400,-15458],[-17407,-15380],[-17419,-15356],[-17423,-15328],[-16905,-15322],[-17476,-15306],[-16934,-15287],
  [-16925,-15284],[-17470,-15262],[-16898,-15256],[-16922,-15254],[-16928,-15246],[-16965,-15243],[-16977,-15241],[-16958,-15240],[-16941,-15239],[-16963,-15231],[-17167,-15218],[-16836,-15217],
  [-17560,-15210],[-16879,-15209],[-17454,-15202],[-16882,-15194],[-16871,-15187],[-16870,-15177],[-16820,-15176],[-16934,-15169],[-16813,-15157],[-16784,-15130],[-16792,-15120],[-16804,-15112],
  [-16800,-15106],[-16645,-15067],[-16754,-15018],[-16832,-14948],[-17164,-14941],[-17108,-14930],[-16825,-14921],[-17752,-14907],[-17104,-14895],[-17238,-14796],[-17230,-14790],[-17238,-14786],
  [-17223,-14762],[-17210,-14760],[-17220,-14754],[-17211,-14750],[-17199,-14742],[-17228,-14734],[-17203,-14720],[-17278,-14720],[-17171,-14719],[-17294,-14698],[-17270,-14690],[-16960,-14676],
  [-16834,-14665],[-17279,-14644],[-17274,-14639],[-17266,-14636],[-17192,-14607],[-17373,-14595],[-17214,-14568],[-17096,-14482],[-17110,-14458],[-16908,-14452],[-17073,-14433],[-16954,-14382],
  [-16894,-14362],[-16893,-14345],[-16970,-14344],[-16986,-14339],[-17187,-14213],[-16972,-14154],[-17108,-14153],[-17016,-14129],[-17058,-14120],[-17091,-14109],[-17124,-14097],[-17090,-14056],
  [-17055,-14030],[-17038,-14022],[-17050,-14010],[-17021,-13986],[-17077,-13872],[-17088,-13828],[-17082,-13824],[-17098,-13772],[-17118,-13756],[-17118,-13750],[-17116,-13746],[-17108,-13742],
  [-17130,-13730],[-17103,-13708],[-17676,-13546],[-17232,-13519],[-17206,-13514],[-17238,-13508],[-17492,-13505],[-17198,-13501],[-17662,-13500],[-17214,-13498],[-17240,-13496],[-17182,-13487],
  [-17168,-13485],[-17210,-13483],[-17176,-13482],[-17645,-13480],[-17200,-13478],[-17478,-13468],[-17242,-13440],[-17230,-13439],[-17284,-13422],[-17212,-13406],[-17302,-13368],[-17290,-13343],
  [-17483,-13332],[-17204,-13328],[-17202,-13322],[-17277,-13318],[-17267,-13311],[-17204,-13310],[-17257,-13309],[-17182,-13297],[-17657,-13296],[-17249,-13243],[-17664,-13182],[-17137,-13136],
  [-17237,-12485]
]
const along=(p:{a:P,b:P,span:number})=>{
  const n=Math.max(1,Math.round(run(p.a,p.b).length/8))
  return Array.from({length:n},(_,i)=>({x:p.a[0]+(p.b[0]-p.a[0])*(i+.5)/n,z:p.a[1]+(p.b[1]-p.a[1])*(i+.5)/n,r:p.span/2+2}))
}

export const ons:Zone={
  name:'Illa de Ons',...at(42.381,-8.932),reach:6000,
  starts:[
    {name:'Illa de Ons',note:'El muelle y la playa de Area dos Cans',...at(42.3775,-8.92),look:275}
  ],
  beacons:[
    {name:'Illa de Ons',...lighthouse,y:127,colour:'white',rhythm:flashes(4,24,.4,3.6),focal:127,range:'25'},
    {name:'Os Camoucos',...camoucos,y:12,colour:'red',rhythm:flashes(3,18),focal:12,range:'8'},
    {name:'Almacén · Ons',x:-16551,z:-14809,y:9,colour:'red',rhythm:flashes(1,4),focal:9,range:'3'}
  ],
  landmarks:[
    {name:'Faro de Ons',...lighthouse,y:125},
    {name:'Praia de Melide',x:-16250,z:-16245,y:3},
    {name:'O Curro · Ons',x:-16782,z:-14745,y:16}
  ],
  patches:['ons-melide.bin','ons-faro.bin','ons-centulo.bin'],
  pads:[
    ...houses.flatMap(along),...along(church),
    // The village quarter as the flight merged it, and the lighthouse.
    {x:-16800,z:-14745,r:46},{x:-16835,z:-14715,r:22},{x:-16900,z:-14712,r:20},{x:-16941,z:-14705,r:16},{x:-16790,z:-14788,r:24},
    {x:-17146,z:-15394,r:24},{x:-17101,z:-15398,r:28},
    ...thickets.map(([x,z])=>({x,z,r:1})),
    // Nobody lives on Onza.
    {x:-17050,z:-11300,r:850}
  ],
  works
}
