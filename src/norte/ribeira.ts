import type {Area,Zone} from './zone.ts'
import {at,flashes,groups,quick} from './at.ts'
import {noise} from '../noise.ts'
import {outfit} from '../moored.ts'

// Ribeira, Palmeira, Aguiño, Sálvora and Corrubedo. Edges of quays, moles and
// pontoons, plans of the sheds and the berths of the fleet are read on the 2023
// orthophoto and the 2 m relief of the Xunta (© Instituto de Estudos do
// Territorio. Xunta de Galicia); some pontoons come from OpenStreetMap (ODbL).
// Shapes of the lighthouses after The Lighthouse Directory. Heights of sheds,
// colours, doors and superstructures are scenery, not surveyed.
type P=readonly [x:number,z:number]
type Ground=(x:number,z:number)=>number
const white=0xf1efe6,concrete=0xb9b6ab,steel=0x7d8686,glass=0x23424a,granite=0xa79e8e,dark=0x30363a
const clay=0xa9694e,zinc=0xb9c2c6,blue=0x6f9fc4

/** Frame along a segment: u forward from the first point, v to the right.
 *  Quays are written with the sea on the left. */
const run=(a:P,b:P)=>({x:a[0],z:a[1],angle:Math.atan2(a[1]-b[1],b[0]-a[0]),length:Math.hypot(b[0]-a[0],b[1]-a[1])})
const legs=(line:readonly P[])=>line.slice(1).map((b,i)=>run(line[i],b))

