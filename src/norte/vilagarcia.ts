import type {Area as Basic,Site as BasicSite,Zone} from './zone.ts'
import {at,flashes} from './at.ts'
import {noise} from '../noise.ts'
import {outfit} from '../moored.ts'

// Vilagarcía, Vilaxoán, Carril and Cortegada, read on the 2023 orthophoto of
// the Xunta (© Instituto de Estudos do Territorio. Xunta de Galicia) at 25 and
// 50 cm a pixel: quays, moles, pontoons, tanks, cranes, container stacks and
// the plots of the clam beds. Places and plans are measured there. Heights,
// colours of the boats and which berths are taken are scenery, not surveyed.
type Kind=NonNullable<Parameters<BasicSite['put']>[7]>|'cargo'|'rock'|'hip'|'fitting'|'tree'
type Point=[number,number,number]
// port.ts hands over more brushes than zone.ts names.
type Site=Omit<BasicSite,'put'> & {
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind)=>void
  beam:(c:number,a:Point,b:Point,width:number,kind?:'box'|'fitting')=>void
  facing:(width:number,edge:number,top:number)=>void
}
type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
type Ground=(x:number,z:number)=>number
type Spot=readonly [x:number,z:number]

const white=0xf1efe6,concrete=0xbdb9ad,steel=0x7d8686,dark=0x30363a,glass=0x23424a

/** Frame of a stretch from `a` to `b`: u along it, v to its right. */
const frame=([ax,az]:Spot,[bx,bz]:Spot)=>({x:(ax+bx)/2,z:(az+bz)/2,
  angle:Math.atan2(az-bz,bx-ax),length:Math.hypot(bx-ax,bz-az)})
const pairs=<T,>(list:readonly T[])=>list.slice(1).map((b,i)=>[list[i],b] as const)

// Edges of the quays, walked with the land on the right.
type Quay={line:readonly Spot[],depth:number,top:number,stone?:boolean}
export const quays:readonly Quay[]=[
  // Ferrazo: north berth, diagonal face, crane berth and the quay of the tanks.
  {line:[[-4708,-39637],[-4708,-39609],[-4327,-39600],[-4200,-39434],[-4212,-39425],[-4462,-39363],[-4456,-39336],[-4484,-39329],[-4429,-39103],[-4391,-39110]],depth:18,top:3.5},
  // Long quay before the sheds, and both sides of the central pier.
  {line:[[-4391,-39110],[-4003,-38999],[-3943,-39295],[-3805,-39266],[-3865,-38969],[-3842,-38963],[-3842,-38952]],depth:20,top:3.5},
  {line:[[-3612,-38887],[-3523,-39070]],depth:14,top:3.6,stone:true},
  {line:[[-3523,-39071],[-3584,-39132]],depth:14,top:2.6},
  {line:[[-3510,-39236],[-3452,-39208],[-3381,-39363]],depth:12,top:3.6,stone:true},
  // Promenade of the yacht harbour and south face of the passenger pier.
  {line:[[-3371,-39383],[-3305,-39520],[-3247,-39648],[-3378,-39711]],depth:12,top:3.8,stone:true},
  {line:[[-3378,-39711],[-3432,-39729],[-3662,-39843],[-3630,-39913]],depth:16,top:3.5},
  // Vilaxoán: east quay, slip, inner mole, south quay and west quay.
  {line:[[-5046,-38420],[-5031,-38485]],depth:12,top:3.7,stone:true},
  {line:[[-5067,-38264],[-5042,-38366]],depth:14,top:3.9,stone:true},
  {line:[[-5118,-38256],[-5067,-38264]],depth:10,top:3.7,stone:true},
  {line:[[-5230,-38301],[-5142,-38277]],depth:12,top:3.6,stone:true},
  {line:[[-5187,-38459],[-5230,-38301]],depth:28,top:3.6},
  // Carril: the ramp quay and the promenade beside the garden.
  {line:[[-4117,-41134],[-4073,-41216],[-4066,-41223],[-4016,-41241]],depth:11,top:3.7,stone:true},
  {line:[[-4016,-41241],[-3968,-41240],[-3944,-41262]],depth:9,top:3.7,stone:true},
  // Cannery of Punta do Castelete.
  {line:[[-5622,-37944],[-5608,-38114],[-5578,-38116],[-5551,-38067]],depth:9,top:4.2}
]
// Moles with water on both sides: centre line, width, height, and the sides
// (left and right of the walk) where armour stone slopes into the water.
type Mole={line:readonly Spot[],width:number,top:number,left?:boolean,right?:boolean,wall?:boolean}
export const moles:readonly Mole[]=[
  // Yacht harbour: root, outer arm, walkway to the north and spur to the south.
  {line:[[-3376,-39374],[-3523,-39441]],width:21,top:3.6},
  {line:[[-3578,-39377],[-3504,-39526]],width:39,top:3.7},
  {line:[[-3520,-39531],[-3457,-39670]],width:5,top:3.1},
  {line:[[-3590,-39380],[-3612,-39309]],width:5,top:3,left:true,right:true},
  // Short curved arm under the passenger pier.
  {line:[[-3425,-39722],[-3446,-39698],[-3420,-39686]],width:7,top:3.1},
  // Vilaxoán: north breakwater, head of the west one and the net quay.
  {line:[[-5008,-38487],[-5024,-38502],[-5088,-38558],[-5104,-38567],[-5130,-38574],[-5178,-38583]],width:10,top:4,left:true,right:true},
  {line:[[-5201,-38452],[-5195,-38495]],width:15,top:4,left:true,right:true},
  {line:[[-5131,-38266],[-5110,-38334]],width:26,top:3.4},
  // Carril: the two arms of the small harbour and the old pier.
  {line:[[-4164,-41222],[-4187,-41157]],width:10,top:3.5,wall:true},
  {line:[[-4188,-41156],[-4117,-41131],[-4034,-41096]],width:9,top:3.5,wall:true},
  {line:[[-4014,-41238],[-4014,-41282]],width:5,top:2.9}
]
// Armour stone against land, walked with the land on the right.
export const armour:readonly (readonly Spot[])[]=[
  [[-4601,-39060],[-4649,-39243],[-4680,-39380],[-4733,-39634]],
  [[-3842,-38954],[-3612,-38887]],
  [[-3630,-39914],[-3404,-39808],[-3320,-39770]],
  [[-5130,-38240],[-5264,-38265],[-5212,-38488]]
]

