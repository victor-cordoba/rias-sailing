import type {Area,Zone} from './zone.ts'
import type {Plan} from './barbanza.ts'
import {drum,harbours} from './barbanza.ts'
import {house,tower} from './ribeira.ts'
import {flashes,groups} from './at.ts'
import {noise} from '../noise.ts'
import {plan} from './muros-site.ts'

// The ría of Muros and Noia, from Porto do Son round to Noia and out again past
// Muros to Monte Louro and the beaches of Lariño. Plans in muros-site.ts;
// quays, boats and sheds come from the brushes of barbanza.ts and the lighthouses
// from those of ribeira.ts. Lights: position and character from OpenStreetMap
// (ODbL); shape of the towers, from The Lighthouse Directory and photographs.
type Ground=(x:number,z:number)=>number
type P=readonly [x:number,z:number]
const white=0xf1efe6,concrete=0xb9b6ab,granite=0x9d9483,clay=0xa9694e,steel=0x7d8686,red=0xb4342a,green=0x2f7d54

const post=(area:Area,x:number,z:number,top:number,light:number,colour:number)=>{
  drum(area,x,z,concrete,top-.6,top+.6,1.2)
  drum(area,x,z,colour,top+.6,light-.5,.55)
  drum(area,x,z,0xe3e5e0,light-.5,light-.36,.85)
  drum(area,x,z,colour,light-.36,light+.25,.22)
}
/** Lit buoy or spar: a float, a lattice taken as a cone and the lantern. */
const buoy=(area:Area,x:number,z:number,light:number,colour:number)=>{
  area(x,z,0,true).solid(0,0,2.4,2.4)
  const part=(y0:number,y1:number,r:number)=>{for(let i=0;i<4;i++)area(x,z,i*Math.PI/4,true).put(colour,0,(y0+y1)/2,0,r*.83,y1-y0,2*r)}
  part(-.5,.7,1.2);part(.7,1.8,.62);part(1.8,light-.3,.4);part(light-.3,light+.1,.16)
}
/** Hipped roof in four courses, as on the houses of the keepers. */
function hip(area:Area,x:number,z:number,angle:number,w:number,d:number,y:number,rise:number){
  const site=area(x,z,angle)
  for(let i=0;i<6;i++){
    const k=(i+.5)/6*Math.min(w,d)/2
    site.put(i%2?clay:0xb0735a,0,y+rise*(i+.5)/6,0,w+.6-2*k,rise/6+.03,d+.6-2*k)
  }
}

/** Monte Louro: a hexagonal granite shaft at the corner of its white house. */
function louro(area:Area,height:Ground){
  const x=-28870.5,z=-55074,angle=.5,y=Math.max(14,height(x,z)),site=area(x,z,angle)
  site.put(0xa9a294,0,y-.6,0,19,2,15)
  house(site,0,0,11,10.2,y+.3,4.4,0xf3f1ea,granite)
  hip(area,x,z,angle,11,10.2,y+4.8,2.2)
  const t={x:-28866,z:-55069.6}
  area(t.x,t.z,0).solid(0,0,4,4)
  tower(area,t.x,t.z,.5,{base:y-.4,light:y+7.2,r:1.95,sides:6,colour:granite,trim:0x8b8070,dome:0xf2f2ee})
}
/** Lariño: the long white house on Punta Ínsua and its octagonal tower. */
function insua(area:Area,height:Ground){
  const x=-32670.5,z=-58767,y=Math.max(8,height(x,z)),site=area(x,z,.04)
  house(site,0,0,11,34,y,4.8,0xf3f1ea,granite)
  hip(area,x,z,.04,11,34,y+4.9,2.6)
  const t={x:-32677,z:-58764}
  area(t.x,t.z,0).solid(0,0,5,5)
  tower(area,t.x,t.z,0,{base:y-.5,light:y+12.3,r:2.3,sides:8,colour:0xa59c8b,trim:0x8f8675,dome:0xb9c2c6})
}
/** Cabo Rebordiño: a white iron turret before the keepers' house. */
function rebordino(area:Area,height:Ground){
  const x=-26361.5,z=-58494,y=Math.max(8,height(x,z))
  const home=area(-26363.5,-58505,.06)
  house(home,0,0,9,16,y,6.2,0xf3f1ea,granite)
  hip(area,-26363.5,-58505,.06,9,16,y+6.3,2)
  area(x,z,0).solid(0,0,3,3)
  drum(area,x,z,granite,y-2,y+.4,1.9)
  tower(area,x,z,0,{base:y+.4,light:y+7,r:1.35,sides:16,colour:0xf0f0ea,trim:0xe3e5e0,dome:0xb9c2c6})
}
/** Punta Cabeiro: a low square tower of stone at the viewpoint. */
function cabeiro(area:Area,height:Ground){
  const x=-21613,z=-55074,y=height(x,z),site=area(x,z,.3)
  site.solid(0,0,3,3)
  site.put(granite,0,y+1.6,0,2.8,4.6,2.8)
  site.put(0x8b8070,0,y+4,0,3.2,.3,3.2)
  drum(area,x,z,0xe3e5e0,y+4.1,y+5,.4)
}

