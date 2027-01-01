import {along,armour,chance,concrete,dark,granite,pontoon,quays,ship,smallCraft,steel,white,yards,type Ground,type Plan,type Yard,type Yards} from './pontevedra-obra.ts'
import type {Area} from './zone.ts'

// Combarro, read on the 2023 orthophoto of the Xunta (© Instituto de Estudos
// do Territorio. Xunta de Galicia): sea wall, quays, pontoons and breakwater.
// The houses are the bodies of the 2009 flight divided into the narrow fronts
// of the old town. Shape of the granaries after photographs of the place;
// which one is red and which one is stone is scenery.

/** Sea wall of the old town, from the cove of O Padrón to A Chousa. */
export const seaWall:Plan=[[1868,-21083],[1877,-21053],[1897,-21017],[1923,-20967],[1943,-20957],[1950,-20930],
  [1952,-20900],[1951,-20883],[1940,-20820],[1928,-20813],[1900,-20798],[1880,-20780],[1867,-20792]]
const northQuay:Plan=[[1857,-20716],[2001,-20657],[1988,-20612]]
const southOfIt:Plan=[[1988,-20612],[1856,-20658],[1838,-20672],[1788,-20598],[1727,-20503]]
const head:Plan=[[1994,-20607],[2022,-20599],[2013,-20573],[1985,-20583],[1994,-20607]]
const fishQuay:Plan=[[1746,-20489],[1768,-20478],[1749,-20412],[1815,-20386],[1813,-20378]]
const mole:Plan=[[1813,-20378],[1871,-20357],[1900,-20362],[1933,-20371],[1938,-20350],[2008,-20353]]
const moleBack:Plan=[[2012,-20347],[1950,-20336],[1862,-20323],[1800,-20345],[1745,-20372],[1690,-20394]]