type Fleet='yachts'|'launches'|'dories'|'trawlers'|'none'
type Pontoon={line:readonly Spot[],fleet:Fleet,pitch:number,size:number,sides?:readonly number[],free?:number}
export const pontoons:readonly Pontoon[]=[
  {line:[[-3287,-39595],[-3400,-39650]],fleet:'yachts',pitch:5.4,size:10.5,free:.3},
  {line:[[-3300,-39559],[-3342,-39581],[-3373,-39572],[-3440,-39602]],fleet:'yachts',pitch:5.2,size:9.5,free:.3},
  {line:[[-3317,-39519],[-3365,-39541],[-3386,-39534],[-3460,-39566]],fleet:'yachts',pitch:4.5,size:8.8,free:.15},
  {line:[[-3329,-39486],[-3377,-39508],[-3401,-39503],[-3473,-39536]],fleet:'launches',pitch:4.7,size:8.4,free:.15},
  {line:[[-3346,-39452],[-3394,-39477],[-3417,-39471],[-3466,-39492]],fleet:'launches',pitch:4.5,size:7.8,free:.12},
  {line:[[-3362,-39426],[-3409,-39443],[-3438,-39442],[-3480,-39461]],fleet:'launches',pitch:4.2,size:6.9,free:.1},
  // Gangway that joins them along the promenade.
  {line:[[-3362,-39426],[-3282,-39604]],fleet:'none',pitch:9,size:0},
  {line:[[-3565,-39366],[-3597,-39302]],fleet:'none',pitch:9,size:0},
  {line:[[-3585,-39275],[-3511,-39238]],fleet:'none',pitch:9,size:0},
  // Vilaxoán: the two of the fishing fleet, the small craft and the red boats
  // of the shellfish gatherers.
  {line:[[-5195,-38426],[-5143,-38411]],fleet:'trawlers',pitch:10.6,size:16,free:.1},
  {line:[[-5216,-38349],[-5166,-38335]],fleet:'trawlers',pitch:7.6,size:13,free:.05},
  {line:[[-5041,-38440],[-5097,-38455]],fleet:'dories',pitch:3.4,size:5.6,free:.2},
  {line:[[-5093,-38260],[-5081,-38327]],fleet:'dories',pitch:3.3,size:6.2,free:.08},
  {line:[[-5051,-38341],[-5084,-38350]],fleet:'none',pitch:9,size:0},
  // Carril.
  {line:[[-4160,-41214],[-4117,-41199]],fleet:'dories',pitch:3.3,size:5.8,free:.06},
  {line:[[-4176,-41187],[-4125,-41171]],fleet:'dories',pitch:3.3,size:5.8,free:.06},
  {line:[[-4180,-41157],[-4126,-41139]],fleet:'dories',pitch:3.1,size:5.6,free:.05,sides:[-1]},
  {line:[[-4073,-41217],[-4149,-41245]],fleet:'dories',pitch:3.6,size:5.4,free:.35}
]

// Centre, radius and height of each tank; the small ones are lower.
const tanks:readonly [number,number,number,number][]=[
  [-4607.5,-39226,11.4,19],[-4581.5,-39234,7.8,19],[-4561,-39239,7.3,18],[-4525,-39252,7.8,20],
  [-4525,-39187,12.8,20],[-4554.5,-39179,12.8,20],[-4587.5,-39182,5,16],[-4601.5,-39178.5,5,14],
  [-4580.5,-39156,15,19],[-4547,-39149,12.8,19],[-4517.5,-39157,13.7,19],[-4575,-39123,13.3,19],
  // Silos behind the sheds.
  [-4138.5,-38849,7.3,12],[-4124,-38852,4.6,8],[-4142,-38836,4.6,8],[-4131,-38829,6,9],[-4103.5,-38839,7.8,12],[-4109.5,-38818,7.8,12],
  ...([0,1,2,3] as const).flatMap(i=>[[-3970+10.3*i,-38760+.4*i,4.3,12],[-3969+10.2*i,-38751-.3*i,4.1,12]] as [number,number,number,number][])
]
// Container yards: centre, rows of 12 m, stacks across and tallest stack.
const yards:readonly [x:number,z:number,long:number,across:number,tiers:number][]=[
  [-4441,-39554,2,9,2],[-4386,-39558,3,8,2],[-4471,-39499,3,9,3],[-4420,-39501,3,6,2],[-4379,-39524,3,7,2],
  [-4343,-39460,2,8,2],[-4280,-39468,4,4,1],[-4427,-39430,1,6,2],[-4523,-39462,2,11,2],[-4522,-39420,1,10,2],[-4350,-39555,1,7,2]
]
const freight=[0x9a4338,0xa85a45,0x3f6c86,0x8fa3a8,0xd6d3c8,0x7d3b36,0x4f7f7a,0xc9c5b8,0xb0563f,0x35536b]
const slant=.261

