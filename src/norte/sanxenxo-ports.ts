import {noise} from '../noise.ts'
import {pontoons,baltar,raxo} from './sanxenxo-boats.ts'
import {along,armour,clay,concrete,craft,glass,granite,hall,house,lamp,legs,parapet,pick,quayside,span,steel,trawler,turn,walk,white,
  type Area,type Ground,type Point} from './sanxenxo-kit.ts'

// The marinas of Sanxenxo and Portonovo and the mole of Raxó. Outlines are
// read on the 2023 orthophoto of the Xunta (© Instituto de Estudos do
// Territorio) at 25 to 30 cm a pixel, and the levels of the quays on its
// 2 m relief. Heights of buildings, colours, openings and rigs are scenery.

/** Crest of the breakwater of Sanxenxo, from the beach of Silgar to its head. */
export const sanxenxoCrest:Point[]=[[-6544,-17290],[-6512,-17222],[-6497,-17187],[-6479,-17100],[-6468,-16995],[-6460,-16962],
  [-6444,-16950],[-6420,-16947],[-6159,-16908],[-6100,-16896],[-6024,-16972]]
/** Crest of the breakwater of Portonovo, from the town to its head. */
export const portonovoCrest:Point[]=[[-7782,-16664],[-7760,-16661],[-7661,-16648],[-7649,-16649],[-7580,-16699],[-7480,-16685],[-7470,-16692]]

/** The boats of the 2009 flight, its old sheds and the halls built here. */
export const harbourPads=[
  ...[-6365,-6330,-6298].map(x=>({x,z:-17115,r:27})),{x:-6425,z:-16978,r:26},{x:-6100,z:-16935,r:42},
  ...walk([[-6460,-16945],[-6150,-16905]],28).map(p=>({x:p.x,z:p.z,r:17})),
  {x:-7810,z:-16737,r:24},{x:-7780,z:-16717,r:24},{x:-7812,z:-16675,r:22},{x:-7756,z:-16890,r:20},
  ...walk([[-7745,-16667],[-7665,-16658],[-7610,-16695],[-7480,-16712]],26).map(p=>({x:p.x,z:p.z,r:20})),{x:-7550,z:-16738,r:28},
  ...walk([[-2214,-17655],[-2176,-17570]],20).map(p=>({x:p.x,z:p.z,r:13}))
]

/** Floating pontoons with the boats counted on the photo. */
function marina(area:Area){
  for(const [n,{a,b,half,left,right}] of pontoons.entries()){
    const site=along(area,a,b,true),long=span(a,b),wall=half<.9
    if(!wall){
      site.solid(0,long/2,2*half,long)
      site.put(0x8f9692,0,.28,long/2,2*half,.5,long)
      site.put(0xb9a27c,0,.56,long/2,2*half-.3,.07,long-.3)
      for(let v=9;v<long;v+=18)site.put(0x3a4347,half+.2,1.5,v,.34,3.6,.34)
      for(let v=5;v<long;v+=9)site.put(0xe8ebe8,-half+.25,1.05,v,.22,.95,.22,'balcony')
    }
    for(const [side,text] of [[-1,left],[1,right]] as const){
      const row=text?text.split(' ').map(t=>t.split('/').map(Number)):[]
      let from=-1,to=-1,deep=0
      const close=()=>{if(to>from)site.solid(side*(half+.3+deep/2),(from+to)/2,deep,to-from)}
      for(const [i,[v,size]] of row.entries()){
        const beam=.95+.235*size,seed=n*97+i*2+(side+1)/2
        // Bow in or stern in, as the owners please.
        const long=size*(.9+.1*noise(seed,3.3)),p=site.at(side*(half+.45+long/2),v)
        craft(area(p.x,p.z,turn(a,b)+(noise(seed*1.3,7.1)<.35?1:-1)*Math.PI/2,true),long,seed)
        // Boats that touch share one contour: an empty berth stays open.
        if(from>=0&&v-beam/2-to<2.4){to=v+beam/2;deep=Math.max(deep,size)}
        else{close();from=v-beam/2;to=v+beam/2;deep=size}
        if(i%2===0&&!wall)site.put(0x9aa19c,side*(half+.3*size),.3,v-beam/2-.1,.6*size,.34,.34,'balcony')
      }
      close()
    }
  }
}