// x, z, width, depth (dm), turn (hundredths of a radian) and height (dm).
const houses:readonly (readonly number[])[]=[
  [1851,-21112,115,115,170,65],[1858,-21104,78,82,200,77],[1862,-21093,78,82,200,74],[1855,-21097,78,82,200,70],
  [1859,-21086,78,82,200,67],[1851,-21090,78,82,200,70],[1856,-21079,78,82,200,74],[1848,-21083,78,82,200,67],
  [1832,-21090,89,88,100,65],[1824,-21085,89,88,100,75],[1837,-21083,89,88,100,72],[1829,-21078,89,88,100,79],
  [1841,-21075,89,88,100,74],[1834,-21070,89,88,100,69],[1846,-21068,89,88,100,69],[1839,-21063,89,88,100,76],
  [1851,-21060,89,88,100,76],[1844,-21055,89,88,100,80],[1856,-21053,89,88,100,72],[1849,-21048,89,88,100,71],
  [1868,-21038,120,110,160,80],[1852,-21036,78,130,120,70],[1855,-21029,78,130,120,73],[1859,-21020,100,88,110,78],
  [1851,-21016,100,88,110,73],[1863,-21011,100,88,110,70],[1855,-21007,100,88,110,66],[1871,-21019,100,105,250,79],
  [1880,-21017,97,87,40,67],[1876,-21009,97,87,40,78],[1873,-21001,97,87,40,70],[1885,-21005,97,87,40,78],
  [1882,-20997,97,87,40,74],[1894,-21002,97,87,40,72],[1891,-20994,97,87,40,65],[1870,-20993,73,78,290,77],
  [1863,-20992,73,78,290,69],[1861,-20999,73,78,290,72],[1856,-20990,73,78,290,64],[1854,-20998,73,78,290,72],
  [1835,-21111,105,130,100,38],[1840,-21102,105,130,100,38],[1842,-21045,85,115,130,38],[1844,-21037,85,115,130,38],
  [1839,-21029,100,60,0,35],[1837,-21014,70,60,160,35],[1837,-21005,100,120,160,35],[1837,-20995,100,120,160,35],
  [1899,-20992,72,65,40,70],[1906,-20989,72,65,40,67],[1876,-20984,92,135,270,76],[1868,-20980,92,135,270,74],
  [1880,-20973,120,85,50,71],[1888,-20978,90,80,0,71],[1909,-20966,78,130,250,77],[1894,-20966,110,90,160,74],
  [1869,-20955,120,120,0,75],[1894,-20956,110,70,0,72],[1919,-20952,92,100,140,69],[1909,-20950,92,100,140,65],
  [1921,-20943,92,100,140,72],[1911,-20941,92,100,140,72],[1922,-20934,92,100,140,70],[1912,-20932,92,100,140,65],
  [1912,-20925,100,45,300,78],[1911,-20917,120,60,160,74],[1839,-20946,65,100,140,74],[1840,-20939,65,100,140,77],
  [1900,-20941,78,75,140,69],[1893,-20939,78,75,140,78],[1902,-20933,78,75,140,65],[1894,-20932,78,75,140,72],
  [1903,-20925,78,75,140,72],[1896,-20924,78,75,140,73],[1881,-20937,80,110,240,67],[1875,-20932,80,110,240,75],
  [1886,-20926,65,110,270,77],[1880,-20923,65,110,270,73],[1933,-20923,88,72,240,66],[1928,-20929,88,72,240,66],
  [1926,-20918,88,72,240,64],[1921,-20923,88,72,240,80],[1920,-20912,88,72,240,70],[1938,-20900,100,70,0,73],
  [1924,-20905,92,108,110,73],[1915,-20900,92,108,110,75],[1929,-20896,92,108,110,76],[1919,-20891,92,108,110,73],
  [1933,-20888,92,108,110,68],[1923,-20883,92,108,110,76],[1889,-20911,97,82,170,65],[1881,-20912,97,82,170,74],
  [1888,-20901,97,82,170,66],[1880,-20902,97,82,170,72],[1887,-20892,97,82,170,79],[1879,-20893,97,82,170,79],
  [1934,-20910,115,75,170,66],[1897,-20891,85,80,0,68],[1906,-20891,85,80,0,67],[1888,-20876,90,80,160,79],
  [1905,-20876,88,115,240,65],[1899,-20870,88,115,240,71],[1914,-20874,80,60,160,65],[1862,-20874,77,85,300,66],
  [1855,-20873,77,85,300,76],[1847,-20872,77,85,300,73],[1876,-20865,70,60,0,77],[1884,-20865,70,60,0,70],
  [1899,-20857,80,130,280,70],[1892,-20854,80,130,280,69],[1929,-20852,98,72,280,80],[1926,-20859,98,72,280,72],
  [1919,-20849,98,72,280,65],[1917,-20856,98,72,280,73],[1856,-20856,75,82,140,78],[1848,-20854,75,82,140,72],
  [1858,-20848,75,82,140,80],[1850,-20847,75,82,140,79],[1859,-20841,75,82,140,74],[1851,-20839,75,82,140,73],
  [1869,-20853,70,135,140,77],[1890,-20840,98,78,100,67],[1883,-20836,98,78,100,77],[1895,-20832,98,78,100,77],
  [1889,-20828,98,78,100,68],[1900,-20823,98,78,100,65],[1894,-20819,98,78,100,80],[1874,-20826,110,50,0,71],
  [1903,-20981,125,100,80,35],[1858,-20976,70,60,0,35],[1918,-20960,88,72,100,38],[1929,-20957,88,72,100,38],
  [1851,-20945,125,75,140,35],[1886,-20946,70,90,0,35],[1894,-20946,70,90,0,35],[1868,-20940,100,90,160,35],
  [1860,-20929,80,70,160,35],[1861,-20920,80,60,160,35],[1856,-20911,70,60,0,35],[1866,-20897,125,80,200,35],
  [1854,-20894,65,90,0,35],[1871,-20889,120,80,160,35],[1878,-20883,80,40,0,35],[1874,-20876,110,80,0,35],
  [1924,-20874,90,50,0,43],[1935,-20867,100,90,170,35],[1914,-20864,90,50,0,45],[1926,-20843,80,80,0,45],
  [1924,-20822,83,135,240,38],[1912,-20833,85,80,160,50],[1912,-20824,85,80,160,50]
]
/** The bodies of the flight leave their place to these houses and quays. */
export const combarroPads=[
  {x:1852,z:-21098,r:15},{x:1838,z:-21075,r:17},{x:1862,z:-21062,r:13},{x:1846,z:-21040,r:13},{x:1868,z:-21030,r:14},
  {x:1850,z:-21015,r:15},{x:1886,z:-21012,r:16},{x:1865,z:-20992,r:15},{x:1838,z:-21000,r:10},{x:1892,z:-20982,r:16},
  {x:1908,z:-20965,r:16},{x:1872,z:-20965,r:16},{x:1925,z:-20942,r:17},{x:1895,z:-20942,r:17},{x:1866,z:-20938,r:16},
  {x:1842,z:-20943,r:9},{x:1932,z:-20912,r:17},{x:1905,z:-20912,r:16},{x:1878,z:-20908,r:17},{x:1856,z:-20900,r:12},
  {x:1936,z:-20884,r:16},{x:1908,z:-20882,r:17},{x:1880,z:-20878,r:16},{x:1852,z:-20868,r:13},{x:1925,z:-20856,r:17},
  {x:1895,z:-20853,r:16},{x:1866,z:-20848,r:14},{x:1846,z:-20848,r:10},{x:1926,z:-20832,r:14},{x:1897,z:-20830,r:15},
  {x:1876,z:-20826,r:8},{x:1944,z:-20648,r:26}
]