// Ponte da Ría de Noia: a concrete girder on pairs of round columns, with two
// taller piers at the sides of the channel. Its line is that of the orthophoto;
// the height of the deck is judged by its shadow.
const line:readonly P[]=[[-15149,-60566],[-14700,-60817],[-14291,-61046],[-13641,-61411]]
const marks=line.reduce<number[]>((s,b,i)=>[...s,i?s[i-1]+Math.hypot(b[0]-line[i-1][0],b[1]-line[i-1][1]):0],[])
const span=marks[marks.length-1],deck=11
function onRoad(s:number){
  let i=1
  while(i<line.length-1&&s>marks[i])i++
  const a=line[i-1],b=line[i],t=(s-marks[i-1])/(marks[i]-marks[i-1])
  return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t}
}
const level=(s:number)=>{
  const t=Math.min(1,Math.min(s,span-s)/330)
  return 5.5+(deck-5.5)*t*t*(3-2*t)
}
function viaduct(area:Area,height:Ground){
  const count=Math.round(span/16)
  for(let i=0;i<count;i++){
    const s0=i*span/count,s1=(i+1)*span/count,a=onRoad(s0),b=onRoad(s1),y0=level(s0),y1=level(s1)
    const angle=Math.atan2(b.x-a.x,b.z-a.z),site=area((a.x+b.x)/2,(a.z+b.z)/2,angle),run=Math.hypot(b.x-a.x,b.z-a.z)+.15
    const bar=(c:number,u:number,y:number,w:number,h:number)=>site.slope(c,u,0,w,h,run,y0+y,y1+y)
    bar(0xcfcbbf,0,-.15,13.4,.3)
    bar(0x55585a,0,.03,9,.06)
    bar(0xb3aea1,0,-1.15,7.4,1.7)
    for(const side of [-1,1]){
      bar(0xdedacd,side*6.5,.2,.35,.8)
      bar(steel,side*6.5,.95,.07,.07)
      bar(0xeeece2,side*4.2,.045,.12,.065)
    }
  }
  const pier=(s:number,tall:boolean)=>{
    const p=onRoad(s),q=onRoad(s+1),angle=Math.atan2(q.x-p.x,q.z-p.z),site=area(p.x,p.z,angle),top=level(s)-2,low=Math.min(-3,height(p.x,p.z)-1)
    site.put(0xbfbaad,0,top-.5,0,8.4,1,2)
    for(const side of [-1,1]){
      const e=site.at(side*2.9,0)
      drum(area,e.x,e.z,0xc4bfb1,low,top-.9,tall?1.35:.85)
    }
    if(tall)site.put(0x9f998b,0,-.6,0,11,3.4,5)
  }
  // The two of the channel stand where the training walls pass under the road.
  const wide=[marks[1]+195,marks[1]+278]
  for(const s of wide)pier(s,true)
  for(let s=34;s<span-20;s+=34)if(wide.every(w=>Math.abs(s-w)>20)&&!(s>wide[0]&&s<wide[1]))pier(s,false)
}

/** Training walls of the channel to the old quay: rubble, awash at high water. */
const walls:readonly (readonly P[])[]=[
  [[-14798,-61226],[-14163,-60758],[-13528,-60291]],[[-14819,-61111],[-14716,-61055],[-14157,-60643],[-13598,-60231]]
]
function training(area:Area){
  for(const w of walls)w.slice(1).forEach((b,i)=>{
    const a=w[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]),site=area(a[0],a[1],Math.atan2(a[1]-b[1],b[0]-a[0]))
    site.solid(length/2,0,length,5)
    for(let u=3;u<length;u+=5.2){
      const r=noise(u*.37+i,a[0]*.01),s=noise(u*.9,i+4.2)
      site.put(r<.5?0x5a564c:0x6b6557,u,.35+.3*r,1.1*(s-.5),6.4,1.7,3.6+1.4*s,'rubble')
    }
  })
  // Round heads, with a light on each.
  for(const [x,z,colour] of [[-14831,-61111,green],[-14806,-61230,red]] as const){
    drum(area,x,z,0x6b6557,-3,1.6,4.6)
    drum(area,x,z,concrete,1.6,2.2,1.6)
    area(x,z,0).solid(0,0,9,9)
    post(area,x,z,2.4,5.4,colour)
  }
}