/** Trees that the flight of 2009 read as buildings in the wood of Cortegada. */
const wood:readonly Spot[]=[[-4918,-41778],[-4470,-41921],[-4480,-41858],[-4317,-41826],[-4313,-41722],[-4262,-41721],[-4332,-41715],
  [-4440,-41980],[-4485,-41623],[-4758,-41398],[-4692,-41331],[-4801,-41310],[-4606,-41396]]

// Clam beds: corners of each concession, and the strips inside it.
const beds:readonly {corners:readonly [Spot,Spot,Spot,Spot],strips:number}[]=[
  {corners:[[-4022,-40574],[-3700,-40258],[-3785,-40148],[-4130,-40440]],strips:12},
  {corners:[[-3890,-40640],[-3560,-40246],[-3440,-40355],[-3770,-40790]],strips:13},
  {corners:[[-4990,-41050],[-4740,-41030],[-4740,-40935],[-4980,-40965]],strips:7},
  {corners:[[-4440,-41480],[-4250,-41470],[-4260,-41330],[-4450,-41340]],strips:6}
]

function works(basic:Basic,height:Ground){
  const area=basic as unknown as Area
  for(const q of quays)for(const [i,[a,b]] of pairs(q.line).entries()){
    const f=frame(a,b),site=area(f.x,f.z,f.angle)
    // Corners overlap a little: each stretch ends a hair lower than the last.
    const top=q.top-.012*(i%3)
    apron(site,f.length,q.depth,top)
    if(q.stone)site.facing(f.length,0,top)
    site.put(0xa8a499,0,top+.28,.25,f.length,.22,.4)
    if(f.length>60)for(let u=-f.length/2+15;u<f.length/2;u+=45)lamp(site,u,top,q.depth-2)
  }
  for(const m of moles){
    for(const [i,[a,b]] of pairs(m.line).entries()){
      const f=frame(a,b),site=area(f.x,f.z,f.angle),top=m.top-.012*(i%3)
      // Half a width more on each side closes the elbows.
      const lap=m.width*.28
      causeway(site,f.length+lap,m.width,top)
      if(m.wall)site.put(concrete,0,top+.55,-m.width/2+.3,f.length+lap,1,.5,'wall')
      if(m.left)stones(area,f,-m.width/2,-1,top)
      if(m.right)stones(area,f,m.width/2,1,top)
    }
    if(m.left&&m.right){
      // Round head.
      const [a,b]=m.line.slice(-2),f=frame(a,b),site=area(f.x,f.z,f.angle),r=m.width/2
      site.solid(f.length/2+4,0,8,m.width+9)
      for(let i=0;i<39;i++){
        const t=-Math.PI/2+Math.PI*((i%13)+.5*noise(i,3.1))/12,k=r+.6+1.9*Math.floor(i/13)
        rock(area,site.at(f.length/2+k*Math.cos(t),k*Math.sin(t)),i,m.top-.55-.95*Math.floor(i/13))
      }
    }
  }
  for(const line of armour)for(const [a,b] of pairs(line))stones(area,frame(a,b),0,-1,3.5)
  for(const p of pontoons)pontoon(area,height,p)
  ferrazo(area,height)
  harbour(area,height)
  lights(area)
  seafront(area,height)
  for(const b of beds)stakes(area,height,b)
  laurels(area,height)
}

// A body of masonry wider than 5 m makes the houses of the flight give way
// around it. The sheds of these quays must stay, so the wall is a narrow strip
// and the floor behind it a thin slab.
const strip=4.9
function apron(site:Site,length:number,depth:number,top:number){
  site.solid(0,depth/2,length,depth)
  site.quay(0,strip/2,length,strip,top)
  site.put(0xbab5aa,0,top-1.25,(depth+strip)/2,length,2.8,depth-strip)
}
function causeway(site:Site,length:number,width:number,top:number){
  if(width<=strip*1.1)return site.quay(0,0,length,Math.min(width,strip),top)
  site.solid(0,0,length,width)
  const edge=Math.min(strip,width/2)
  for(const s of [-1,1])site.quay(0,s*(width-edge)/2,length,edge,top)
  if(width>2*edge)site.put(0xbab5aa,0,top-1.25,0,length,2.8,width-2*edge)
}

function lamp(site:Site,u:number,y:number,v:number){
  site.put(steel,u,y+4.5,v,.16,9,.16)
  site.put(0xe4e6e2,u,y+9,v-.6,.3,.14,1.3)
}