export function buildCombarro(source:Area,height:Ground){
  const area=yards(source)
  oldTown(area,height)
  shore(area,height)
  harbour(area,height)
  marina(area,height)
}

const lime=[0xd8cfbb,0xa08f76,0xcdbfa4,0x978770,0xb3a48a,0xa8987f,0xc6b292,0x9c8c74]
const tile=[0x86503e,0x7c4a3a,0x925a46,0x754537]
function oldTown(area:Yards,height:Ground){
  for(const [i,[x,z,w,d,a,h]] of houses.entries()){
    // Two storeys at most: anything higher is the slope behind.
    const site=area(x,z,-a/100),wide=w/10+.25,deep=d/10+.25,ground=height(x,z)
    const low=Math.min(ground,...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
      const p=site.at(u*wide/2,v*deep/2)
      return height(p.x,p.z)
    }))-.5
    const eaves=ground+Math.max(3,h/10-1.1),stone=i%2===1
    site.put(lime[i%8],0,(low+eaves)/2,0,wide,eaves-low,deep,'house',Math.max(1,Math.round((eaves-ground)/2.9)))
    site.put(0xd9c9ac,0,(low+ground+.7)/2,0,wide+.1,ground+.7-low,deep+.1,'ashlar')
    site.put(0x8d5140,0,eaves+.06,0,wide+.7,.14,deep+.7)
    const across=wide>=deep,roof=across?site:area(x,z,-a/100+Math.PI/2)
    roof.put(tile[i%4],0,eaves+.12,0,Math.max(wide,deep)+.7,.2*Math.min(wide,deep)+.35,Math.min(wide,deep)+.7,'hip')
    if(i%4===0)site.put(stone?granite:white,wide*.2,eaves+1.5,deep*.12,.75,1.9,.75)
    // Timber balcony of the seafront houses, on two stone posts.
    if(x>1880&&i%3!==2){
      const paint=[0x5a3b2a,0x2f5d49,0x7c2f2c,0x38566f][i%4],face=area(x,z,-a/100)
      for(const side of [-1,1]){
        const v=side*(deep/2+.55),y=ground+2.95
        if(eaves-ground<5)continue
        face.put(0x6e5a46,0,y,v,wide*.82,.16,1.15)
        face.put(paint,0,y+1,v+side*.52,wide*.82,.09,.09)
        for(let k=-4;k<=4;k++)face.put(paint,k*wide*.1,y+.55,v+side*.52,.08,.95,.08)
      }
    }
  }
}

/** Granary of the Rías Baixas: chamber of stone or boards on pillars with
 *  their round caps, tiled roof, and a cross or a pinnacle on each gable. */