// Seaward edge of each quay, with the sea on the left, its depth and its top.
const quays:{line:P[],depth:number,top:number}[]=[
  // Ribeira. The fish hall platform, the western quay and its long pier.
  {line:[[-21459,-35289],[-21514,-35196]],depth:12,top:4.2},
  {line:[[-21520,-35196],[-21620,-35252]],depth:12,top:4.2},
  {line:[[-21617,-35252],[-21675,-35247]],depth:12,top:4.1},
  {line:[[-21673,-35250],[-21663,-35027]],depth:12,top:4.1},
  {line:[[-21666,-35026],[-21553,-35054]],depth:14,top:4.1},
  {line:[[-21555,-35054],[-21506,-35021]],depth:16,top:4.1},
  {line:[[-21506,-35021],[-21515,-35006]],depth:10,top:4.1},
  {line:[[-21529,-35014],[-21664,-34983]],depth:14,top:4.1},
  {line:[[-21662,-34986],[-21656,-34900],[-21651,-34846]],depth:12,top:3.9},
  {line:[[-21653,-34845],[-21616,-34851]],depth:10,top:3.6},
  {line:[[-21616,-34851],[-21595,-34637]],depth:12,top:3.5},
  {line:[[-21597,-34636],[-21552,-34641]],depth:9,top:3.5},
  {line:[[-21502,-34572],[-21478,-34578]],depth:7,top:3.6},
  // The eastern mole, from its root to the head.
  {line:[[-21470,-34576],[-21472,-34722]],depth:8,top:3.9},
  {line:[[-21478,-34700],[-21478,-34720],[-21447,-34722]],depth:12,top:4.1},
  {line:[[-21447,-34720],[-21450,-34868],[-21370,-34917],[-21367,-35166]],depth:13,top:4.4},
  // Marina: esplanade of the club and the inner side of its mole.
  {line:[[-21572,-35405],[-21462,-35328]],depth:10,top:3.9},
  {line:[[-21464,-35327],[-21392,-35419],[-21417,-35440]],depth:8,top:3.9},
  {line:[[-21650,-35447],[-21570,-35404]],depth:5,top:3.6},
  // Palmeira.
  {line:[[-18852,-37270],[-18800,-37301],[-18790,-37315]],depth:13,top:3.5},
  {line:[[-18921,-37258],[-18938,-37316],[-18903,-37330]],depth:7,top:3.3},
  // Aguiño: the long fishing quay and the inner wall by the two jetties.
  {line:[[-23952,-30708],[-23850,-30645]],depth:13,top:3.9},
  {line:[[-23852,-30645],[-23812,-30638],[-23706,-30573]],depth:15,top:3.9},
  {line:[[-23927,-30788],[-23936,-30752]],depth:8,top:3.3},
  {line:[[-23943,-30737],[-23952,-30706]],depth:8,top:3.5},
]
// Jetties built in the water, on their axis: from the shore outwards.
const moles:{from:P,to:P,width:number,top:number}[]=[
  {from:[-21363.5,-35160],to:[-21363.5,-35191],width:7,top:4.3},
  {from:[-21660,-34903],to:[-21598,-34919],width:5,top:3.2},
  {from:[-21657,-34872],to:[-21596,-34889],width:5,top:3.2},
  {from:[-21652,-34846],to:[-21601,-34855],width:5,top:3.2},
  {from:[-21580,-35396],to:[-21569,-35421],width:7,top:3.4},
  {from:[-23955,-30803],to:[-23870,-30777],width:10,top:3.2},
  {from:[-23942,-30745],to:[-23881,-30730],width:10,top:3.2},
  {from:[-22537,-25197],to:[-22578,-25256],width:11,top:3.1},
  {from:[-18856,-37270],to:[-18862,-37308],width:5,top:3},
  {from:[-18862,-37306],to:[-18888,-37335],width:5,top:3},
  // The bent mole of Corrubedo.
  {from:[-28326,-36536],to:[-28248,-36499],width:5,top:4.2},
  {from:[-28251,-36499],to:[-28222,-36497],width:6,top:4.2},
  {from:[-28226,-36497],to:[-28158,-36511],width:7,top:4.2},
  // The short mole of Aguiño, beside the boatyard.
  {from:[-23770,-30937],to:[-23748,-30924],width:9,top:3.8},
  {from:[-23753,-30928],to:[-23665,-30817],width:9,top:3.8}
]
// Armour stone with the sea on the left: outline of the crest, height of the
// crest, rows down the face and height of the wave wall behind it, if any.
const armour:{line:P[],top:number,rows:number,wall:number}[]=[
  {line:[[-21357,-35167],[-21312,-35161],[-21311,-34890],[-21322,-34876],[-21407,-34823],[-21418,-34804],[-21416,-34717],[-21456,-34668],[-21459,-34562]],top:4.4,rows:5,wall:1.1},
  {line:[[-21417,-35440],[-21409,-35449],[-21385,-35447],[-21373,-35429],[-21461,-35302]],top:3.9,rows:5,wall:1},
  {line:[[-23706,-30562],[-23690,-30552],[-23694,-30536],[-23708,-30534],[-23840,-30615],[-23884,-30621],[-23949,-30510],[-24077,-30587]],top:3.9,rows:6,wall:2.4},
  {line:[[-23761,-30940],[-23658,-30822],[-23662,-30812],[-23672,-30816],[-23758,-30917]],top:3.2,rows:3,wall:0},
  {line:[[-18788,-37314],[-18779,-37298],[-18850,-37257]],top:3.3,rows:5,wall:1.2},
  {line:[[-28153,-36514],[-28155,-36506],[-28225,-36492],[-28250,-36494]],top:3.2,rows:3,wall:0},
  {line:[[-22576,-25263],[-22569,-25257],[-22528,-25198]],top:2.2,rows:3,wall:0}
]
/** Long sheds: ends of the ridge, span, eaves, walls, roof. */
const sheds:{a:P,b:P,span:number,eaves:number,wall:number,roof:number}[]=[
  {a:[-21641,-35409],b:[-21706,-35307],span:22,eaves:7,wall:0xdcdcd4,roof:0xd3d6d2},
  {a:[-21609,-35386],b:[-21682,-35280],span:19,eaves:7,wall:0xdcdcd4,roof:0xcfd2ce},
  {a:[-21587,-35352],b:[-21632,-35283],span:20,eaves:7,wall:white,roof:0xc4c9c8},
  // The new fish hall, in three bays.
  {a:[-21597,-35321],b:[-21502,-35256],span:22.5,eaves:8,wall:0xc9ced0,roof:0xa9b0b2},
  {a:[-21609,-35302],b:[-21514,-35237],span:22.5,eaves:8,wall:0xc9ced0,roof:0xb2b8b8},
  {a:[-21621,-35283],b:[-21526,-35218],span:22.5,eaves:8,wall:0xc9ced0,roof:0xa9b0b2},
  {a:[-21707,-35253],b:[-21705,-35222],span:33,eaves:7,wall:white,roof:0xe4e6e2},
  {a:[-21704,-35215],b:[-21701,-35171],span:33,eaves:7,wall:white,roof:0xe7e9e6},
  // The old fish hall along the western quay.
  {a:[-21701,-35141],b:[-21697,-35022],span:21,eaves:7.2,wall:0xd9dfe2,roof:0xc3cede},
  {a:[-21680,-35141],b:[-21676,-35022],span:21,eaves:7.2,wall:0xd9dfe2,roof:0xbccadb},
  {a:[-21677,-34980],b:[-21673,-34904],span:23,eaves:5,wall:0xe3d8c6,roof:clay},
  {a:[-21713,-34978],b:[-21712,-34945],span:13,eaves:3.6,wall:white,roof:0x6c6766},
  {a:[-21711,-34937],b:[-21710,-34907],span:11,eaves:3.6,wall:white,roof:0x6c6766},
  // On the pier: net stores under tile and the ice factory.
  {a:[-21649,-35017],b:[-21593,-35031],span:15,eaves:5.5,wall:0xe9e1d0,roof:clay},
  {a:[-21592,-35031],b:[-21563,-35038],span:18,eaves:9,wall:0xdedcd3,roof:0xc6c3ba},
  {a:[-21336,-34977],b:[-21335.5,-34936],span:12,eaves:5,wall:white,roof:0xeeeeea},
  {a:[-21346,-34929],b:[-21345,-34911],span:12,eaves:5,wall:white,roof:blue},
  {a:[-21422,-34871],b:[-21410,-34852],span:11,eaves:5,wall:white,roof:0xe4e6e2},
  {a:[-21372,-34891],b:[-21355,-34900],span:11,eaves:5,wall:white,roof:0x91b2cb},
  // Aguiño: fish market, ice factory and the stores of the shellfishers.
  {a:[-23967,-30695],b:[-23987,-30656],span:26,eaves:6,wall:white,roof:0x5f9dbd},
  {a:[-23988,-30643],b:[-24006,-30612],span:20,eaves:6.5,wall:white,roof:0xeeeeea},
  {a:[-23972,-30614],b:[-23920,-30585],span:28,eaves:7,wall:0xdfe3e2,roof:0x8fabc8},
  {a:[-23963,-30570],b:[-23940,-30556],span:21,eaves:6,wall:white,roof:0xe9eae6}
]
// The boats alongside on the photograph: x, z, heading of the bow (degrees
// clockwise from north), length and livery.
const fleet:readonly (readonly [x:number,z:number,bow:number,size:number,paint:number])[]=[
  [-21668,-35233,357,29,0x2f7a63],[-21665,-35190,357,29,0x3f8f86],[-21662.5,-35153,357,27,0x2d5a7c],[-21654.5,-35153,357,28,0x2f7a5a],
  [-21660,-35106,357,30,0xb5463a],[-21651.5,-35105,357,29,0xd9d4c4],[-21657.5,-35057,357,29,0x254862],[-21649,-35057,357,28,0x8a8f6c],
  [-21617,-35044.5,76,28,0x2f7a5a],[-21619,-35053,76,28,0x3f8f86],[-21581,-35055,256,26,0x3b86a8],[-21648,-35035.5,76,18,0xd9d4c4],
  [-21530,-35043.5,124,27,0xd9d4c4],[-21516.5,-35034,124,18,0xa33a30],
  [-21614,-34988,257,14,0x2d5a7c],[-21590,-34993,257,16,0xd9d4c4],[-21568,-34998.5,257,16,0xa33a30],[-21544,-35004,77,26,0xd9dbd2],[-21546,-34995.5,77,22,0x3f8f86],
  [-21657,-34965,357,10,white],[-21655.5,-34943,357,14,0xa33a30],[-21653,-34923,357,12,0xd9b45a],[-21632.5,-34976,350,15,white],[-21625.5,-34977,350,16,0xe0672c],
  [-21458,-35268,213,31,0x2f7a63],[-21483,-35229,213,28,0xd9d4c4],[-21503.5,-35202,33,26,0x3b86a8],[-21603,-35238.5,299,26,0x2f7a5a],
  [-21371.5,-35047,0,40,0xdfe3e2],[-21429,-34886,59,34,0xd9d4c4],
  [-21454,-34851,0,32,0xc8cfc9],[-21462.5,-34850,0,33,0xd9d4c4],[-21453,-34812,0,29,0x4f9a78],[-21461,-34812,0,24,0x3f8f86],[-21452.5,-34779,0,20,0x56a36f],
  [-21450.5,-34742,0,11,white],[-21494,-34738,0,15,0x2f7a5a],[-21486.5,-34737,0,17,white],[-21475,-34738,0,16,0xd9d4c4],[-21467,-34738,0,15,0x2d5a7c],
  [-23869,-30661.5,122,8,white],[-23847,-30649.5,98,13,white],[-23827,-30645.5,98,12,0xd9d4c4],[-23803,-30636,122,20,0xd9d4c4],[-23776,-30619.5,122,16,white],[-23751,-30604.5,122,19,0x3b86a8],[-23727,-30589.5,122,15,0x2f7a5a]
]
// Pontoons: from the shore to the end, fingers and boats on both sides. The
// old ones hold wooden and shellfishing boats; the marina, sailing yachts.
const pontoons:{from:P,to:P,pitch:number,size:number,sail:boolean,width?:number}[]=[
  {from:[-21608,-34838],to:[-21519,-34846],pitch:6,size:8,sail:false},
  {from:[-21608,-34797],to:[-21526,-34805],pitch:4.1,size:7.4,sail:false},
  {from:[-21605,-34763],to:[-21526,-34771],pitch:3.9,size:7,sail:false},
  {from:[-21602,-34734],to:[-21534,-34741],pitch:3.9,size:7,sail:false},
  {from:[-21598,-34702],to:[-21543,-34708],pitch:3.9,size:7,sail:false},
  {from:[-21595,-34675],to:[-21552,-34679],pitch:3.9,size:7,sail:false},
  {from:[-21592,-34652],to:[-21552,-34657],pitch:3.9,size:7,sail:false},
  {from:[-21450,-35335],to:[-21548,-35408],pitch:4.1,size:8.5,sail:true},
  {from:[-21431,-35361],to:[-21552,-35443],pitch:4.3,size:9.5,sail:true},
  {from:[-21410,-35389],to:[-21531,-35478],pitch:4.5,size:10.5,sail:true},
  {from:[-21404,-35443],to:[-21484,-35503],pitch:5,size:11,sail:true},
  {from:[-18801,-37301],to:[-18829,-37352],pitch:200,size:6,sail:false},
  {from:[-18813,-37327],to:[-18840,-37312],pitch:3.6,size:6.5,sail:false},
  {from:[-18825,-37346],to:[-18853,-37330],pitch:3.6,size:6.5,sail:false}
]
// Floating breakwaters, without berths.
const barriers:[P,P,number][]=[[[-21397,-35467],[-21431,-35538],4],[[-21579,-34892],[-21499,-34897],4],[[-21499,-34721],[-21460,-34726],3]]
// Open boats at their buoys: Corrubedo, Aguiño, Palmeira and the beach of Coroso.
const moored:readonly P[]=[
  [-28187,-36703],[-28155,-36702],[-28218,-36687],[-28195,-36687],[-28175,-36688],[-28209,-36670],[-28234,-36668],[-28222,-36669],[-28245,-36660],[-28178,-36665],[-28142,-36674],[-28235,-36651],[-28163,-36652],[-28143,-36652],[-28246,-36643],[-28215,-36641],[-28199,-36639],[-28175,-36645],[-28259,-36637],[-28181,-36630],[-28150,-36631],[-28265,-36625],[-28240,-36621],[-28214,-36621],[-28201,-36620],[-28259,-36614],[-28217,-36596],[-28202,-36598],
  [-23796,-30821],[-23822,-30781],[-23807,-30776],[-23798,-30771],[-23781,-30755],[-23815,-30759],[-23793,-30744],[-23798,-30712],[-23763,-30704],[-23921,-30779],[-23906,-30772],[-23922,-30764],[-23918,-30755],[-23932,-30726],[-23750,-30728],[-23772,-30795],
  [-18867,-37296],[-18866,-37289],[-18879,-37318],
  [-21545,-35552],[-21574,-35497],[-21552,-35524]
]