function rock(area:Area,p:{x:number,z:number},i:number,y:number){
  const r=noise(i*5.3+3,p.x),s=noise(p.z,i*4.3+2)
  area(p.x,p.z,6.28*r).put(s<.35?0x9a9285:r<.5?0xa89f8f:0x857e72,0,y+.3*s,0,1.8+1.3*r*r,1.4+.8*s,1.8+1.2*s*s,'rubble')
}
/** Armour along a frame: a dark slope that holds from afar, stones on it. */
function stones(area:Area,f:ReturnType<typeof frame>,edge:number,side:number,top:number){
  const site=area(f.x,f.z,f.angle)
  site.solid(0,edge+side*3.2,f.length,6.4)
  const slope=area(f.x,f.z,f.angle+(side>0?Math.PI:0))
  slope.slope(0x7b766b,0,-side*edge-3.4,f.length,1,7.4,-1.9,top-.4)
  const n=Math.ceil(f.length/2.3)
  for(let j=0;j<3;j++)for(let i=0;i<n;i++)
    rock(area,site.at(-f.length/2+(i+.5*(j%2)+.5*noise(i,j*7.9))*2.3,edge+side*(.6+1.9*j+.9*noise(i*2.9,j))),3*i+j,top-.6-1.2*j)
}

function pontoon(area:Area,height:Ground,p:Pontoon){
  let n=0
  for(const [a,b] of pairs(p.line)){
    const f=frame(a,b),site=area(f.x,f.z,f.angle,true),half=f.length/2,width=p.fleet==='none'?2.2:2.5
    const reach=p.size+1
    if(p.size&&!p.sides)site.solid(0,0,f.length,width+2*reach)
    else site.solid(0,p.size?-reach/2:0,f.length,width+(p.size?reach:0))
    site.put(0x58605e,0,.12,0,f.length+1.2,.6,width-.2)
    site.put(p.fleet==='yachts'||p.fleet==='launches'?0xb39a78:0xa9a89f,0,.5,0,f.length+1.2,.16,width)
    for(let u=-half+4;u<half;u+=17)site.put(dark,u,1.2,(width/2+.2)*(Math.round(u)%2?1:-1),.3,3.4,.3)
    if(!p.size)continue
    for(const side of p.sides??[-1,1])for(let u=-half+p.pitch*.6;u<half-p.pitch*.3;u+=p.pitch){
      const i=n++,r=noise(a[0]+i*3.7,a[1]+side*5.1)
      if(r<(p.free??0))continue
      const size=p.size*(.86+.3*noise(i*1.9+a[1],side+2.2)),v=side*(width/2+.5+size/2)
      const c=site.at(u,v),tip=site.at(u,side*(width/2+.5+size))
      if(height(c.x,c.z)!==0||height(tip.x,tip.z)!==0)continue
      boat(area,c.x,c.z,f.angle+(side<0?Math.PI:0),size,p.fleet,i,Math.round(97*r))
    }
  }
}

/** One boat at its berth, bow towards -v. The pontoon holds the contact. */
function boat(area:Area,x:number,z:number,angle:number,size:number,fleet:Fleet,i:number,tone:number){
  const it=area(x,z,angle,true)
  if(fleet==='trawlers')return trawler(it,size,tone)
  if(fleet==='dories'){
    const shell=[0xb5463a,0xc2523f,white,0x3f7f86,0xa83f35,0x35617c,white,0xc9623f][tone%8],beam=size*.37
    it.put(shell,0,.25,0,beam,.95,size,'hull')
    it.put(0xb39c7c,0,.61,.08*size,beam*.74,.05,size*.66,'fitting')
    for(const k of [-.16,.1])it.put(0xd6c6a4,0,.72,k*size,beam*.8,.07,.3,'fitting')
    it.put(0x2b3439,0,.75,size*.5+.12,.4,.75,.42,'fitting')
    if(i%4===0)it.put(0xe3e2da,0,.95,-.18*size,beam*.55,.75,size*.2)
    return
  }
  const sail=fleet==='yachts'?tone%10<7:tone%10<2,beam=size*.34
  it.put([white,white,0xdde5e5,0xc8d1cd,0x254862,white,0xe8e4d8][tone%7],0,.35,0,beam,1.38,size,'hull')
  it.put(white,0,1.06,-.35,beam*.62,.48,size*.48)
  it.put(glass,0,1.29,-.3,beam*.63,.2,size*.35,'fitting')
  it.put(white,0,1.46,-.3,beam*.66,.16,size*.38,'fitting')
  // One in three carries every fitting; the rest keep what tells at a distance.
  if(i%3===0)return outfit(it,size,tone*7+i,sail)
  const aft=size/2,cover=[0x294d61,0x375d7a,0x4d5351,0x885044,0xc1b9a7][(tone+i)%5]
  if(!sail){
    it.put(0x293745,0,.75,aft+.22,.6,1.1,.5,'fitting')
    it.put(cover,0,2.05,.12*size,beam*.56,.09,size*.13)
    for(const s of [-1,1])it.beam(0xb7c4c4,[s*beam*.27,1.2,.12*size],[s*beam*.27,2.05,.12*size],.05,'fitting')
    return
  }
  const mast=size*1.36+1.65
  it.put(0xbfc6c2,0,mast/2+.44,-.84,.13,mast-.88,.14)
  it.put(0x8d999a,0,mast*.54,-.84,2.5,.08,.1)
  it.put(cover,0,2.3,1.06,.3,.42,size*.38)
  it.beam(0x838884,[0,mast,-.84],[0,.94,-size*.45],.04)
  it.beam(0x414948,[0,mast,-.84],[0,.92,size*.46],.034)
}
/** Small inshore fishing boat: sheer hull, wheelhouse, gallows and mast. */
function trawler(it:Site,size:number,tone:number){
  const beam=size*.31,shell=[0x2f6f6a,0x2d5a7c,0x3c7d4f,white,0xa9443a,0x2f6f8a][tone%6]
  it.put(shell,0,.72,0,beam,2.3,size,'hull')
  it.put(0xa08a6c,0,1.6,.06*size,beam*.78,.08,size*.66)
  for(const s of [-1,1])it.put(white,s*beam*.43,1.75,.08*size,.12,.34,size*.6)
  const h=-.14*size
  it.put(white,0,2.35,h,beam*.6,2,size*.24)
  it.put(glass,0,2.85,h,beam*.615,.55,size*.2)
  it.put(white,0,3.42,h,beam*.68,.16,size*.28)
  it.beam(0xd9d6cb,[0,3.4,h+.6],[0,6.6,h+.6],.13)
  it.beam(0xd9d6cb,[0,5.8,h+.6],[0,2.3,-size*.46],.04)
  for(const s of [-1,1])it.beam(0xc9a23a,[s*beam*.36,1.4,size*.4],[s*beam*.3,4,size*.4],.14)
  it.beam(0xc9a23a,[-beam*.3,4,size*.4],[beam*.3,4,size*.4],.14)
  it.beam(0x59615f,[0,6.3,h+.6],[0,4,size*.4],.04)
  it.put([0x2f7a5a,0xc46a34,0x3b6f9a][tone%3],0,1.8,size*.2,beam*.5,.5,size*.13)
}