/** Large yachts on the fingers of the outer pontoon: x, z, heading, length. */
const yachts:[number,number,number,number][]=[[-6166.5,-17061,-97.7,47],[-6171,-17042.5,82.3,45],[-6182,-17013.5,-97.7,31],
  [-6191,-16999.5,-97.7,15],[-6174,-16997,-97.7,14],[-6171.6,-17074,82.3,15],[-6178.5,-16976.5,-97.7,12],[-6195,-16986.5,82.3,13]]
function yacht(area:Area,x:number,z:number,angle:number,size:number){
  const boat=area(x,z,angle,true),beam=size*.19,high=.09*size
  boat.solid(0,0,beam,size)
  boat.put(0xf7f6f1,0,high*.5,0,beam,high*1.5,size,'hull')
  const deck=high*1.07
  for(const [i,[w,long,mid]] of [[.8,.56,.04],[.66,.38,.06],[.46,.2,.05]].entries()){
    const y=deck+(i+.5)*2.1
    boat.put(0xf7f6f1,0,y,mid*size,beam*w,2.1,long*size)
    boat.put(0x16242b,0,y+.25,(mid-.01)*size,beam*w+.06,.85,long*size*.93,'pane')
    boat.put(0xfbfaf6,0,y+1.05,(mid+.05)*size,beam*(w+.1),.16,(long+.12)*size)
  }
  boat.put(0xe3e4de,0,deck+7.4,.07*size,beam*.3,.25,1.2)
  boat.put(0xb08f62,0,deck+.05,.41*size,beam*.72,.08,.16*size)
  for(const k of [-1,1])boat.beam(0xdfe3e2,[k*beam*.44,deck+.9,-.1*size],[k*beam*.1,deck+1.2,-.47*size],.06,'balcony')
}