export const ribeiraWorks={quays,moles,fleet,pontoons,sheds,moored}

const lights={
  corrubedo:at(42.57627,-9.09009),salvora:at(42.46589,-9.01313),rua:at(42.54927,-8.93962),
  sargo:at(42.50551,-9.00815),sagres:at(42.5087,-9.04945),aguino:at(42.51867,-9.01597),
  ribeira:at(42.56046,-8.9875),llagareos:at(42.55736,-8.98331)
}

function works(area:Area,height:Ground){
  for(const q of quays)for(const {x,z,angle,length} of legs(q.line)){
    const site=area(x,z,angle)
    site.quay(length/2,q.depth/2,length,q.depth,q.top)
    for(let u=6;u<length-2;u+=14){
      site.put(dark,u,q.top+.42,.9,.42,.5,.42,'balcony')
      site.put(0x23282a,u+5,q.top-1.3,-.2,.9,1.5,.42,'balcony')
    }
    for(let u=20;u<length-4;u+=42)lamp(site,u,q.depth-1.2,q.top)
  }
  for(const m of moles){
    const {x,z,angle,length}=run(m.from,m.to),site=area(x,z,angle)
    site.quay(length/2,0,length,m.width,m.top)
    for(let u=5;u<length;u+=12)for(const side of [-1,1])site.put(dark,u,m.top+.38,side*(m.width/2-.6),.36,.45,.36,'balcony')
  }
  for(const a of armour)stones(area,height,a)
  // The slipway of Corrubedo runs down into the harbour.
  const ramp=run([-28352,-36614],[-28240,-36573]),slip=area(ramp.x,ramp.z,ramp.angle+Math.PI/2)
  slip.slope(0xb4b0a4,0,ramp.length/2,9,1.6,ramp.length,2.9,-1.4)
  area(ramp.x,ramp.z,ramp.angle).solid(ramp.length/2,0,ramp.length,9)
  for(const s of sheds)shed(area,height,s)
  clubhouse(area,height)
  for(const [x,z,bow,size,paint] of fleet)trawler(area,x,z,-bow*Math.PI/180,size,paint)
  for(const p of pontoons)pontoon(area,height,p)
  for(const [a,b,width] of barriers){
    const {x,z,angle,length}=run(a,b),site=area(x,z,angle,true)
    site.solid(length/2,0,length,width)
    site.put(0x8f9692,length/2,.35,0,length,1,width)
    site.put(concrete,length/2,.88,0,length-.3,.08,width-.3)
  }
  moored.forEach(([x,z],i)=>{
    if(height(x,z)!==0)return
    const r=noise(x*.31,z*.27),size=4.4+2*r
    dory(area(x,z,.9+.5*r,true),size,i)
  })
  boatyard(area,height)
  quayside(area,height)
  lighthouses(area,height)
  salvora(area,height)
}

type Site=ReturnType<Area>