function tug(area:Area,x:number,z:number,angle:number,size:number){
  const it=area(x,z,angle,true),beam=size*.34
  it.solid(0,0,beam,size)
  it.put(0xc8452c,0,.9,0,beam,3.1,size,'hull')
  it.put(0x22282b,0,1.95,0,beam*.9,.3,size*.9,'hull')
  it.put(0x9a5040,0,2.1,.16*size,beam*.72,.12,size*.5)
  it.put(0xd8552f,0,3.1,-.1*size,beam*.66,2,size*.34)
  it.put(white,0,5,-.14*size,beam*.48,1.9,size*.2)
  it.put(glass,0,5.35,-.14*size,beam*.49,.8,size*.205)
  it.put(white,0,6.1,-.14*size,beam*.54,.2,size*.23)
  for(const s of [-1,1])it.put(0x2b3134,s*beam*.2,4.9,.07*size,.9,2.4,1.1)
  it.beam(white,[0,6,-.1*size],[0,10.5,-.1*size],.2)
  it.put(0x3a4144,0,2.6,.25*size,1.6,1.1,1.4)
}

/** Round tank of flat plates: each box crosses the axis and gives two faces. */
function drum(area:Area,x:number,z:number,r:number,y:number,h:number,tint:number,n=28){
  const w=2*r*Math.cos(Math.PI/n),d=2*r*Math.sin(Math.PI/n)
  for(let i=0;i<n/2;i++)area(x,z,i*2*Math.PI/n).put(tint,0,y+h/2,0,w,h,d)
}
function tank(area:Area,height:Ground,[x,z,r,h]:readonly [number,number,number,number]){
  const y=height(x,z)-.3
  drum(area,x,z,r,y,h,0xe6e5dd)
  drum(area,x,z,r+.1,y+h-.5,.3,0xb9bcb8)
  for(let k=1;k<4;k++)drum(area,x,z,r*(1-k*.25),y+h+r*.05*(k-1),r*.05,0xdcdcd5,14)
  // Winding stair.
  for(let i=0;i<14;i++){
    const a=.6+i*.11,p=area(x+(r+.5)*Math.cos(a),z+(r+.5)*Math.sin(a),-a)
    p.put(steel,0,y+h*(i+1)/14,0,1,.18,r*.14,'balcony')
  }
}