function granary(area:Yards,x:number,z:number,angle:number,base:number,seed:number){
  // The long side runs along U.
  const h=area(x,z,angle),wood=chance(seed*3.1)<.42,long=3.6+1.9*chance(seed*1.3),wide=2+.3*chance(seed*2.2)
  const stand=1.55+.35*chance(seed*5.7),floor=base+stand+.46,tall=1.95
  const tone=wood?[0x722529,0x66201f,0x5a3d2c,0x6d2326][Math.floor(4*chance(seed*9.4))]:[0x9b9586,0xaaa392,0x8e897c][seed%3]
  const posts=long>4.6?3:2
  for(let i=0;i<posts;i++)for(const v of [-1,1]){
    const u=(i/(posts-1)-.5)*(long-.6)
    h.put(0x8f897b,u,base+stand/2-.5,v*(wide/2-.22),.34,stand+1,.34)
    h.put(0xa49d8d,u,base+stand+.1,v*(wide/2-.22),.95,.26,.95,'cobble')
  }
  for(const v of [-1,1])h.put(0x989182,0,floor-.13,v*(wide/2-.16),long+.16,.26,.34)
  h.put(wood?tone:0x4a463e,0,floor+tall/2,0,long-.16,tall,wide-.16)
  // Corner posts, sill and lintel stand proud of the slats.
  for(const u of [-1,1])for(const v of [-1,1])h.put(tone,u*(long/2-.13),floor+tall/2,v*(wide/2-.13),.28,tall,.28)
  for(const y of [.12,tall-.13]){
    for(const v of [-1,1])h.put(tone,0,floor+y,v*(wide/2-.06),long,.26,.16)
    for(const u of [-1,1])h.put(tone,u*(long/2-.06),floor+y,0,.16,.26,wide)
  }
  const slats=Math.round(long/.42)
  for(const v of [-1,1])for(let i=1;i<slats;i++)h.put(tone,(i/slats-.5)*long,floor+tall/2,v*(wide/2-.07),.2,tall-.4,.1)
  for(const u of [-1,1])for(let i=1;i<5;i++)h.put(tone,u*(long/2-.07),floor+tall/2,(i/5-.5)*wide,.1,tall-.4,.19)
  h.put(wood?tone:0x9b9586,0,floor+tall+.06,0,long+.34,.16,wide+.4)
  h.put(wood?tone:0xa39c8d,0,floor+tall+.12,0,long+.2,.72,wide+.1,'gable')
  h.put(tile[seed%4],0,floor+tall+.2,0,long+.02,.84,wide+.56,'gable')
  const ridge=floor+tall+.95
  for(const u of [-1,1]){
    const e=u*(long/2-.05)
    h.put(0xaaa392,e,ridge+.1,0,.3,.24,.3)
    h.put(0xaaa392,e,ridge+.5,0,.13,.72,.13)
    if((u>0)!==(seed%3===0))h.put(0xaaa392,e,ridge+.58,0,.12,.12,.46)
    else h.put(0xaaa392,e,ridge+.3,0,.24,.14,.24)
  }
}

function shore(area:Yards,height:Ground){
  const top=2.55
  // Rough wall in lengths of six metres, each with its own shade and height.
  for(let i=1;i<seaWall.length;i++){
    const {yard,length}=along(area,seaWall[i-1],seaWall[i]),n=Math.max(1,Math.round(length/6))
    yard.solid(length/2,1.4,length,2.8)
    for(let k=0;k<n;k++){
      const u=(k+.5)*length/n,r=chance(i*17+k),rise=top+.5*(r-.5)
      yard.put([0xffeed2,0xe6d5b8,0xfff4de,0xd6c4a6][Math.floor(4*r)],u,(rise-1.5)/2,1.5,length/n+.03,rise+1.5,3,'ashlar')
      yard.put(0x8d8778,u,rise+.06,1.5,length/n-.1,.16,3.1)
      // Yard of beaten earth and flags under the granaries.
      yard.put(0x8f8570,u,top-.35,6.6,length/n+.03,.6,7.4)
      if(r>.25){
        const p=yard.at(u,-.9)
        area(p.x,p.z,6.3*r).put(0x6f6a55,0,.1,0,1.5+r,.8,1.3+r,'rubble')
      }
    }
  }
  // The granaries stand in a row, end on to the sea or a little turned.
  const rows:[number,number,number][]=[[1,0,6],[2,1,7],[3,1,3],[6,0,4],[7,0,2],[8,0,9]]
  let seed=1
  for(const [edge,from,count] of rows){
    const {yard,length}=along(area,seaWall[edge-1],seaWall[edge])
    for(let k=from;k<count;k++){
      const u=(k+.55)*length/count,turn=.35*(chance(seed*4.9)-.5),p=yard.at(u,3.3)
      const a=Math.atan2(seaWall[edge-1][1]-seaWall[edge][1],seaWall[edge][0]-seaWall[edge-1][0])
      granary(area,p.x,p.z,a+Math.PI/2+turn,top,seed++)
    }
  }
  // Those of A Chousa, round the square.
  for(const [x,z,a] of [[1874,-20806,.5],[1881,-20810,.45],[1889,-20814,.5],[1897,-20817,.4]] as const)
    granary(area,x,z,a+Math.PI/2,Math.max(height(x,z),2.4)+.1,seed++)
  calvary(area,1905,-20806,height)
  calvary(area,1940,-20944,height)
  // Terrace of O Peirao with its white awnings.
  const pier=area(1938,-20942,-.35),y=Math.max(2.6,height(1938,-20942))
  for(let i=0;i<4;i++){
    pier.put(0xe9e6da,-7+4.6*i,y+2.75,0,4,.16,4)
    for(const [u,v] of [[-1.8,-1.8],[1.8,-1.8],[1.8,1.8],[-1.8,1.8]])pier.put(0x6b6257,-7+4.6*i+u,y+1.35,v,.1,2.7,.1)
  }
  // Boats aground and at their buoys off the wall.
  for(let i=0;i<16;i++){
    const x=1962+62*chance(i*3.7+2),z=-20770+70*(chance(i*5.3)-.6)
    if([[0,0],[5,0],[-5,0],[0,5],[0,-5]].some(([u,v])=>height(x+u,z+v)!==0)||x<1900+(z+20830)*.1)continue
    const boat=area(x,z,2.2+.5*chance(i),true),long=4.4+2*chance(i*8.1)
    boat.solid(0,0,2,long)
    smallCraft(boat,long,i*7+3)
  }
}