function lamp(site:Site,u:number,v:number,top:number){
  site.put(steel,u,top+4.2,v,.16,8.4,.16,'balcony')
  site.put(steel,u,top+8.4,v-.9,.1,.1,1.9,'balcony')
  site.put(0xdfe3df,u,top+8.33,v-1.7,.3,.12,.7,'balcony')
}

// Three to six rows of broken blocks from the crest to below the water.
function stones(area:Area,height:Ground,a:typeof armour[number]){
  legs(a.line).forEach(({x,z,angle,length},k)=>{
    const site=area(x,z,angle),reach=a.rows*1.15+1
    site.solid(length/2,-reach/2+.6,length,reach)
    if(a.wall){
      site.put(concrete,length/2,a.top+a.wall/2-.4,1,length+.5,a.wall+.8,.8,'wall')
      site.put(0xc9c6bb,length/2,a.top+a.wall+.06,1,length+.6,.14,1)
    }
    const step=1.75
    for(let j=0;j<a.rows;j++)for(let i=0;i*step<length+1;i++){
      const r=noise(i*5.3+3+k*17,j*7.9+x*.1),s=noise(i*2.9+k,j*4.3+2),t=noise(i*8.1+6,j*1.7+k*3)
      const q=site.at(i*step+.9*(s-.5),.5-1.15*j-.7*r)
      if(j&&height(q.x,q.z)>a.top)continue
      area(q.x,q.z,6.28*t).put(j>a.rows-3?(s<.5?0x4c4a42:0x5a564c):r<.35?0x8b8375:s<.5?0xa59b8b:0x938a7b,0,a.top-.5-(a.top+.7)*j/a.rows+.35*(t-.5),0,
        1.3+1.3*r,1+.9*s,1.3+1.1*t,'rubble')
    }
  })
}

function shed(area:Area,height:Ground,s:typeof sheds[number]){
  const {x,z,angle,length}=run(s.a,s.b),site=area(x,z,angle),mid=site.at(length/2,0)
  const y=Math.max(3.2,height(mid.x,mid.z))+.05,rise=s.span*.13,ridge=y+s.eaves+rise
  site.solid(length/2,0,length,s.span)
  site.put(s.wall,length/2,y+s.eaves/2-.5,0,length,s.eaves+1,s.span)
  site.put(0x9c9a92,length/2,y+.25,0,length+.1,1,s.span+.1)
  // `slope` runs along v, which is across the ridge here.
  for(const side of [-1,1])site.slope(s.roof,length/2,side*s.span/4,length+.9,.2,s.span/2+.3,side<0?y+s.eaves:ridge,side<0?ridge:y+s.eaves)
  for(const end of [0,length])for(let j=0;j<5;j++)
    site.put(s.wall,end?end-.12:.12,y+s.eaves+rise*(j+.5)/5-.1,0,.22,rise/5+.04,s.span*(1-(j+.55)/5))
  // Gutters, loading doors and a strip of glass under the eaves.
  for(const side of [-1,1]){
    const v=side*(s.span/2+.05)
    site.put(0x8d9493,length/2,y+s.eaves-.06,v+side*.1,length+.5,.2,.22,'balcony')
    for(let u=4;u<length-3;u+=8.5){
      const door=Math.round(u/8.5)%2===0
      if(door)site.put(s.roof===clay?0x4d6b57:0x4f7fa3,u,y+1.9,v,4,3.8,.1,'balcony')
      else site.put(steel,u,y+1.15,v,1.1,2.3,.1,'balcony')
      site.put(glass,u+4,y+s.eaves-1.3,v,3.2,1,.08,'pane')
    }
  }
}

// The sailing club between the marina and the fishing port.
function clubhouse(area:Area,height:Ground){
  const {x,z,angle,length}=run([-21505,-35347],[-21470,-35323]),site=area(x,z,angle),y=Math.max(3.8,height(x+18,z+12))
  site.solid(length/2,0,length,10)
  site.put(white,length/2,y+3.3,0,length,6.9,9)
  site.put(0x3d4b52,length/2,y+6.95,0,length+1.2,.35,10.4)
  site.put(0xd9d6cc,length/2,y+3.55,-5.1,length,.22,1.6)
  for(let u=2;u<length-1;u+=3.4)for(const level of [1.7,5.1])for(const side of [-1,1])
    site.put(glass,u,y+level,side*4.53,2.5,1.9,.1,'pane')
}

/** Inshore trawler or purse seiner, bow towards local −v. */
function trawler(area:Area,x:number,z:number,angle:number,size:number,paint:number){
  const boat=area(x,z,angle,true),beam=size<12?size*.3:Math.min(7.4,2.2+size*.17),h=.55+size*.115,y=.1+.036*size,deck=y+.34*h
  boat.solid(0,0,beam,size)
  boat.put(paint,0,y,0,beam,h,size,'hull')
  // Raised forecastle, wheelhouse with its band of glass, and the funnel.
  const house=.27*size,high=size>20?4.6:size>12?3.1:2.1,aft=size>20?-.06*size:-.12*size
  boat.put(white,0,deck+high*.27,aft,beam*.66,high*.56+.3,house)
  boat.put(white,0,deck+high*.76,aft-.03*size,beam*.56,high*.48,house*.62)
  boat.put(glass,0,deck+high*.84,aft-.03*size,beam*.575,high*.17,house*.635,'pane')
  boat.put(0xe3e1d7,0,deck+high+.06,aft-.03*size,beam*.64,.14,house*.74)
  for(const side of [-1,1])for(let i=0;i<3;i++)
    boat.put(glass,side*beam*.332,deck+high*.3,aft+(i-1)*house*.28,.05,.34,.5,'balcony')
  // Forecastle, higher and finer, so that the sheer rises to the bow.
  const fore=.36*size
  boat.put(paint,0,deck+.1*h,-size/2+fore/2,beam*.84,h*.42,fore,'hull')
  // Mast with its crosstrees and radar, and the stern gantry.
  const mast=.3*size,step=aft-house*.1
  boat.put(0xd8d4c6,0,deck+high+mast/2,step,.16+.004*size,mast,.16+.004*size)
  boat.put(0xd8d4c6,0,deck+high+mast*.62,step,beam*.5,.1,.1,'balcony')
  boat.put(white,0,deck+high+.75,aft-.1*size,1.5,.18,.24,'balcony')
  if(size<12)return
  const post=.4*size,top=size>20?4.2:2.9
  for(const side of [-1,1])boat.put(0xd19a3a,side*beam*.3,deck+top/2,post,.2,top,.2)
  boat.put(0xd19a3a,0,deck+top,post,beam*.66,.24,.24)
  boat.put(0x2f6f63,0,deck+.75,.27*size,beam*.46,1.3,1.3)
  boat.put(0x8d6b3c,0,deck+.35,.33*size,beam*.56,.6,.08*size)
  // Bulwark rails forward and tyres along the side.
  for(const side of [-1,1]){
    boat.put(steel,side*beam*.36,deck+1.15,-.27*size,.06,.06,.2*size,'balcony')
    for(let i=0;i<4;i++)boat.put(0x1d2224,side*(beam*.5+.04),deck-.5,(-.15+.14*i)*size,.24,.75,.75,'balcony')
  }
}