/** Slewing portal crane. The jib points along +v of its angle. */
function crane(area:Area,x:number,z:number,y:number,turn:number,jib:number,rise:number,tint:number,rail=slant){
  const base=area(x,z,rail),top=area(x,z,turn),deck=y+11
  for(const u of [-5,5])for(const v of [-5,5]){
    base.beam(tint,[u,y,v],[u*.62,deck,v*.62],.95)
    base.put(dark,u,y+.55,v,2.6,1.1,1.1)
  }
  for(const s of [-1,1]){
    base.beam(tint,[s*5,y+1,-5],[s*3.1,deck,3.1],.35)
    base.beam(tint,[-5,y+1,s*5],[3.1,deck,s*3.1],.35)
  }
  base.put(tint,0,deck+.4,0,7.6,1,7.6)
  top.put(0x59615f,0,deck+1.5,0,4,1.4,4)
  top.put(tint,0,deck+4.2,-3.2,5.2,4.2,9)
  top.put(0xa9aca8,0,deck+3.2,-8.2,4.8,2.6,2.4)
  top.put(white,2.2,deck+5,2.4,2,2.4,2.2)
  top.put(glass,2.2,deck+5.2,2.8,2.04,1.2,1.6)
  const foot:Point=[0,deck+4,2.4],head:Point=[0,deck+16,-1.6],tip:Point=[0,deck+4+rise,2.4+jib]
  for(const s of [-1,1]){
    top.beam(tint,[s*2,deck+6,-4.5],[s*.5,head[1],head[2]],.5)
    top.beam(tint,[s*2,deck+6,1.6],[s*.5,head[1],head[2]],.5)
  }
  // Lattice jib: four chords that taper to the tip, and their zigzag.
  const on=(t:number,u:number,v:number):Point=>{
    const fat=1.5*Math.min(1,t*6+.2)*(1-.72*t)
    return [u*fat,foot[1]+(tip[1]-foot[1])*t+v*fat,foot[2]+(tip[2]-foot[2])*t]
  }
  const bays=12
  for(let i=0;i<bays;i++)for(const u of [-1,1])for(const v of [-1,1]){
    top.beam(tint,on(i/bays,u,v),on((i+1)/bays,u,v),.26)
    if(v>0)top.beam(tint,on(i/bays,u,i%2?-1:1),on((i+1)/bays,u,i%2?1:-1),.15)
    else top.beam(tint,on(i/bays,i%2?-1:1,u),on((i+1)/bays,i%2?1:-1,u),.15)
  }
  for(const s of [-.4,.4])top.beam(0x3c4345,[s,head[1],head[2]],[s,tip[1],tip[2]],.1)
  top.beam(0x3c4345,tip,[0,y+9,tip[2]],.08)
  top.put(0xc79a32,0,y+8.4,tip[2],1,1.6,1)
}

function ferrazo(area:Area,height:Ground){
  for(const t of tanks)tank(area,height,t)
  for(const [n,[x,z,long,across,tiers]] of yards.entries()){
    const site=area(x,z,slant),y=height(x,z)
    for(let i=0;i<long;i++)for(let j=0;j<across;j++){
      const r=noise(n*13+i*3.1,j*2.7+n),stack=Math.round(r*(tiers+.9))
      for(let k=0;k<stack;k++)site.put(freight[Math.floor(97*noise(i+k*5.3,j*1.7+n))%10],
        (i-(long-1)/2)*12.7,y+1.35+2.6*k,(j-(across-1)/2)*2.75,12.15,2.59,2.44,'cargo')
    }
  }
  const north=area(-4410,-39594,-.024)
  for(let i=0;i<10;i++)north.put(freight[(i*7)%10],(i-4.5)*13,4.9+(i%3?0:1.3),0,12.15,i%3?2.59:5.18,2.44,'cargo')
  // Scrap and minerals in the open, behind the north berth and on the pier.
  const heap=(x:number,z:number,a:number,w:number,d:number,h:number,tint:number)=>{
    // Slices across the ridge, lower towards the ends as loose grain falls.
    const n=Math.round(w/1.5),y=height(x,z)-.4
    for(let i=0;i<n;i++){
      const u=(i+.5)*w/n,t=Math.min(1,Math.min(u,w-u)/(d*.5)),k=t*(.96+.05*Math.sin(u*.13+w)),half=d*.5*k
      if(k<.12)continue
      for(const s of [0,Math.PI]){
        const side=area(x+(u-w/2)*Math.cos(a),z-(u-w/2)*Math.sin(a),a+s)
        side.slope(tint,0,-half/2,w/n+.5,1.1,half,y-.3,y+h*k-.4)
      }
    }
  }
  heap(-4642,-39574,-.02,95,30,9,0x62666a)
  heap(-4510,-39574,-.02,62,30,9,0x62666a)
  heap(-3886,-39258,-.2,62,18,6,0xd3cfc4)
  crane(area,-4441,-39386,3.5,slant-.05,50,14,0x6f93a8)
  crane(area,-4233,-39431,3.5,slant+2.6,40,26,0xc24a36)
  crane(area,-4311,-39076,3.5,-.28+2.9,38,28,0x8d9797,-.28)
  crane(area,-3938,-39276,3.5,1.37+3,38,28,0xb7bcb8,1.37)
  crane(area,-3834,-39155,3.5,1.37-.2,36,30,0xc9ccc6,1.37)
  crane(area,-3864,-39026,3.5,1.37-2.9,36,30,0xc9ccc6,1.37)
  // Lorries parked on the pier and by the long sheds.
  const park=area(-3945,-39060,1.37)
  for(let i=0;i<15;i++){
    if(noise(i,8.8)<.2)continue
    park.put([0xd9d7cc,0x8f9a9d,0xb4b0a3][i%3],(i-7)*8.5,height(-3945,-39060)+2.2,0,2.5,2.7,13.4,'cargo')
  }
}