function sanxenxo(area:Area,height:Ground){
  const deck=3.25
  // Fixed faces: the fishermen's esplanade, the platform of the club, the
  // quay under the lot, the mole and the yard at its end.
  quayside(area,[[-6456,-17240],[-6417,-17233],[-6372,-17182],[-6380,-17146]],-1,16,3.6)
  quayside(area,[[-6380,-17146],[-6280,-17135],[-6285,-17084],[-6379,-17097]],-1,16,4)
  quayside(area,[[-6379,-17097],[-6396,-16952]],-1,16,3.8)
  quayside(area,[[-6396,-16952],[-6160,-16916]],-1,10.5,deck)
  quayside(area,[[-6160,-16916],[-6086,-16997]],-1,17,3.85)
  quayside(area,[[-6075,-16979],[-6044,-16954],[-6026,-16974]],-1,14,3.85)
  const wall=sanxenxoCrest
  parapet(area,wall,1.6,1.9,4,0xcfc8b6,'wall',4)
  parapet(area,wall.slice(0,8),.06,.95,(x,z)=>5.9,0xe9ece8,'balcony',0)
  armour(area,height,wall.slice(0,7),-1,17,4.6,{pitch:3.3})
  armour(area,height,wall.slice(6,10),-1,25,4.6,{pitch:3.3})
  armour(area,height,wall.slice(9),-1,19,4.6,{pitch:3})
  armour(area,height,[[-6024,-16972],[-6018,-16980],[-6024,-16988],[-6034,-16986]],-1,7,3.6,{pitch:2.2})
  lamp(area,-6019,-16972.5,3.4,8,0xb3302a)
  for(const p of walk([[-6390,-16950],[-6165,-16915]],26,-2.5)){
    const {put}=area(p.x,p.z,p.angle)
    put(steel,0,deck+3.4,0,.14,6.8,.14)
    put(0xdfe3df,.5,deck+6.8,0,1.2,.12,.3)
  }

  // Real Club Náutico and its shops: cream bodies under hipped tiles, with
  // the wider pavilion at the east end and glazed galleries over the water.
  const a=.11,y=4.1,club=area(-6330,-17115,a)
  const blocks:[number,number,number,number,number,number][]=[[-38,-10,21,16,7,2],[-16,-11,18,14,7,2],[2,-12,16,14,6.4,2],[-36,10,23,15,7,2],
    [-12,11,24,16,6.4,2],[8,8,15,24,7.6,2],[29,-4,27,27,8,2]]
  for(const [u,v,w,d,eaves,storeys] of blocks){
    const p=club.at(u,v)
    house(area,p.x,p.z,a,w,d,y,eaves,{wall:pick([0xf2e9d6,0xf5efe2,0xecdfc6],noise(u,v)),roof:0xb5694a,storeys,pitch:.17})
  }
  club.put(0xe9e1cf,-6,y+2.6,0,86,5.2,26)
  club.put(0x2b4a55,-14,y+2.2,20.1,58,2.6,.2,'pane')
  for(let u=-46;u<44;u+=6)club.put(0xe9dcc0,u,y+1.7,22.5,.4,3.4,.4,'balcony')
  club.put(0xc9693f,-4,y+3.5,21.4,92,.25,4)

  // Dry dock hall with its dark solar roof.
  hall(area,-6424,-16978,.12,27,36,4.1,6.5,0xe4e6e2,0x2b333c,0x3b5a72)
  // Kiosks and brokers along the walk over the western basin.
  for(let i=0;i<9;i++){
    const p=along(area,[-6379,-17097],[-6396,-16952]).at(-8.5,10+10.5*i),site=area(p.x,p.z,turn([-6379,-17097],[-6396,-16952]))
    site.put(i%3===1?0x2c3d4a:white,0,5.3,0,3,2.8,7.6,'wall')
    site.put(0xf4f2ea,1.6,6.8,0,4.4,.14,8)
    site.put(glass,1.52,5.2,0,.08,1.5,5.6,'pane')
  }
  for(let i=0;i<22;i++){
    const r=noise(i*2.3,6.6),p=along(area,[-6405,-17090],[-6418,-17010]).at(-4-16*(i%2),3+3.6*Math.floor(i/2)+r)
    area(p.x,p.z,1.45).put(pick([0xd9dbda,0x25292d,0x8e9497,0x7a2a26,0x2f4d6b,0xc9c5ba],r),0,height(p.x,p.z)+.06,0,1,1,1,'car')
  }

  // The yard: cradled boats, blue travel lift over its dock, two sheds.
  const yard:[number,number][]=[[-6079,-16970],[-6069,-16965],[-6085,-16943],[-6080,-16937],[-6093,-16925],[-6085,-16922],[-6076,-16931],
    [-6070,-16926],[-6127,-16911],[-6117,-16908],[-6106,-16910],[-6064,-16957],[-6054,-16951],[-6098,-16955]]
  for(const [i,[x,z]] of yard.entries()){
    const r=noise(i*4.1,2.2),size=8+5*r,site=area(x,z,.75+(i%3===0?Math.PI:0)+.3*(r-.5)),beam=.95+.235*size
    site.put(pick([white,0xf6f5ef,0x20364a],r),0,5.2,0,beam,1.9,size,'hull')
    site.put(0xf4f2ea,0,6.25,-.04*size,beam*.55,.7,size*.36)
    site.put(0x2b3a44,0,4.3,.05*size,.3,1.3,size*.3)
    for(const k of [-1,1])for(const v of [-.25,.25])site.beam(0x49606e,[k*1.5,3.9,v*size],[k*.9,5.2,v*size],.13,'balcony')
    if(i%2)site.put(0xd9dcda,0,6+.6*size,-.1*size,.15,1.2*size,.17)
  }
  travelift(area,-6080,-16984,-2.45,3.9)
  const shops=along(area,[-6160,-16916],[-6086,-16997])
  for(const [u,v,w,d] of [[-16,24,9,13],[-10,68,9,18]])shops.put(0xdadfdd,u,5.6,v,w,3.6,d,'wall')
  // Fuel berth and the fixed finger beside the head.
  const finger=along(area,[-6063,-16976],[-6044,-17010])
  finger.quay(0,18,5,40,2.6)
  for(const [x,z,w,size] of yachts)yacht(area,x,z,w*Math.PI/180,size)
  const row=along(area,[-6114,-17062],[-6192,-17075],true)
  row.solid(0,40,3.4,80)
  row.put(0xa9ada6,0,.35,40,3.4,.7,80)
  for(const v of [6,30,54])row.put(0x3a4347,1.9,1.5,v,.4,4,.4)
  for(const [x,z,long] of [[-6173,-17052,42],[-6175,-17035,46],[-6176,-17019,44],[-6184,-17006,32]]){
    const arm=area(x,z,-97.7*Math.PI/180,true)
    arm.put(0x9aa19c,0,.3,0,1.9,.5,long)
    arm.solid(0,0,1.9,long)
  }
  // Yachts lying alongside the mole, inside.
  for(const [i,[x,z,size]] of [[-6348,-16947.5,15],[-6331,-16944.5,13],[-6301,-16940.5,13],[-6280,-16937,12],[-6261,-16935,13],[-6247,-16932,11],[-6175,-16921,12]].entries()){
    const boat=area(x,z,turn([-6396,-16952],[-6160,-16916])+Math.PI,true)
    boat.solid(0,0,3.6,size)
    craft(boat,size,500+i)
  }
  // Schooners moored to the corner of the esplanade.
  for(const [i,[x,z]] of [[-6388,-17218],[-6384,-17213]].entries()){
    const boat=area(x,z,-.87,true)
    boat.solid(0,0,4,17)
    boat.put(i?0x5b3a24:0x20364a,0,.8,0,3.8,2.2,16,'hull')
    boat.put(0xb98f5a,0,1.75,0,2.7,.1,13)
    for(const v of [-3,3])boat.put(0xa77a4a,0,8.5,v,.26,13.5,.26)
    for(const v of [-3,3])boat.put(0xe6ddc6,0,3.4,v+2.2,.4,.5,4.4)
    boat.beam(0xa77a4a,[0,2,-7],[0,3.2,-10.5],.2)
  }
  // Gamelas and nets on the esplanade.
  for(let i=0;i<14;i++){
    const r=noise(i*3.9,1.3),p=along(area,[-6417,-17233],[-6372,-17182]).at(-5-7*(i%2)-4*r,8+4.1*i)
    const site=area(p.x,p.z,.7+r)
    if(i%4===3)site.put(pick([0x2f7a5a,0x2f6f9c,0xd98b2b],r),0,4.1,0,1.8,.8,2,'balcony')
    else site.put(pick([0x2d5a7c,white,0xb5463a,0x3f7f6a],r),0,4.1,0,1.9,.9,4.6+r,'hull')
  }
}