// Wooden dorna or small shellfishing boat.
const tints=[white,0x2d5a7c,0xe4e9e6,0xb5463a,white,0x3f7f6a,0xe8dcc0,white]
function dory(boat:Site,size:number,i:number){
  boat.solid(0,0,size*.34,size)
  boat.put(tints[i%tints.length],0,.25,0,size*.34,.95,size,'hull')
  if(i%3===0){
    boat.put(white,0,.95,.02*size,size*.2,.85,size*.24)
    boat.put(glass,0,1.1,.02*size,size*.207,.32,size*.2,'pane')
  }else for(const v of [-.16,.08,.26])boat.put(0x8a6a4a,0,.62,v*size,size*.26,.05,.24,'balcony')
  if(i%2)boat.put(0x23292c,0,.75,size*.51,.34,.75,.42,'balcony')
  boat.put(0xe8662d,0,.2,-size/2-1.5,.42,.42,.42,'balcony')
}

function pontoon(area:Area,height:Ground,p:typeof pontoons[number]){
  const {x,z,angle,length}=run(p.from,p.to),site=area(x,z,angle,true),width=p.width??2.4
  site.solid(length/2,0,length,width)
  site.put(0x7f8683,length/2,.28,0,length,.5,width)
  site.put(0xb9a27c,length/2,.56,0,length-.3,.07,width-.3)
  for(let u=9;u<length;u+=18)site.put(0x2c3336,u,1.6,width/2+.2,.28,3.6,.28,'balcony')
  let n=0
  for(let u=5;u<length-1.5;u+=p.pitch,n++)for(const side of [-1,1]){
    const r=noise(u*3.3+x,side*7.7+z*.1),size=p.size*(.78+.34*r)
    if(n%2===0)site.put(0x9aa09c,u-p.pitch/2,.42,side*(width/2+p.size*.36),.5,.22,p.size*.72,'balcony')
    if(noise(u*1.7+z,side*3.1)<.2)continue
    const q=site.at(u,side*(width/2+.5+size/2))
    if(height(q.x,q.z)!==0)continue
    const boat=area(q.x,q.z,angle+(side>0?Math.PI:0),true)
    if(p.sail&&r>.24)yacht(boat,size,Math.floor(r*97)+n)
    else dory(boat,size*.86,n+(side>0?3:0))
  }
}

// The same fittings as the slips of Vigo, drawn only from close by.
function yacht(boat:Site,size:number,i:number){
  const beam=3.3,sail=i%5!==0
  boat.solid(0,0,beam,size)
  boat.put(i%7===0?0x254862:white,0,.34,0,beam,1.38,size,'hull')
  boat.put(white,0,1.08,-.23,2.1,.5,size*.44)
  boat.put(0x253746,0,1.27,-.17,2.15,.22,size*.35,'pane')
  boat.put(white,0,1.44,-.23,2.18,.12,size*.44)
  outfit(boat as unknown as Parameters<typeof outfit>[0],size,i,sail)
}

// O Carro: the cradle of Aguiño, with a boat hauled out.
function boatyard(area:Area,height:Ground){
  const {x,z,angle,length}=run([-23822,-30962],[-23776,-30858]),site=area(x,z,angle+Math.PI/2)
  const top=Math.max(3,height(x,z))
  site.slope(0xa29c8e,0,length/2,13,.7,length,top+.1,-.9)
  area(x,z,angle).solid(length/2,0,length,13)
  for(const side of [-1,1])site.slope(0x59483d,side*1.7,length/2,.24,.2,length,top+.6,-.3)
  const u=34,y=top*(1-u/length)
  const q=site.at(0,u)
  const boat=area(q.x,q.z,angle+Math.PI/2)
  boat.put(0x2f6f9c,0,y+2.5,0,4.8,3,16,'hull')
  boat.put(white,0,y+4.3,2,2.9,2.2,4.2)
  boat.put(glass,0,y+4.7,2,2.96,.6,4,'pane')
  for(const v of [-4,0,4])for(const side of [-1,1])boat.put(0x6b5543,side*1.9,y+1,v,.3,2.2,.3,'balcony')
}