function harbour(area:Area,height:Ground){
  tug(area,-3800,-39253,1.37+Math.PI/2+.05,20)
  tug(area,-3808,-39214,1.37-Math.PI/2+.05,20)
  tug(area,-3815,-39182,1.37+Math.PI/2+.05,26)
  tug(area,-3446,-39736,-.45+Math.PI/2,24)
  tug(area,-3371,-39698.5,-.45-Math.PI/2,16)
  // Work barge at the passenger pier.
  const barge=area(-3490,-39752,-.47,true)
  barge.solid(0,0,28,15)
  barge.put(0xb9573f,0,.5,0,28,2.2,15)
  barge.put(0x8d8272,0,1.66,0,26.6,.14,13.6)
  barge.put(0x4f8a72,7,3,1,5,2.6,4)
  barge.beam(0xc79a32,[-3,1.8,0],[-12,13,-2],.5)
  // Club house over the water, with its green hipped roof.
  const club=area(-3379,-39409,.43)
  club.quay(0,0,32,23,3.4)
  club.put(0xe9e5d9,0,5.2,0,24,3.5,15)
  club.put(glass,0,5.3,0,24.2,1.9,15.2,'pane')
  for(let i=0;i<7;i++)for(const s of [-1,1])club.put(white,(i-3)*4,5.2,s*7.7,.3,3.5,.3)
  club.put(0x9db5a4,0,6.9,0,28,3,19,'hip')
  // Two small buildings on the outer arm.
  for(const [x,z,a,w,d] of [[-3567,-39402,.43,11,11],[-3552,-39431,1.13,11,7],[-3520,-39496,1.1,24,9]]){
    const it=area(x,z,a),y=3.7
    it.put(white,0,y+1.6,0,w,3.3,d)
    for(const s of [-1,1])it.put(glass,0,y+1.8,s*(d/2+.02),w*.7,1.1,.08,'pane')
    it.put(0xb26a4d,0,y+3.2,0,w+1,1.7,d+1,'hip')
  }
  // Customs launch in Vilaxoán and boats against the net quay.
  area(-5071,-38342,-.27+Math.PI/2,true).solid(0,0,6,18)
  boat(area,-5071,-38342,-.27+Math.PI/2,18,'launches',3,35)
  const inner=frame([-5118,-38256],[-5095,-38330])
  for(let i=0;i<4;i++){
    const p=area(inner.x,inner.z,inner.angle).at(-26+17*i,4)
    area(p.x,p.z,inner.angle,true).solid(0,0,12,3.6)
    boat(area,p.x,p.z,inner.angle+Math.PI/2,10+i%2*2,'trawlers',i,i*5+1)
  }
  // Nets, boxes and vans on the working quays of Vilaxoán.
  for(let i=0;i<26;i++){
    const r=noise(i*3.3,6.6),t=i/26,x=-5240+44*t,z=-38310-140*t
    const it=area(x+8*r,z,1.31)
    if(i%4===0)it.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba][i/4%4|0],0,3.7,0,1,1,1,'car')
    else it.put([0x2f7a5a,0xc9a23a,0x3b6f9a,0x8a3b32][i%4],0,4,-2,2.2+r,.8,1.8,'balcony')
  }
  for(let i=0;i<12;i++)area(-4098+5.6*i,-41117+2.5*i,-.4+Math.PI/2).put([0xd9dbda,0x8e9497,0x25292d,0x2f4d6b,0x7a2a26][i%5],0,height(-4098+5.6*i,-41117+2.5*i)+.1,0,1,1,1,'car')
  // Boats at their moorings off Carril.
  for(const [i,[x,z]] of ([[-4096,-41267],[-4076,-41255],[-4070,-41243],[-4047,-41241],[-4040,-41246],[-4220,-41300],[-4260,-41270],[-4010,-41270],[-4004,-41271],[-3999,-41272],[-3996,-41247],[-3985,-41250],[-3976,-41252],[-5000,-38596],[-5016,-38540],[-5022,-38525],[-5016,-38518]] as Spot[]).entries())
    if(height(x,z)===0){
      const turn=.3+.8*noise(i,1.3),size=5.2+1.4*noise(i,4)
      area(x,z,turn,true).solid(0,0,size*.37,size)
      boat(area,x,z,turn,size,'dories',i,i*3+2)
    }
}

/** Posts of the harbour lights, on the heads of the moles. */
function lights(area:Area){
  for(const [x,z,tint,y,h] of [[-5178,-38584,0x2f8a55,4,4.2],[-5193,-38496,0xc23a2e,4,3.4],[-4165,-41221,0x2f8a55,3.5,3]]){
    drum(area,x,z,.95,y,.9,concrete,10)
    drum(area,x,z,.5,y+.9,h,tint,10)
    drum(area,x,z,.8,y+.9+h,.14,white,10)
  }
}

// Foot of the houses behind the beach of A Concha and Compostela.
const walk:readonly Spot[]=[[-3600,-40812],[-3535,-40758],[-3470,-40680],[-3400,-40590],[-3352,-40500],[-3314,-40400],[-3280,-40300],[-3252,-40200],[-3236,-40100]]
function seafront(area:Area,height:Ground){
  for(const [a,b] of pairs(walk)){
    const f=frame(a,b),site=area(f.x,f.z,f.angle),n=Math.ceil(f.length/11)
    for(let i=0;i<n;i++){
      const u=(i+.5)/n*f.length-f.length/2,p=site.at(u,0),y=height(p.x,p.z)
      if(!(y>1))continue
      site.put(0xd8d3c6,u,y+.25,0,f.length/n+.1,1.1,.45,'wall')
      if(i%3===0)lamp(site,u,y,-1.4)
    }
  }
}