/** Calvary: steps, shaft, capital and cross. */
function calvary(area:Yards,x:number,z:number,height:Ground){
  const c=area(x,z,-.5),y=Math.max(2.5,height(x,z)),tone=0xa79f8f
  for(let i=0;i<3;i++)c.put(tone,0,y+.14+.27*i,0,2.9-.75*i,.28,2.9-.75*i)
  c.put(tone,0,y+1.2,0,.62,.8,.62)
  c.put(tone,0,y+3,0,.28,3,.28)
  c.put(tone,0,y+4.6,0,.62,.34,.62)
  c.put(tone,0,y+5.35,0,.2,1.2,.2)
  c.put(tone,0,y+5.5,0,.9,.2,.2)
}

const railing=(yard:Yard,length:number,top:number,v=.3)=>{
  for(const y of [.55,1.05])yard.put(0xd9dcda,length/2,top+y,v,length,.07,.07,'balcony')
  for(let u=1;u<length;u+=2.4)yard.put(0xd9dcda,u,top+.55,v,.08,1.1,.08,'balcony')
}

function harbour(area:Yards,height:Ground){
  quays(area,northQuay,14,3.5)
  quays(area,southOfIt,9,3.45,2)
  quays(area,head,10,3.5,1)
  quays(area,fishQuay,16,3,1)
  quays(area,mole,11,2.9,3)
  quays(area,moleBack,9,3.3,2)
  armour(area,moleBack,3.1,4)
  // Wave wall of the mole and the red light at its head.
  for(let i=1;i<moleBack.length-1;i++){
    const {yard,length}=along(area,moleBack[i-1],moleBack[i])
    yard.put(concrete,length/2,3.95,.9,length,1.5,.9)
  }
  lightPost(area,2005,-20350,3,0xb5342c)
  // Commercial block of the marina: one storey under a deck, glazed to the
  // north behind a row of frames, with three lift and skylight housings.
  const {yard,length}=along(area,northQuay[0],northQuay[1]),mid=length*.66,y=3.55
  yard.put(0xcfcbc0,mid,y+2,24,88,4.2,25)
  for(const v of [11.4,36.6])yard.put(0x2c4450,mid,y+1.8,v,84,2.6,.16,'pane')
  for(let u=-42;u<=42;u+=6)for(const v of [11.3,36.7])yard.put(0xe4e2da,mid+u,y+2,v,.45,4.1,.3)
  yard.put(0xbab6aa,mid,y+4.25,24,91,.35,28)
  for(const [u,w,d] of [[-26,13,8],[2,9,9],[21,9,11]] as const){
    yard.put(0xe1dfd6,mid+u,y+5.9,25,w,3,d)
    yard.put(0x2c4450,mid+u,y+6.1,25,w+.06,1.1,d+.06,'pane')
  }
  for(let u=-44;u<=44;u+=5.5){
    yard.put(0xe7e8e4,mid+u,y+5.2,9.3,.16,3,.16)
    yard.put(0xe7e8e4,mid+u,y+6.6,7,.16,.16,5)
  }
  railing(yard,length,3.6)
  // Harbour office on the head of the north quay.
  const office=area(2004,-20589,.32)
  office.put(0xd3cdbf,0,5.2,0,13,3.4,11)
  office.put(0x2c4450,0,5.3,0,13.1,1.5,9,'pane')
  office.put(0xe3e0d6,0,7.1,0,14,.4,12)
  for(let i=0;i<22;i++)yard.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0x2f4d6b][i%6],10+2.9*(i%11),3.56,10+16*Math.floor(i/11),1,1,1,'car')
  const park=along(area,southOfIt[2],southOfIt[3]).yard
  for(let i=0;i<24;i++)if(chance(i*2.9)<.8)park.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0x2f4d6b][i%6],4+2.9*i,Math.max(3.5,height(park.at(4+2.9*i,13).x,park.at(4+2.9*i,13).z))+.02,13,1,1,1,'car')
  // Travel lift over the slip and boats ashore in the yard.
  const lift=area(1764,-20488,-.95)
  for(const u of [-4,4])for(const v of [-4.5,4.5])lift.put(0x2c5f93,u,6.4,v,.45,6.8,.45)
  for(const u of [-4,4])lift.put(0x2c5f93,u,9.9,0,.5,.6,9.6)
  lift.put(0x2c5f93,0,9.9,4.5,8.4,.6,.5)
  for(let i=0;i<9;i++){
    const x=1722+5.4*(i%5)+2*chance(i),z=-20452+17*Math.floor(i/5),b=area(x,z,.4+.5*chance(i*3)),long=7+3*chance(i*2),g=Math.max(3,height(x,z))
    b.put(i%3?white:0x2d5a7c,0,g+1.5,0,2.6,2.2,long,'hull')
    b.put(white,0,g+2.6,0,1.6,.6,long*.35)
    for(const v of [-2,2])b.put(steel,0,g+.4,v,1.6,.8,.3)
  }
  for(const b of [
    {bow:[1771,-20464],stern:[1776,-20446],beam:5.2,hull:0x2f6f5b},{bow:[1767,-20437],stern:[1760,-20420],beam:5,hull:0x2f6f5b},
    {bow:[1847,-20388],stern:[1824,-20378],beam:6.5,hull:0x4f6a72},{bow:[1871,-20369],stern:[1852,-20375],beam:5.4,hull:0xb5463a},
    {bow:[1872,-20374],stern:[1892,-20372],beam:5.4,hull:0x31475c}] as const)ship(area,height,{...b,kind:'inshore'})
  // Nets, crates and mussel ropes on the fish quay.
  const fish=along(area,mole[0],mole[1]).yard
  for(let i=0;i<14;i++)fish.put([0x2f6f9c,0xd98b2b,0x2f7a5a,0xc9a23a][i%4],8+3.2*i,3.4,3+2*chance(i),1.8,.9,1.4)
}