/** Blue portal on four legs with its slings. */
function travelift(area:Area,x:number,z:number,angle:number,y:number){
  const site=area(x,z,angle),blue=0x2c6ea8
  for(const u of [-3.6,3.6]){
    for(const v of [-4,4]){
      site.put(blue,u,y+3.9,v,.5,7.8,.5)
      site.put(0x23282a,u,y+.6,v,.5,1.2,1.3)
    }
    site.put(blue,u,y+7.6,0,.5,.6,8.6)
    site.put(blue,u,y+1.5,0,.34,.4,8)
  }
  site.put(blue,0,y+7.9,4,7.7,.6,.5)
  for(const v of [-2.4,2.4])for(const u of [-2.4,2.4])site.put(0xd9dcda,u,y+5.4,v,.08,4,.3,'balcony')
}

function portonovo(area:Area,height:Ground){
  const top=3.4
  // North mole, with the sailing club on its head.
  const mole:Point[]=[[-7895,-16846],[-7838,-16866],[-7775,-16887]]
  for(const [a,b] of legs(mole)){
    const site=along(area,a,b),long=span(a,b)
    site.quay(0,long/2,6,long+2,3.9)
    site.put(concrete,2.6,4.6,long/2,.5,1.3,long,'wall')
  }
  armour(area,height,mole,-1,7,3.2,{pitch:2.3})
  armour(area,height,[[-7748,-16905],[-7743,-16895],[-7746,-16884],[-7775,-16880]],1,6,3.2,{pitch:2.2})
  const head=area(-7762,-16894,.32)
  head.quay(0,0,32,15,4)
  head.solid(0,0,40,22)
  house(area,-7760,-16894,.32,20,9,4.1,3.5,{wall:0xf3efe4,roof:0x3a4650,pitch:.08})
  head.put(0x2b4a55,1,5.8,4.6,17,1.7,.14,'pane')

  // Basin: lot, slipway, quay of the fish market and the mole.
  quayside(area,[[-7886,-16841],[-7884,-16818]],-1,12,top)
  quayside(area,[[-7858,-16787],[-7756,-16727],[-7750,-16723],[-7750,-16676]],-1,16,top)
  quayside(area,[[-7750,-16676],[-7670,-16667],[-7628,-16697],[-7594,-16732],[-7590,-16762],[-7518,-16753],[-7518,-16710]],-1,11,top)
  const slip=along(area,[-7884,-16818],[-7858,-16787])
  slip.slope(0x9a978c,-7,20,15,.5,42,3.3,3.2)
  slip.slope(0x8b887b,4,20,40,.5,16,-1.2,-1)
  const stage=area(-7556,-16733,.15)
  stage.quay(0,0,64,40,top)
  const spur=along(area,[-7590,-16706],[-7475,-16692])
  spur.quay(0,57,15,115,top)
  parapet(area,portonovoCrest,1.5,3.4,top,0xd2cdc0,'wall',4)
  armour(area,height,[portonovoCrest[0],portonovoCrest[1],[-7720,-16656]],-1,18,4.4,{pitch:2.6,cubes:true})
  armour(area,height,[[-7720,-16656],[-7661,-16648],[-7649,-16649]],-1,32,4.8,{pitch:2.5,cubes:true})
  armour(area,height,[[-7649,-16649],[-7580,-16699]],-1,31,4.8,{pitch:2.5,cubes:true})
  armour(area,height,[[-7592,-16690],[-7580,-16699],[-7480,-16685]],-1,26,4.8,{pitch:2.5,cubes:true})
  armour(area,height,[[-7480,-16685],[-7468,-16692],[-7467,-16702],[-7478,-16708]],-1,22,4.6,{pitch:2.1,cubes:true})
  armour(area,height,[[-7478,-16709],[-7516,-16711],[-7516,-16750]],-1,11,3.2,{pitch:2.4})
  lamp(area,-7471,-16693,3.6,11,0xb3302a)

  // Fish market, net store and the sheds of the mole.
  const long=Math.atan2(.835,.55)
  hall(area,-7795,-16728,long,29,56,top,7.5,0xdfe4e6,0x6f8795,0x2d5a7c)
  const market=area(-7795,-16728,long)
  for(let i=0;i<4;i++)market.put(0x26313d,-8,top+9.4,-21+14*i,9,.12,11)
  house(area,-7812,-16675,Math.atan2(.78,.62),14,47,top,5.4,{wall:0xf0e7d6,roof:0xb9704e,pitch:.2})
  hall(area,-7610,-16697.5,Math.atan2(.8,-.6),20,25,top,6,0xe3e8ea,0xe6eaeb,0x2d5a7c)
  hall(area,-7530,-16724,.14,21,25,top,6.5,0xeef0ee,0xf2f4f3,0x2d5a7c)
  hall(area,-7538,-16700.5,Math.PI/2-.13,8,64,top,4,0xdfe3e2,0xeaedec,0x46606e)
  hall(area,-7642,-16661,Math.atan2(.8,-.6),5,38,top,3.2,0xe7e9e6,0xeceeec,0x46606e)
  // Purple nets spread on the quay, pots, boxes and vans.
  for(const [x,z,w,d] of [[-7588,-16729,12,18],[-7596,-16711,16,9],[-7646,-16678,12,5]]){
    for(let i=0;i<9;i++){
      const r=noise(i*3.1+x,1.9),s=noise(i*5.7,z)
      area(x+(r-.5)*w*.7,z+(s-.5)*d*.7,6*r).put(pick([0x7b4d68,0x8a5a74,0x6c4560],s),0,top+.35,0,w*.42,.75,d*.42,'rubble')
    }
  }
  for(let i=0;i<26;i++){
    const r=noise(i*2.7,4.9),p=along(area,[-7594,-16732],[-7590,-16762]).at(-6-2.1*(i%5),3+2*Math.floor(i/5))
    area(p.x,p.z,r).put(pick([0x2f6f9c,0xd98b2b,0xe6e3d8,0x3f7f6a],r),0,top+.5,0,1.5,1,1.5,'balcony')
  }
  for(const [i,[x,z,a]] of [[-7742,-16672,1.5],[-7705,-16667,1.5],[-7575,-16745,.3],[-7568,-16744,.3],[-7782,-16690,.9],[-7775,-16696,.9],[-7790,-16684,.9]].entries())
    area(x,z,a).put(pick([white,0xd9dbda,0x8e9497,0x25292d],noise(i,1.1)),0,top+.2,0,1,1,1,'car')
  // The lot: rows of cars under its trees, boats ashore and the travel lift.
  for(let i=0;i<46;i++){
    const r=noise(i*3.3,8.1),j=i%3,p=along(area,[-7945,-16812],[-7905,-16732]).at(1+[0,13,18][j],4+5.4*Math.floor(i/3)+r)
    const y=height(p.x,p.z)
    if(y>1)area(p.x,p.z,1.1).put(pick([0xd9dbda,0x25292d,0x8e9497,0x7a2a26,0x2f4d6b,0xc9c5ba,white],r),0,y+.06,0,1,1,1,'car')
  }
  for(const [i,[x,z,angle,size]] of [[-7905,-16752,.4,20],[-7893,-16803,1.6,15],[-7899,-16795,1.6,12],[-7857,-16775,.5,11],[-7846,-16776,-.1,11],
    [-7852,-16757,.6,10],[-7842,-16763,.5,9],[-7867,-16762,1.3,9],[-7874,-16753,1.1,9],[-7902,-16777,-.6,11]].entries()){
    const site=area(x,z,angle),y=Math.max(2.6,height(x,z)),beam=.95+.235*size
    site.put(pick([white,0x2d5a7c,0xb5463a,white],noise(i,3.7)),0,y+1.3,0,beam,1.9,size,'hull')
    site.put(0xf4f2ea,0,y+2.5,-.1*size,beam*.55,1,size*.3)
    site.put(0x3a3f40,0,y+.3,0,.6,.8,size*.4)
  }
  travelift(area,-7909,-16820,1.5,3.3)
  trawlers(area)
  // The concrete wave screen that shelters the marina, and the work float.
  const screen=along(area,[-7614,-16896],[-7589,-16820],true)
  screen.solid(0,40,5.2,80)
  screen.put(0xb7b5aa,0,.45,40,5,1.3,80)
  for(const v of [2,40,78])screen.put(0xd9b43a,0,1.5,v,.5,.9,.5)
  const float=along(area,[-7503,-16958],[-7488,-16939],true)
  float.solid(0,12,4.4,25)
  float.put(0xa8a294,0,.4,12,4.2,.9,25)
  float.put(0x2d5a7c,0,1.6,19,2.2,1.7,3)
}