// Edge of the wood of Cortegada on the photograph.
const canopy:readonly Spot[]=([[205,450],[250,440],[330,420],[380,465],[450,465],[520,440],[560,390],[640,320],[700,280],[755,258],[770,310],[820,370],[880,420],[870,500],[890,560],[820,630],[790,650],[760,705],[620,705],[600,790],[560,860],[520,880],[410,890],[400,950],[330,980],[270,960],[200,940],[130,880],[90,765],[180,690],[200,600]] as Spot[])
  .map(([u,v])=>[-5250+u*1.25,-42400+v*1.25])
/** Metres inside the outline, negative outside. */
export function shelter(x:number,z:number){
  let inside=false,near=1e9
  for(let i=0,j=canopy.length-1;i<canopy.length;j=i++){
    const [ax,az]=canopy[i],[bx,bz]=canopy[j]
    const t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/((bx-ax)**2+(bz-az)**2)))
    near=Math.min(near,Math.hypot(ax+t*(bx-ax)-x,az+t*(bz-az)-z))
    if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside
  }
  return inside?near:-near
}
/** Laurels, oaks and pines: the 2009 heights leave half of the wood bare.
 *  Close together at the rim, which is what one sees from the water. */
function laurels(area:Area,height:Ground){
  const plant=(x:number,z:number,w:number,h:number,r:number)=>{
    const y=height(x,z)
    if(y>1)area(x,z,0).put([0x93a596,0xa3b299,0x8ca08c,0xb0b996][Math.floor(4*r)%4],0,y+.43*h,0,w,h,w,'tree')
  }
  for(let z=-42080;z<-41170;z+=11)for(let x=-5140;x<-4130;x+=11){
    const r=noise(x*.37,z*.61),s=noise(z*.29,x*.53),px=x+9*(r-.5),pz=z+9*(s-.5),deep=shelter(px,pz)
    if(deep<2||deep>45&&(Math.round((x+5140)/11)+Math.round((z+42080)/11))%2)continue
    const tall=deep<14?8:11.5
    plant(px,pz,(deep>45?17:12.5)+4*s,tall+5*r,s)
  }
  // Plane trees of the garden by the harbour of Carril.
  for(const [x,z] of [[-4064,-41210],[-4054,-41214],[-4045,-41209],[-4068,-41196],[-4058,-41199],[-4046,-41197],[-4071,-41184],[-4049,-41186],[-4073,-41172],[-4055,-41172],[-4047,-41166],[-4056,-41158]])
    plant(x,z,11,8+2*noise(x,z),noise(z,x))
}

/** Stakes that mark the strips of the clam beds, half under the water. */
function stakes(area:Area,height:Ground,{corners:[a,b,c,d],strips}:typeof beds[number]){
  const mix=(p:Spot,q:Spot,t:number):Spot=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  const across=Math.hypot(d[0]-a[0],d[1]-a[1]),m=Math.round(across/11)
  for(let i=0;i<=strips;i++)for(let j=0;j<=m;j++){
    const r=noise(i*7.1+a[0],j*3.3),[x,z]=mix(mix(a,b,i/strips),mix(d,c,i/strips),j/m)
    if(r<.14||height(x,z)!==0)continue
    area(x+1.6*(r-.5),z+1.6*noise(j,i)-.8,6*r).put(r<.5?0x5b4c3b:0x6f604c,0,-.1,0,.12,2.9+.9*r,.12,'balcony')
  }
}

export const vilagarcia:Zone={
  name:'Vilagarcía, Carril e Cortegada',...at(42.602,-8.782),reach:6000,
  starts:[
    {name:'Vilagarcía',note:'El puerto grande de la ría',...at(42.601,-8.79),look:95},
    {name:'Illa de Cortegada',note:'El bosque de laureles, frente a Carril',...at(42.614,-8.8),look:60}
  ],
  beacons:[
    // The list says 19 m of focal height. On the photograph it is a post of
    // some five metres on the head of the mole, and there it burns.
    {name:'Vilagarcía',...at(42.59099,-8.7909),y:9.6,colour:'green',rhythm:flashes(2,7),focal:19,range:'5'},
    {name:'Vilaxoán',...at(42.5902,-8.79109),y:8.8,colour:'red',rhythm:flashes(2,7),focal:6,range:'3'},
    {name:'Carril',...at(42.61471,-8.7786),y:8,colour:'green',rhythm:flashes(3,9),focal:7,range:'1'}
  ],
  landmarks:[
    {name:'Vilagarcía',...at(42.596,-8.765),y:15},
    {name:'Illa de Cortegada',...at(42.619,-8.784),y:18},
    {name:'Carril',...at(42.6132,-8.774),y:8}
  ],
  patches:['vilagarcia-puerto.bin','vilagarcia-marina.bin','vilaxoan.bin','carril.bin'],
  pads:[...wood.map(([x,z])=>({x,z,r:6})),{x:-4364,z:-39512,r:20},{x:-4522,z:-39438,r:16},{x:-4519,z:-39414,r:10},...tanks.map(([x,z,r])=>({x,z,r}))],
  works
}