// Lorries of the fish market, cars, nets, pots and boxes.
function quayside(area:Area,height:Ground){
  const put=(x:number,z:number,angle:number,draw:(site:Site,y:number)=>void)=>draw(area(x,z,angle),Math.max(3.2,height(x,z))+.02)
  const lorry=(x:number,z:number,angle:number,c:number)=>put(x,z,angle,(s,y)=>{
    s.put(c,0,y+2.25,1,2.5,2.7,9)
    s.put(0x2a2f31,0,y+.62,.6,2.2,.5,10.4)
    s.put([white,0xa33a30,0x2d5a7c][Math.abs(Math.round(x))%3],0,y+1.65,-5,2.4,2.5,2)
    s.put(glass,0,y+2.25,-5.1,2.42,.8,1.85,'pane')
    for(const v of [-4.8,1.5,4])for(const side of [-1,1])s.put(0x17191a,side*1.08,y+.48,v,.3,.96,.96,'balcony')
  })
  for(let i=0;i<9;i++)lorry(-21690+4.4*i,-35012+.9*i,.1,i%4===2?0xc9d6dc:white)
  for(let i=0;i<7;i++)lorry(-21717+5*i,-35161,-.35,white)
  for(let i=0;i<5;i++)lorry(-21560+12*i,-35316+8*i,.65,i%2?0xdfe6e4:white)
  for(let i=0;i<8;i++)lorry(-21540+6*i,-35341+4.2*i,.55,white)
  for(const [x,z,a] of [[-21403,-34876,-.5],[-21392,-34881,-.5],[-21387,-34877,-.5],[-21441,-34789,0],[-21427,-34782,0],[-23920,-30617,.95]])lorry(x,z,a,white)
  const paint=[0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0xd9dbda,0x2f4d6b]
  const cars=(a:P,b:P,pitch:number,turn:number)=>{
    const r=run(a,b),n=Math.floor(r.length/pitch)
    for(let i=0;i<n;i++){
      if(noise(i*2.7+a[0],b[1]*.13)<.2)continue
      const q=area(r.x,r.z,r.angle).at(i*pitch,0)
      put(q.x,q.z,r.angle+turn,(s,y)=>s.put(paint[(i*5+Math.round(-a[1]))%7],0,y,0,1,1,1,'car'))
    }
  }
  cars([-21627,-34845],[-21606,-34645],2.9,Math.PI/2)
  cars([-21634,-34820],[-21614,-34650],2.9,Math.PI/2)
  cars([-21588,-34622],[-21530,-34560],2.9,0)
  cars([-21556,-35382],[-21500,-35352],2.8,0)
  cars([-21445,-35330],[-21388,-35412],2.9,0)
  cars([-23957,-30785],[-23964,-30732],2.9,Math.PI/2)
  cars([-23990,-30850],[-23975,-30812],2.9,Math.PI/2)
  cars([-28342,-36570],[-28305,-36566],2.9,0)
  cars([-28303,-36560],[-28303,-36530],2.9,Math.PI/2)
  cars([-18930,-37295],[-18922,-37270],2.9,Math.PI/2)
  // Nets in heaps, boxes and pots at the edge of the working quays.
  const gear:[P,P,number][]=[[[-21680,-35150],[-21672,-35035],4.1],[[-21376,-34915],[-21361,-35150],4.4],[[-21437,-34850],[-21440,-34740],4.4],[[-21470,-35284],[-21518,-35212],4.2],[[-23840,-30636],[-23722,-30574],3.9],[[-23900,-30790],[-23880,-30784],3.2]]
  gear.forEach(([a,b,top],k)=>{
    const r=run(a,b),site=area(r.x,r.z,r.angle)
    for(let u=4;u<r.length;u+=7){
      const n=noise(u*1.9+k*5,k*3.3),v=3*(noise(u,k+.5)-.5)
      if(n<.3)for(let i=0;i<4;i++)site.put(i%2?0x2f6f9c:0xd98b2b,u+1.05*(i%2),top+.45+.45*Math.floor(i/2),v,1,.42,.7,'balcony')
      else if(n<.62)for(let i=0;i<3;i++)site.put([0x2f7a5a,0x8a3b32,0xb98f3a][(i+k)%3],u+.9*i,top+.45-.08*i,v+.5*i,2.1,.6+.2*n,1.7,'rubble')
      else if(n<.8)for(let i=0;i<5;i++)site.put(0x3b4a4a,u+.8*(i%3),top+.4+.5*Math.floor(i/3),v,.7,.48,.7,'balcony')
    }
  })
}

/** A prism of sixteen or eight faces: as many crossed slabs as half its sides. */
function drum(area:Area,x:number,z:number,turn:number,sides:6|8|16,colour:number,y0:number,y1:number,r:number,kind:'box'|'wall'|'pane'|'balcony'='box'){
  const n=sides/2,side=2*r*Math.tan(Math.PI/sides)
  for(let i=0;i<n;i++)area(x,z,turn+i*Math.PI/n).put(colour,0,(y0+y1)/2,0,side,y1-y0,2*r,kind)
}
/** Shaft, gallery with its rail, glazed lantern and dome. */
export function tower(area:Area,x:number,z:number,turn:number,o:{base:number,light:number,r:number,sides:6|8|16,colour:number,trim:number,dome:number,band?:number}){
  const {base,light,r,sides,colour}=o,deck=light-1.5,tiers=5
  for(let i=0;i<tiers;i++){
    const y=base+(deck-base)*i/tiers
    drum(area,x,z,turn,sides,colour,y,base+(deck-base)*(i+1)/tiers,r*(1-.045*i))
  }
  if(o.band)drum(area,x,z,turn,sides,o.band,deck-1.5,deck-.9,r*.86)
  drum(area,x,z,turn,sides,o.trim,deck-.45,deck-.2,r*.98)
  drum(area,x,z,turn,sides,o.trim,deck-.2,deck+.1,r*1.14)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,q=area(x,z,a).at(0,r*1.07)
    area(q.x,q.z,a).put(0xdfe3df,0,deck+.6,0,.07,1,.07,'balcony')
    for(const h of [.6,1.08])area(q.x,q.z,a).put(0xdfe3df,0,deck+h,0,r*.43,.05,.05,'balcony')
  }
  drum(area,x,z,turn,sides,o.trim,deck+.1,deck+.7,r*.68)
  drum(area,x,z,turn,16,0x9fc0c4,deck+.7,light+1.1,r*.62,'pane')
  for(let i=0;i<8;i++){
    const q=area(x,z,i*Math.PI/4).at(0,r*.63)
    area(q.x,q.z,i*Math.PI/4).put(0xcdd2cf,0,(deck+light+1.8)/2,0,.08,light+.4-deck,.08,'balcony')
  }
  for(let i=0;i<5;i++)drum(area,x,z,turn,16,o.dome,light+1.1+.24*i,light+1.38+.24*i,r*.7*Math.cos(i*.29))
  area(x,z,0).put(0x55595a,0,light+2.9,0,.07,1.6,.07,'balcony')
}
// A house wall with its stone base, windows and cornice.
export function house(site:Site,u:number,v:number,w:number,d:number,y:number,h:number,colour:number,trim:number){
  site.solid(u,v,w,d)
  site.put(colour,u,y+h/2-.6,v,w,h+1.2,d)
  site.put(trim,u,y+.1,v,w+.16,1.1,d+.16)
  site.put(trim,u,y+h,v,w+.5,.32,d+.5)
  for(let x=-w/2+2;x<=w/2-1.9;x+=3.4)for(const side of [-1,1]){
    site.put(trim,u+x,y+h*.55,v+side*(d/2+.02),1.5,2,.1,'balcony')
    site.put(0x3a4a44,u+x,y+h*.55,v+side*(d/2+.06),1.05,1.6,.1,'balcony')
  }
  for(let x=-d/2+2;x<=d/2-1.9;x+=3.4)for(const side of [-1,1]){
    site.put(trim,u+side*(w/2+.02),y+h*.55,v+x,.1,2,1.5,'balcony')
    site.put(0x3a4a44,u+side*(w/2+.06),y+h*.55,v+x,.1,1.6,1.05,'balcony')
  }
}