/** Seiners and rafters' boats alongside, where the photo shows them. */
export const portonovoFleet:[number,number,number,number,number][]=[
  [-7599.5,-16746,.02,22,0x2d5a7c],[-7728,-16679.5,1.68,15,0x3f7f6a],[-7689,-16675,1.68,19,0xe7e9e4],[-7652,-16688.5,-2.2,20,0x24507a],
  [-7630.5,-16704,-2.2,16,white],[-7820,-16770,-2.1,15,0x8f2f2a],[-7789,-16751,1.03,12,white],[-7771,-16740.5,1.03,11,0x2d5a7c],[-7726,-16748,3.1,15,white]]
function trawlers(area:Area){
  for(const [x,z,angle,size,tint] of portonovoFleet)trawler(area,x,z,angle,size,tint)
}

function moored(area:Area,height:Ground,list:readonly (readonly [number,number,number,number])[],seed:number){
  for(const [i,[x,z,turned,size]] of list.entries()){
    if(height(x,z)!==0)continue
    const boat=area(x,z,turned*Math.PI/180,true)
    boat.solid(0,0,.95+.235*size,size)
    craft(boat,size,seed+i)
    boat.put(0xe8662d,0,.2,-size/2-2,.5,.5,.5)
  }
}

function raxoMole(area:Area,height:Ground){
  const top=3.25,line:Point[]=[[-2225,-17676],[-2174.5,-17564]],site=along(area,line[0],line[1]),long=span(line[0],line[1])
  site.quay(0,long/2,12,long,top)
  // Wider root with the ramp for the boats on the sheltered side.
  site.quay(7.5,15,9,30,top)
  site.slope(0x9a978c,9,43,6,.5,28,3.2,-.6)
  site.solid(9,43,6,28)
  site.put(concrete,-5.6,top+.6,long/2,.6,1.5,long,'wall')
  armour(area,height,[[-2231,-17673],[-2180.5,-17561]],-1,5.5,3,{pitch:2})
  armour(area,height,[[-2181,-17562],[-2169,-17567]],-1,3.5,2.6,{pitch:1.9})
  for(let v=40;v<long;v+=12)site.put(0x30363a,5.2,top+.42,v,.4,.5,.4,'balcony')
  const head=site.at(-3.5,long-3)
  lamp(area,head.x,head.z,top,7,0xb3302a)
  site.put(white,-3,top+1.6,73,3,3.2,7,'wall')
  site.put(0x2d5a7c,-1.4,top+1.2,73,.1,2.2,2.4,'balcony')
  for(let i=0;i<9;i++)site.put(pick([0xd9dbda,0x25292d,0x8e9497,0x7a2a26,0xc9c5ba],noise(i,5.5)),i%2?-3.2:2.2,top+.2,8+6.2*i,1,1,1,'car')
  for(let i=0;i<12;i++)site.put(pick([0x2f6f9c,0xd98b2b,0x3f7f6a],noise(i,2.5)),1+1.3*(i%3),top+.5,86+1.5*Math.floor(i/3),1.1,1,1.3,'balcony')
  const lift=site.at(-4,90)
  area(lift.x,lift.z,0).beam(0xd9a23a,[0,top,0],[2.5,top+6.5,2],.35)
  // Two mussel boats: broad working decks with their crane.
  for(const [i,[u,v]] of [[11.5,102],[12,113]].entries()){
    const p=site.at(u,v),boat=area(p.x,p.z,i?-1.3:-.35,true),size=i?11:14
    boat.solid(0,0,6.4,size)
    for(const k of [-1,1])boat.put(i?0x2f7a6a:0x2d6f9c,k*2.1,.6,0,2.2,2.1,size,'hull')
    boat.put(0x8d9490,0,1.45,.03*size,6.2,.24,size*.88)
    boat.put(white,0,2.9,-.3*size,3,2.6,2.8)
    boat.put(glass,0,3.3,-.3*size,3.06,.7,2.5,'pane')
    boat.put(0xd9a23a,1.8,3.2,.1*size,.35,3.4,.35)
    boat.beam(0xd9a23a,[1.8,4.8,.1*size],[-.6,5.8,.36*size],.26)
    for(let j=0;j<5;j++)boat.put(0x2c3336,-1.6+.9*(j%3),2,.16*size+1.2*Math.floor(j/3),.8,.9,1)
  }
  const float=along(area,[-2214,-17580],[-2197,-17592],true)
  float.solid(0,10,2.4,21)
  float.put(0xa9a594,0,.35,10,2.3,.5,21)
}

export function harbours(area:Area,height:Ground){
  marina(area)
  sanxenxo(area,height)
  portonovo(area,height)
  raxoMole(area,height)
  moored(area,height,baltar,700)
  moored(area,height,raxo,800)
}