const extras:Record<string,(area:Area,height:Ground)=>void>={
  son(area,height){
    cabeiro(area,height)
    post(area,-24745,-50711,(height(-24745,-50711)||24)+.3,29,0xf0efe8)
    post(area,-22477,-53933,4.5,8,green);post(area,-22456,-53791,3.9,6.6,red)
    buoy(area,-22430,-53862,3.2,red)
  },
  noia(area,height){
    viaduct(area,height);training(area)
    post(area,-19363,-58851,(height(-19363,-58851)||2)+.3,7,0xf0efe8)
    post(area,-17981,-57846,4,7.5,red);post(area,-18147,-58000,4.5,8.5,green)
    post(area,-14913,-60960,.7,3.2,red);post(area,-14953,-60983,3.1,9,green)
    post(area,-17761,-61134,3.6,9,red);post(area,-17713,-61191,.9,4.4,green)
    buoy(area,-18273,-59954,4,red);buoy(area,-18194,-60235,4,green)
  },
  muros(area,height){
    louro(area,height);rebordino(area,height)
    post(area,-26897,-59348,3.8,8,green);post(area,-27083,-59319,.9,4.5,red)
  },
  larino(area,height){
    insua(area,height)
    post(area,-33511,-62640,4.6,9.5,green)
  }
}

// Each piece of the plan goes to the nearest of these, so that no reach
// has to take in the whole ría.
const centres:Record<string,P>={son:[-22200,-54600],noia:[-17000,-59700],muros:[-27300,-57600],larino:[-33300,-61000]}
const nearest=(x:number,z:number)=>Object.keys(centres).reduce((a,b)=>Math.hypot(centres[b][0]-x,centres[b][1]-z)<Math.hypot(centres[a][0]-x,centres[a][1]-z)?b:a)
const mine=(id:string):Plan=>{
  const here=([x,z]:P)=>nearest(x,z)===id
  return {
    quays:plan.quays.filter(q=>here(q.line[0])),dikes:plan.dikes.filter(d=>here(d.line[0])),armour:plan.armour.filter(a=>here(a.line[0])),
    moles:plan.moles.filter(m=>here(m.from)),ramps:plan.ramps.filter(r=>here(r.from)),sheds:plan.sheds.filter(s=>here(s.a)),
    alongside:plan.alongside.filter(([x,z])=>here([x,z])),pontoons:plan.pontoons.filter(p=>here(p.from)),barriers:plan.barriers.filter(([a])=>here(a)),
    moored:plan.moored.filter(here),parking:plan.parking.filter(([a])=>here(a)),gear:plan.gear.filter(([a])=>here(a))
  }
}
const pads=(id:string)=>mine(id).sheds.flatMap(({a,b,span})=>{
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/span)
  return Array.from({length:n},(_,i)=>({x:a[0]+(b[0]-a[0])*(i+.5)/n,z:a[1]+(b[1]-a[1])*(i+.5)/n,r:Math.min(span*.75,30)}))
})
const zone=(id:string,name:string,reach:number,rest:Pick<Zone,'starts'|'beacons'|'landmarks'|'patches'>&Partial<Zone>):Zone=>{
  const own=mine(id)
  return {
    name,sheet:'muros',x:centres[id][0],z:centres[id][1],reach,...rest,pads:[...pads(id),...rest.pads??[]],
    works(area,height){harbours(area,height,own);extras[id](area,height)}
  }
}