function lighthouses(area:Area,height:Ground){
  // Corrubedo: round granite tower on a semicircular white house, its flat
  // side to the land and a stone balustrade around the terrace.
  {
    const {x,z}=lights.corrubedo,y=Math.max(15,height(x,z)),r=9.6,h=5
    const c=area(x,z,0)
    c.solid(0,0,2*r,2*r)
    for(let i=0;i<7;i++){
      // Slices of the half disc, from the flat front to the sea.
      const a=(i+.5)/7*Math.PI/2,u=3.2-r*1.15*Math.sin(a),w=r*1.15*(Math.sin((i+1)/7*Math.PI/2)-Math.sin(i/7*Math.PI/2))+.06,d=2*r*Math.cos(a)
      c.put(0xeeece4,u,y+h/2-1,0,w,h+2,d)
      c.put(granite,u,y+.1,0,w,1.2,d+.24)
      c.put(granite,u,y+h,0,w,.36,d+.6)
      c.put(granite,u,y+h+1,0,w,.16,d+.3)
      for(const side of [-1,1]){
        for(let k=0;k<3;k++)c.put(granite,u+(k-1)*w/3,y+h+.58,side*(d/2),.16,.7,.16,'balcony')
        if(i<5)c.put(0x3c4a40,u,y+2.7,side*(d/2+.03),Math.min(1,w*.6),1.7,.12,'balcony')
      }
    }
    c.put(0xeeece4,3.3,y+h/2-1,0,.3,h+2,2*r)
    c.put(granite,3.4,y+h+.6,0,.3,.9,2*r+.3)
    for(const v of [-7.4,-4.4,4.4,7.4]){
      c.put(granite,3.5,y+2.7,v,.1,2.2,1.5,'balcony')
      c.put(0x3c4a40,3.56,y+2.7,v,.1,1.7,1.05,'balcony')
    }
    c.put(granite,3.5,y+1.7,0,.1,3.5,2.1,'balcony')
    c.put(0x3c4a40,3.56,y+1.6,0,.1,2.9,1.3,'balcony')
    for(const v of [-r,r])c.put(granite,3.3,y+h/2-.5,v,.5,h+1,.6)
    tower(area,x,z,0,{base:y+h-.2,light:32,r:2.5,sides:16,colour:0x9b9283,trim:0xb0a797,dome:0xbfc6c6})
    // The siren hut and the keeper's brick house on the esplanade.
    const s=area(-29776,-36930,.35),g=height(-29776,-36930)
    s.solid(0,0,11,9)
    s.put(0x9c7460,0,g+2,0,10,5,8.4)
    for(const side of [-1,1])s.slope(clay,0,side*2.25,11,.18,4.7,g+(side<0?4.4:6),g+(side<0?6:4.4))
    const t=area(-29760,-36962,0),f=height(-29760,-36962)
    t.put(0xa99f8c,0,f+3.6,0,3,8,3)
  }
  // Sálvora: white octagonal tower with a red band, before a U-shaped house.
  {
    const {x,z}=lights.salvora,y=Math.max(20,height(x,z)),h=4.6,c=area(x,z,0)
    house(c,-.5,-5.5,28,8.5,y,h,0xf2f1ea,granite)
    house(c,-10.8,-27,7.4,36,y,h,0xf2f1ea,granite)
    house(c,9.8,-27,7.4,36,y,h,0xf2f1ea,granite)
    tower(area,x,z,Math.PI/8,{base:y-1,light:38,r:2.9,sides:8,colour:0xf3f2ec,trim:0xe7e5dc,dome:0xaab2b4,band:0xb23a2e})
  }
  // Illa de Rúa: round granite tower at one end of a bare stone house.
  {
    const {x,z}=lights.rua,y=Math.max(10,height(x,z)),c=area(x,z,-.35)
    house(c,7.5,0,13,8,y,4.2,0x9f9584,0x8b8272)
    for(const side of [-1,1])c.slope(0x8f5c48,7.5,side*2.1,13.8,.18,4.5,y+(side<0?4.3:5.8),y+(side<0?5.8:4.3))
    tower(area,x,z,0,{base:y-1,light:26,r:2.3,sides:16,colour:0xa1978a,trim:0x8f8676,dome:0xaab2b4})
    c.solid(0,0,6,6)
  }
  // Pedras do Sargo and Sagres: beacon towers on bare rock.
  const beacon=(p:{x:number,z:number},light:number,r:number,colour:number,band:number,top:number)=>{
    const y=Math.max(-2,height(p.x,p.z)-1.5),s=area(p.x,p.z,0)
    s.solid(0,0,2*r+2,2*r+2)
    drum(area,p.x,p.z,0,16,0x8f8778,y,Math.max(2.2,y+2.6),r*1.5)
    for(let i=0;i<4;i++)drum(area,p.x,p.z,0,16,i===3&&top?band:colour,y+(light-1-y)*i/4,y+(light-1-y)*(i+1)/4,r*(1-.07*i))
    drum(area,p.x,p.z,0,16,0xe3e5e0,light-1,light-.75,r*1.15)
    for(let i=0;i<8;i++){const q=area(p.x,p.z,i*Math.PI/4).at(0,r*1.08);s.put(0xd5d8d4,q.x-p.x,light-.3,q.z-p.z,.06,.95,.06,'balcony')}
    drum(area,p.x,p.z,0,16,band,light-.75,light+.35,.34)
  }
  beacon(lights.sargo,13,1.8,0xf0efe8,0x2f7d54,1)
  beacon(lights.sagres,25,1.5,0xf0efe8,0xdadcd6,0)
  beacon(lights.llagareos,8,1.1,0xb4342a,0xb4342a,1)
  // Small lights at the heads of the moles.
  for(const [p,light,top,colour] of [[lights.ribeira,9,4.3,0xb4342a],[lights.aguino,12,3.9,0xb4342a]] as const){
    drum(area,p.x,p.z,0,16,concrete,top-1,top+.7,1.3)
    drum(area,p.x,p.z,0,16,colour,top+.7,light-.5,.62)
    drum(area,p.x,p.z,0,16,0xe3e5e0,light-.5,light-.36,.95)
    drum(area,p.x,p.z,0,16,colour,light-.36,light+.25,.24)
  }
}