export function lightPost(area:Yards,x:number,z:number,base:number,paint:number){
  const l=area(x,z,0)
  l.put(concrete,0,base+.5,0,2.2,1,2.2)
  l.put(paint,0,base+3,0,.9,4.2,.9)
  l.put(white,0,base+5.2,0,1.5,.2,1.5)
  l.put(paint,0,base+5.8,0,.5,1,.5)
  l.put(dark,0,base+2,.5,.5,1.7,.1)
}

function marina(area:Yards,height:Ground){
  // Four fingers of pleasure craft, outer pontoon, and the walkway they hang from.
  const walk=area(1919,-20634,Math.atan2(-46,133),true)
  walk.put(0xa59a86,0,.5,0,140,.16,2.4)
  walk.put(0x364447,0,.12,0,140,.62,2.3)
  pontoon(area,height,[1850,-20650],[1800,-20516],{size:7.5,gap:3.7})
  pontoon(area,height,[1882,-20639],[1823,-20491],{size:8.5,gap:4})
  pontoon(area,height,[1919,-20626],[1858,-20474],{size:9.5,gap:4.4,sail:.35})
  pontoon(area,height,[1957,-20612],[1900,-20452],{size:11,gap:4.9,sail:.45})
  pontoon(area,height,[2008,-20572],[1950,-20427],{size:10,gap:6.2,sides:[1],sail:.5,fill:.75})
  pontoon(area,height,[1770,-20477],[1858,-20449],{size:10,gap:4.6,sides:[1],sail:0})
  pontoon(area,height,[1779,-20562],[1752,-20522],{size:6,gap:2.9,sides:[-1],sail:0})
  // Local boats on four short pontoons north of the quay, the boats of the
  // mussel trips at the head.
  for(const [x,z] of [[1923,-20691],[1946,-20681],[1975,-20669],[1998,-20659]])
    pontoon(area,height,[x,z],[x+7,z-22],{size:5.4,gap:2.9,sail:0})
  for(const b of [{bow:[2013,-20566],stern:[2003,-20541],beam:7,hull:0x2f6f5b},{bow:[2002,-20539],stern:[1993,-20520],beam:6.5,hull:white}] as const)
    ship(area,height,{...b,kind:'inshore'})
}