export const muros:readonly Zone[]=[
  zone('son','Porto do Son',5500,{
    starts:[{name:'Porto do Son',note:'El puerto al abrigo de la ría, con el Barbanza detrás',x:-22390,z:-54170,look:204}],
    beacons:[
      {name:'Porto do Son',x:-22477,z:-53933,y:8,colour:'green',rhythm:flashes(1,5),focal:8,range:'3'},
      {name:'Porto do Son, contradique',x:-22456,z:-53791,y:6.6,colour:'red',rhythm:flashes(2,7),focal:6,range:'3'},
      {name:'Punta Cabeiro',x:-21613,z:-55074,y:37,colour:'white',rhythm:[[2.2,.8]],focal:37,range:'9',sectors:'WR'},
      {name:'Punta Focha',x:-24745,z:-50711,y:29,colour:'white',rhythm:flashes(1,5),focal:29,range:'4'}
    ],
    landmarks:[{name:'Porto do Son',x:-22720,z:-53640,y:12},{name:'Castro de Baroña',x:-25021,z:-50112,y:14}],
    patches:['son-puerto.bin']
  }),
  zone('noia','Portosín, Noia e O Freixo',5200,{
    starts:[
      {name:'Portosín',note:'El club náutico y la playa, en la orilla sur',x:-18140,z:-58170,look:153},
      {name:'Noia · Testal',note:'El puerto de Noia, junto al viaducto de la ría',x:-15040,z:-61230,look:150}
    ],
    beacons:[
      {name:'Portosín',x:-17981,z:-57846,y:7.5,colour:'red',rhythm:flashes(3,9),focal:7,range:'3'},
      {name:'Portosín, dique',x:-18147,z:-58000,y:8.5,colour:'green',rhythm:flashes(3,9),focal:8,range:'3'},
      {name:'Illa da Creba',x:-19363,z:-58851,y:7,colour:'white',rhythm:flashes(2,7),focal:7,range:'8'},
      {name:'Baixo Punta Pequeña',x:-18273,z:-59954,y:4,colour:'red',rhythm:flashes(1,5),focal:4,range:'3'},
      {name:'Banco da Misela',x:-18194,z:-60235,y:4,colour:'green',rhythm:flashes(1,5),focal:4,range:'3'},
      {name:'Canle de Noia, sur',x:-14831,z:-61111,y:5.4,colour:'green',rhythm:flashes(2,9),focal:5,range:'5'},
      {name:'Canle de Noia, norte',x:-14806,z:-61230,y:5.4,colour:'red',rhythm:flashes(1,5),focal:5,range:'5'},
      {name:'Testal',x:-14953,z:-60983,y:9,colour:'green',rhythm:flashes(4,11),focal:9,range:'3'},
      {name:'O Freixo',x:-17761,z:-61134,y:9,colour:'red',rhythm:flashes(2,7),focal:9,range:'5'}
    ],
    landmarks:[{name:'Portosín',x:-17960,z:-57330,y:12},{name:'Noia',x:-13149,z:-60165,y:16},{name:'O Freixo',x:-18000,z:-61250,y:12},{name:'Illa da Creba',x:-19400,z:-58900,y:18}],
    patches:['portosin-oeste.bin','portosin-este.bin','testal-puerto.bin','freixo-oeste.bin','freixo-este.bin'],
    // The deck stops a mast that does not fit. The hull passes between piers.
    rocks:Array.from({length:Math.floor(span/10)},(_,i)=>({...onRoad(i*10+5),radius:6.8,clear:level(i*10+5)-2}))
  }),
  zone('muros','Muros e Monte Louro',5600,{
    starts:[
      {name:'Muros',note:'La villa de los soportales, ante su puerto',x:-26700,z:-59490,look:225},
      {name:'Monte Louro',note:'El monte que cierra la ría, desde el mar',x:-28330,z:-54480,look:322}
    ],
    beacons:[
      {name:'Monte Louro',x:-28866,z:-55069.6,y:27,colour:'white',rhythm:groups([2,1],12,4.5,.5,1.5),focal:27,range:'9'},
      {name:'Cabo Rebordiño',x:-26361.5,z:-58494,y:18,colour:'red',rhythm:flashes(2,7),focal:18,range:'7'},
      {name:'Muros, peirao',x:-26897,z:-59348,y:8,colour:'green',rhythm:flashes(4,11),focal:8,range:'3'}
    ],
    landmarks:[{name:'Muros',x:-27126,z:-58979,y:14},{name:'Monte Louro',x:-29147,z:-55447,y:240},{name:'Faro de Monte Louro',x:-28866,z:-55069.6,y:28}],
    patches:['muros-puerto.bin']
  }),
  zone('larino','Lariño e Portocubelo',5000,{
    starts:[],
    beacons:[
      {name:'Punta Ínsua',x:-32677,z:-58764,y:26,colour:'white',rhythm:flashes(3,9),focal:26,range:'14',sectors:'WR'},
      {name:'Portocubelo',x:-33511,z:-62640,y:9.5,colour:'green',rhythm:flashes(1,2,.5,1.5),focal:10,range:'4'}
    ],
    landmarks:[{name:'Faro de Lariño',x:-32677,z:-58764,y:28},{name:'Portocubelo',x:-33690,z:-62400,y:12}],
    patches:['cubelo-puerto.bin']
  })
]