// The old salting store, turned into a manor with two battlemented towers,
// and the chapel of Santa Catarina, on the beach by the landing.
function salvora(area:Area,height:Ground){
  const stone=0xa39987
  const {x,z,angle,length}=run([-22757,-25240],[-22739,-25203]),s=area(x,z,angle),y=Math.max(3.4,height(-22748,-25221))
  house(s,length/2,0,length-6,12,y,6.2,stone,0x8d8473)
  for(const side of [-1,1])s.slope(0xa4664c,length/2,side*3.2,length-5,.2,6.8,y+(side<0?6.3:8.5),y+(side<0?8.5:6.3))
  for(const u of [1.5,length-1.5]){
    s.solid(u,0,6.4,12.6)
    s.put(stone,u,y+4.2,0,6.2,10.6,12.4)
    s.put(0x8d8473,u,y+9.3,0,6.7,.3,12.9)
    for(const side of [-1,1]){
      for(let v=-5.7;v<6;v+=1.9)s.put(stone,u+side*2.95,y+9.95,v,.45,1,1)
      for(let w=-1.9;w<2;w+=1.9)s.put(stone,u+w,y+9.95,side*6,1,1,.45)
      s.put(0x35433f,u,y+6.4,side*6.24,1.1,1.9,.1,'balcony')
      s.put(0x35433f,u,y+2.2,side*6.24,1.3,2.6,.1,'balcony')
    }
  }
  // The deserted village: rows of low granite houses along one street.
  for(const [a,b] of [[[-23252,-25878],[-23233,-25852]],[[-23246,-25853],[-23220,-25826]],[[-23220,-25874],[-23200,-25837]],[[-23240,-25885],[-23222,-25904]]] as [P,P][]){
    const r=run(a,b),row=area(r.x,r.z,r.angle),q=row.at(r.length/2,0),g=height(q.x,q.z)
    house(row,r.length/2,0,r.length,5.6,g,2.9,stone,0x8d8473)
    for(const side of [-1,1])row.slope(0x9a6a52,r.length/2,side*1.45,r.length+.4,.16,3.1,g+(side<0?3:4),g+(side<0?4:3))
  }
  const c=area(-22730,-25192,.75),g=Math.max(3,height(-22730,-25192))
  house(c,0,0,9,7,g,3.6,0xe9e6da,stone)
  for(const side of [-1,1])c.slope(clay,0,side*1.85,9.6,.18,3.9,g+(side<0?3.7:5.3),g+(side<0?5.3:3.7))
  c.put(stone,-4.5,g+6,0,.7,1.8,1.3)
  c.put(stone,-4.5,g+7.2,0,.25,.9,.25)
}

// Boulders and trees that the flight took for houses: uninhabited islets and
// the rocky edge of the cape. homes.ts only looks at the discs centred near
// each of its squares of 1024 m, so a large one is written as many small.
const bare=(x:number,z:number,r:number)=>{
  const list:{x:number,z:number,r:number}[]=[]
  for(let u=-r;u<=r;u+=110)for(let v=-r;v<=r;v+=110)if(Math.hypot(u,v)<r+40)list.push({x:x+u,z:z+v,r:90})
  return list
}
const boulders=[
  // All those of Sálvora, square by square of its tile: the village, the
  // manor and the lighthouse, which the flight missed, are built by hand.
  ...Array.from({length:16},(_,i)=>({x:-26112+512+1024*(i%4),z:-27136+512+1024*Math.floor(i/4),r:725})),
  ...[[-29850,-36940,150],[-29660,-36430,80],[-26420,-29560,260],[-22930,-28230,330],[-17430,-33990,300]].flatMap(([x,z,r])=>bare(x,z,r)),
  ...[[-29865,-36710,25],[-29780,-36620,60],[-29700,-36560,60],[-29700,-36335,30],[-29340,-36310,25],[-23582,-28284,30],
    [-23630,-27186,30],[-26096,-29773,30],[-23128,-30270,30]].map(([x,z,r])=>({x,z,r}))
]

export const ribeira:Zone={
  // Wide enough to see Corrubedo and Sálvora from the open sea.
  name:'Ribeira, Aguiño, Sálvora e Corrubedo',...at(42.545,-9.0),reach:15000,
  starts:[
    {name:'Ribeira',note:'El puerto pesquero más grande de la ría',...at(42.556,-8.975),look:300},
    {name:'Illa de Sálvora',note:'Aldea vacía, faro y bolos de granito',...at(42.478,-9.0),look:260},
    {name:'Corrubedo',note:'El faro y las dunas, en mar abierto',...at(42.563,-9.07),look:330}
  ],
  beacons:[
    {name:'Illa de Sálvora',...lights.salvora,y:38,colour:'white',rhythm:groups([3,1],20,6.9,.4,2.3),focal:38,range:'21'},
    {name:'Corrubedo',...lights.corrubedo,y:32,colour:'white',rhythm:groups([2,3],20,6,.4,2),focal:32,range:'15'},
    {name:'Illa de Rúa',...lights.rua,y:26,colour:'white',rhythm:groups([2,1],21,6,.5,2.5),focal:26,range:'13'},
    {name:'Illas Sagres',...lights.sagres,y:25,colour:'white',rhythm:flashes(1,5),focal:25,range:'8'},
    {name:'Pedras do Sargo',...lights.sargo,y:13,colour:'green',rhythm:quick,focal:13,range:'8'},
    {name:'Aguiño',...lights.aguino,y:12,colour:'red',rhythm:flashes(3,9),focal:12,range:'5'},
    {name:'Ribeira',...lights.ribeira,y:9,colour:'red',rhythm:flashes(2,7),focal:9,range:'3'},
    {name:'Llagareos',...lights.llagareos,y:8,colour:'red',rhythm:quick,focal:8,range:'4'}
  ],
  landmarks:[
    {name:'Faro de Sálvora',...lights.salvora,y:36},
    {name:'Faro de Corrubedo',...lights.corrubedo,y:30},
    {name:'Duna de Corrubedo',...at(42.561,-9.025),y:12},
    {name:'Ribeira',...at(42.556,-8.993),y:14},
    {name:'Faro da Illa de Rúa',...lights.rua,y:24}
  ],
  patches:['ribeira-puerto.bin','ribeira-nautico.bin','palmeira-puerto.bin','aguino-puerto.bin','corrubedo-puerto.bin','corrubedo-duna.bin','salvora-peirao.bin'],
  pads:[
    // Along each shed, so that no house of the 2009 flight stands inside it.
    ...sheds.flatMap(s=>{
      const r=run(s.a,s.b),n=Math.max(1,Math.round(r.length/s.span))
      return Array.from({length:n},(_,i)=>({x:s.a[0]+(s.b[0]-s.a[0])*(i+.5)/n,z:s.a[1]+(s.b[1]-s.a[1])*(i+.5)/n,r:.72*s.span+3}))
    }),
    {x:-21488,z:-35335,r:22},
    ...boulders,
    // The long mole of Aguiño read as houses, and the tip of its esplanade.
    {x:-23850,z:-30615,r:25},{x:-23810,z:-30598,r:25},{x:-23745,z:-30561,r:22},{x:-23709,z:-30545,r:16},{x:-23978,z:-30524,r:14},{x:-23900,z:-30584,r:8},
    {x:-23886,z:-30615,r:12},{x:-23815,z:-30922,r:14}
  ],
  works
}
