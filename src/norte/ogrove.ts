import type {Area,Site,Zone} from './zone.ts'
import {at,flashes,quick} from './at.ts'
import {noise} from '../noise.ts'

// O Grove, A Toxa and San Vicente do Mar. Outlines and positions are measured
// on the 2023 orthophoto of the Xunta (© Instituto de Estudos do Territorio.
// Xunta de Galicia); the bridge, the Gran Hotel and the shell chapel were
// compared with photographs. Heights, colours, doors and boats are scenery.
type Ground=(x:number,z:number)=>number
type Point=readonly [x:number,z:number]

const white=0xf3f2ec,concrete=0xb9b6ab,steel=0x7d8686,dark=0x30363a,glass=0x2b454f,wood=0xa8916f,clay=0x9c5f48,granite=0xa49a88
const paints=[0x2d5a7c,0xb5463a,0x3f7f6a,white,0x2f6f9c,0xd9d6c9,0x8a3b32,white]

/** A frame on `a`, with +v running towards `b` and +u to the left of it. */
const from=([ax,az]:Point,[bx,bz]:Point)=>({x:ax,z:az,angle:Math.atan2(bx-ax,bz-az),length:Math.hypot(bx-ax,bz-az)})
const along=(area:Area,a:Point,b:Point,floating=false)=>{const f=from(a,b);return {site:area(f.x,f.z,f.angle,floating),...f}}

/** Solid quay between two points of its centre line. */
function mole(area:Area,a:Point,b:Point,width:number,top:number,bollards=0){
  const {site,length}=along(area,a,b)
  site.quay(0,length/2,width,length,top)
  if(bollards)for(let v=7;v<length-3;v+=14)site.put(dark,bollards*(width/2-.7),top+.4,v,.4,.5,.4,'balcony')
  return {site,length}
}

/** Armour stone against one side of a mole. */
function armour(area:Area,site:Site,side:number,edge:number,from:number,to:number,top:number,rows=5){
  const reach=1.15*rows+1.5,step=1.9
  site.solid(side*(edge+reach/2),(from+to)/2,reach,to-from)
  for(let j=0;j<rows;j++)for(let v=from;v<to;v+=step){
    const r=noise(v*2.7+3,j*7.9+edge),s=noise(v*1.9+edge,j*4.3+2),t=noise(v*4.1+6,j*1.7+from)
    const p=site.at(side*(edge+.5+1.15*j+.6*r),v+s)
    area(p.x,p.z,6.28*t).put(r<.4?0x9a9285:s<.5?0xa89f8f:0x857e72,0,top-.6-.78*j+.35*t,0,1.7+.9*r,1.1+.5*s,1.6+.8*t,'rubble')
  }
}
/** The stones that close the round head of a mole. */
function head(area:Area,x:number,z:number,radius:number,top:number,rows=4){
  const foot=2*(radius+1.2*rows+.8)
  area(x,z,0).solid(0,0,foot,foot)
  for(let j=0;j<rows;j++){
    const n=Math.round((radius+j)*3.2)
    for(let i=0;i<n;i++){
      const r=noise(i*5.3+x,j*7.9),t=noise(i*8.1+6,j*1.7+z),a=(i+r)/n*2*Math.PI,d=radius+.3+1.15*j
      area(x+d*Math.cos(a),z+d*Math.sin(a),6.28*t).put(r<.5?0x9a9285:0x857e72,0,top-.6-.8*j+.35*t,0,1.7+.9*r,1.2+.5*t,1.6+.8*t,'rubble')
    }
  }
}
function light(site:Site,u:number,v:number,top:number,colour:number){
  site.put(concrete,u,top+.5,v,1.8,1,1.8)
  site.put(colour,u,top+3.2,v,.9,4.4,.9,'balcony')
  site.put(white,u,top+5.7,v,1.3,.25,1.3,'balcony')
  site.put(colour,u,top+6.1,v,.5,.7,.5,'balcony')
}

/** Shed with the ridge from `a` to `b`. */
function shed(area:Area,height:Ground,a:Point,b:Point,span:number,eaves:number,wall:number,roof:number,pitch=.16){
  const {x,z,angle,length}=from(a,b),p=area(x,z,angle).at(0,length/2)
  const y=Math.max(2.9,height(p.x,p.z)),site=area(p.x,p.z,angle),across=area(p.x,p.z,angle+Math.PI/2),rise=span*pitch
  site.put(wall,0,y+eaves/2-.5,0,span,eaves+1,length)
  for(const side of [-1,1]){
    across.slope(roof,0,side*span/4,length+.8,.2,span/2+.3,y+eaves+(side<0?.1:rise),y+eaves+(side<0?rise:.1))
    for(let j=0;j<4;j++)site.put(wall,0,y+eaves+rise*(j+.5)/4,side*(length/2-.1),span*(1-(j+.5)/4),rise/4+.05,.2)
    site.put(dark,0,y+2,side*(length/2+.04),Math.min(5,span*.4),4,.12,'balcony')
    for(let v=-length/2+4;v<length/2-2;v+=6)site.put(glass,side*(span/2+.03),y+eaves-1.3,v,.08,1,2.6,'pane')
  }
}

/** Working boat: bow to -v, wheelhouse aft of midships. */
function trawler(area:Area,x:number,z:number,angle:number,size:number,i:number,solid=true){
  const boat=area(x,z,angle,true),w=size*.3
  if(solid)boat.solid(0,0,w,size)
  boat.put(paints[i%8],0,.55,0,w,1.8,size,'hull')
  boat.put(white,0,1.5,0,w*.86,.14,size*.7)
  boat.put(i%3?white:0xe0ddd0,0,2.35,-.1*size,w*.62,1.8,.24*size)
  boat.put(glass,0,2.75,-.1*size,w*.64,.55,.245*size,'pane')
  boat.put(steel,0,4.6,-.02*size,.14,3.2,.14,'balcony')
  boat.put(i%2?0xd98b2b:0x2f7a5a,0,1.75,.22*size,w*.5,.5,.16*size,'balcony')
  // Derrick of the mussel boats.
  if(i%2)boat.slope(0xd9a441,0,.2*size,.18,.18,.3*size,4.6,2.6)
}
/** Shellfish skiff or launch. */
function skiff(area:Area,x:number,z:number,angle:number,size:number,i:number,solid=false){
  const boat=area(x,z,angle,true)
  if(solid)boat.solid(0,0,size*.36,size)
  boat.put(paints[(i*5+3)%8],0,.3,0,size*.36,1,size,'hull')
  if(i%3===0){
    boat.put(white,0,1.05,-.06*size,size*.24,.9,.28*size)
    boat.put(glass,0,1.18,-.06*size,size*.245,.36,.24*size,'pane')
  }else boat.put(0x8a6a4a,0,.76,0,size*.27,.07,.5*size)
  boat.put(dark,0,.9,size*.5,.4,.8,.4,'balcony')
}
function yacht(area:Area,x:number,z:number,angle:number,size:number,i:number){
  const boat=area(x,z,angle,true),sail=noise(i*2.3,4.1)>.35
  boat.put(i%9===4?0x1f3f5c:white,0,.45,0,size*.33,1.35,size,'hull')
  boat.put(white,0,1.3,-.06*size,size*.2,.5,.42*size)
  boat.put(glass,0,1.38,-.06*size,size*.205,.24,.36*size,'pane')
  if(!sail){boat.put(white,0,1.9,-.03*size,size*.21,.7,.2*size);return}
  boat.put(0xc9cfd0,0,1.2+.62*size,-.1*size,.13,1.24*size,.13,'balcony')
  boat.put([0x22506a,0x2e4552,0xa89580][i%3],0,2.1,.12*size,.3,.32,.4*size,'balcony')
}
/** Glass-bottomed boat of the trips to the mussel rafts. */
function ferry(area:Area,x:number,z:number,angle:number,size:number,i:number){
  const boat=area(x,z,angle,true),w=size*.34,trim=[0x1f5fa0,0x2a8a8a,0x1f5fa0,0xc8452f][i%4]
  boat.solid(0,0,w,size)
  for(const side of [-1,1])boat.put(white,side*w*.33,.5,0,w*.34,1.9,size,'hull')
  boat.put(white,0,1.5,.02*size,w,.5,size*.84)
  boat.put(trim,0,1.45,.02*size,w+.06,.2,size*.845)
  boat.put(white,0,2.8,.05*size,w*.9,2.1,size*.62)
  boat.put(glass,0,2.95,.05*size,w*.91,.95,size*.6,'pane')
  // Open upper deck with its rail, awning and wheelhouse.
  boat.put(0xd8dcda,0,3.92,.05*size,w*.94,.14,size*.66)
  for(const side of [-1,1])for(const y of [4.45,4.95])boat.put(white,side*w*.45,y,.05*size,.06,.06,size*.64,'balcony')
  boat.put(white,0,4.85,-.18*size,w*.6,1.8,size*.13)
  boat.put(glass,0,5.15,-.18*size,w*.61,.7,size*.135,'pane')
  boat.put(trim,0,6.1,.13*size,w*.86,.12,size*.4)
  for(const u of [-.4,.4])for(const v of [-.05,.13,.31])boat.put(steel,u*w,5,v*size,.07,2.2,.07,'balcony')
}
function cars(site:Site,u:number,top:number,v0:number,v1:number,seed:number){
  for(let v=v0;v<v1;v+=3)if(noise(v*3.1+seed,seed)>.3)
    site.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0xe8e8e4,0x2f4d6b][Math.floor(7*noise(v*1.7,seed*2.3))%7],u,top+.06,v,1,1,1,'car')
}

type Craft=typeof skiff|typeof yacht|typeof trawler
/** Floating pontoon from its root, with boats bow to it on the given sides. */
function pontoon(area:Area,a:Point,b:Point,width:number,craft:Craft|undefined,sizes:readonly [min:number,max:number],gap:number,skip=.15,start=6,sides=[-1,1]){
  const {site,length,angle}=along(area,a,b,true),widest=craft?sizes[1]+1:0
  site.solid(0,start/2,width,start)
  // One contour for the walkway and the boats made fast to it.
  site.solid(sides.length>1?0:sides[0]*widest/2,(length+start)/2,width+widest*sides.length,length-start)
  site.put(0x8f9692,0,.25,length/2,width,.6,length)
  site.put(wood,0,.58,length/2,width-.4,.07,length-.3)
  for(let v=10;v<length+1;v+=18)site.put(0xdfe3e0,width/2+.2,1.5,Math.min(v,length-.5),.32,3.6,.32,'balcony')
  if(craft)for(let v=start+gap/2,i=0;v<length-gap/4;v+=gap,i++)for(const side of sides){
    const k=2*i+(side>0?1:0),r=noise(k*3.3+a[0],7.7)
    if(noise(k*1.7+a[1],3.1)<skip)continue
    const size=sizes[0]+(sizes[1]-sizes[0])*r,p=site.at(side*(width/2+.5+size/2),v)
    craft(area,p.x,p.z,angle-side*Math.PI/2,size,k+Math.round(-a[0]),false)
    if(i%2)site.put(0x9aa09c,side*(width/2+2.4),.42,v+gap/2,4.8,.2,.5)
  }
}
/** Breakwater of floating concrete boxes. */
function floats(area:Area,a:Point,b:Point,width:number){
  const {site,length}=along(area,a,b,true)
  site.solid(0,length/2,width,length)
  const n=Math.round(length/13)
  for(let i=0;i<n;i++)site.put(i%2?0xc4c5bf:0xb7b8b1,0,.35,length*(i+.5)/n,width,1,length/n-.35)
}
/** Narrow walkway on piles. */
function jetty(area:Area,a:Point,b:Point,width:number,top:number,colour:number,lamps=false){
  const {site,length}=along(area,a,b)
  site.solid(0,length/2,width,length)
  site.put(colour,0,top-.2,length/2,width,.4,length)
  for(let v=3;v<length;v+=6.5){
    for(const side of [-1,1])site.put(0x8c877a,side*(width/2-.35),top/2-1.6,v,.5,top+3,.5)
    if(lamps)for(const side of [-1,1]){
      site.put(white,side*(width/2-.1),top+1.3,v,.12,2.6,.12,'balcony')
      site.put(0xfffbe8,side*(width/2-.1),top+2.75,v,.4,.4,.4,'balcony')
    }
  }
  for(const side of [-1,1])for(const y of [.55,1.05])site.put(white,side*(width/2-.1),top+y,length/2,.07,.07,length,'balcony')
}

export const ogroveMoles={
  north:[[-11090,-28211],[-10743,-28242]],south:[[-10915,-27971],[-10672,-27988]],tours:[[-10954,-28012],[-10954,-28101]],
  meloxo:[[-13421,-27362],[-13456,-27238]],negras:[[-15790,-23662],[-15650,-23733]]
} as const satisfies Record<string,readonly [Point,Point]>

function grove(area:Area,height:Ground){
  const top=3.3
  // North mole: armour and wave wall outside, the fishing fleet inside.
  const north=mole(area,...ogroveMoles.north,17,top,-1)
  north.site.put(concrete,8,top+.9,north.length/2,1,1.8,north.length,'wall')
  armour(area,north.site,1,8.5,12,north.length+2,top)
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    const r=noise(i*5.1,j*3.7),t=noise(i*2.9,j*6.1),p=north.site.at(-7+1.9*i,north.length+.8+1.1*j)
    area(p.x,p.z,6*t).put(r<.5?0x9a9285:0x857e72,0,top-.6-.8*j+.3*t,0,1.8+.8*r,1.3,1.8+.6*t,'rubble')
  }
  north.site.solid(0,north.length+3,18,6)
  light(north.site,2,north.length-3,top,0x2f8a55)
  ;([[-10981,-28200],[-10952,-28201],[-10927,-28205],[-10902,-28206],[-10875,-28209],[-10843,-28212],[-10765,-28219]] as Point[])
    .forEach(([x,z],i)=>trawler(area,x,z,1.66+(i%3===1?Math.PI:0),14+3*noise(i,2.2),i))
  ;([[-10872,-28203],[-10953,-28195.5]] as Point[]).forEach(([x,z],i)=>trawler(area,x,z,1.66,13,i+3))
  for(let i=0;i<26;i++)north.site.put([0x2f6f9c,0xd98b2b,0x2f7a5a,0x8a3b32][i%4],4.2+1.3*(i%2),top+.55+.5*(i%3===0?1:0),40+4.4*i+8*noise(i,3),1.2,.8+.5*noise(i,9),1.2+1.6*noise(i,5),'balcony')
  pontoon(area,[-10819,-28226],[-10816,-28184],3,trawler,[10,11],14,0,10)

  // Quays around the basin. The water is on the left, except in the south.
  mole(area,[-11095,-28214],[-11117,-28170],15,top,1)
  const west=mole(area,[-11118,-28176],[-11072,-27998],15,top,1)
  const south=mole(area,[-11078,-27996],[-10908,-28012],15,top,1)
  mole(area,[-11100,-28122],[-11062,-28133],10,2.1)
  cars(west.site,-5,top,12,west.length-8,3)
  cars(south.site,-5,top,10,south.length-50,5)
  ;([[-11078,-28184,1.25],[-11094,-28158,1.3],[-11091,-28148,1.3],[-11081,-28107,-1.8],[-11076,-28088,1.3],[-11072,-28074,-1.8],[-11068,-28060,1.3],[-11064,-28045,1.3],[-11059,-28026,-1.8],
    [-11055,-28011.5,1.66],[-11035,-28013,1.66],[-11015,-28015,-1.48],[-10993,-28017,1.66]] as const).forEach(([x,z,a],i)=>trawler(area,x,z,a,i>8?12:13,i+1))
  const ramp=area(-10912,-27998,Math.PI/2)
  ramp.slope(0xa7a294,0,22,42,.6,46,3.1,-1.2)
  ramp.solid(0,20,42,40)

  // Jetty of the boats that show the mussel rafts.
  const tours=mole(area,...ogroveMoles.tours,13,top)
  for(const side of [-1,1]){
    const walk=along(area,[-10954+side*9.5,-28020],[-10954+side*9.5,-28101],true).site
    walk.put(0xdfe3e0,0,.45,40,2.4,.7,80)
    walk.solid(0,40,2.6,80)
  }
  tours.site.put(0x3b6f86,0,top+2.7,44,5,.18,64)
  for(let v=14;v<76;v+=10)for(const u of [-2.2,2.2])tours.site.put(white,u,top+1.35,v,.14,2.7,.14,'balcony')
  for(const [x,z] of [[-10962,-28029],[-10946,-28029]] as Point[])area(x,z,0).put([0x1f5fa0,0xc8452f][x<-10954?0:1],0,top+1.3,0,2.4,2.6,3)
  ;([[-10976,-28070,24],[-10976,-28046,22],[-10975.5,-28024,21],[-10931.5,-28043,23],[-10931.5,-28026,23],[-10932,-28098,22],[-10976,-28105,23]] as const)
    .forEach(([x,z,size],i)=>ferry(area,x,z,x<-10954?Math.PI/2:-Math.PI/2,size*.95,i))
  ferry(area,-10938,-28110,-Math.PI/2,25,7)

  // South arm with the platform of the club.
  const arm=mole(area,...ogroveMoles.south,8,top)
  armour(area,arm.site,-1,4,145,arm.length+2,top,3)
  head(area,-10670,-27988,3.6,top,3)
  light(arm.site,0,arm.length-2,top,0xb5342c)
  arm.site.put(concrete,-3.6,top+.5,arm.length/2+20,.5,1,arm.length-44,'wall')
  mole(area,[-10797,-27982],[-10797,-27936],52,top)
  armour(area,area(-10797,-27934,Math.PI/2),-1,0,-27,27,top,3)
  shed(area,height,[-10812,-27957],[-10783,-27957],22,6,0xe9e5d8,0xcfd2cc,.06)

  pontoon(area,[-10840,-27981],[-10846,-28081],2.4,skiff,[5.5,7.5],2.9,.05)
  pontoon(area,[-10779,-27985],[-10792,-28097],3,trawler,[10,12],5,.08,10)
  pontoon(area,[-10714,-27990],[-10718,-28060],2,skiff,[4.5,6],2.8,.15)
  floats(area,[-10732,-28163],[-10655,-28030],4)

  // Fish market, its white halls, the net stores and the tent of the festival.
  shed(area,height,[-11242,-28213],[-11199,-28151],24,7,white,clay)
  shed(area,height,[-11197,-28152],[-11157,-28186],22,7,white,clay)
  shed(area,height,[-11192,-28127],[-11144,-28166],18,6,0xe8e9e6,white)
  for(let i=0;i<4;i++)shed(area,height,[-11271+14.5*i,-28190+16*i],[-11252+14.5*i,-28206+16*i],15,5,0xe8e9e6,white,.25)
  shed(area,height,[-11163,-28222],[-11128,-28246],11,5,0xcfcac0,0x9aa2a8)
  shed(area,height,[-11148,-28202],[-11113,-28226],11,5,0xcfcac0,0x9aa2a8)
  shed(area,height,[-11144,-28064],[-11119,-28028],14,4.5,white,white,.25)
  shed(area,height,[-10960,-27979],[-10943,-27977],23,6,0xe6e1d4,0xd5d5cf,.08)
  for(let k=0;k<4;k++)cars(area(-11148+8*k,-28138+2*k,.27),0,3.02,0,118,k+11)
}

/** The bridge of 1911: masonry piers, raking piles between them, white
 *  parapets with lamps on the piers, and a long abutment on the island. */
export const toxaBridge={from:[-10664,-27094.6] as Point,to:[-10286,-27082] as Point,deck:5.6,width:11,piers:[81,123,164,206,247,288]}
function bridge(area:Area,height:Ground){
  const {deck,width,piers}=toxaBridge,{site,length}=along(area,toxaBridge.from,toxaBridge.to)
  const masonry=0x9c8f7c,pile=0x6d6557,half=width/2
  site.solid(0,length/2,width,length)
  site.put(0xa39a8a,0,deck-.55,length/2,width,1,length)
  site.put(0x6f7070,0,deck,length/2,width-3.4,.12,length)
  for(const side of [-1,1]){
    site.put(0xc9c4b8,side*(half-.95),deck+.07,length/2,1.5,.26,length)
    // Pierced white parapet: base, rail and the panels between posts.
    site.put(white,side*(half-.15),deck+.2,length/2,.3,.24,length)
    site.put(white,side*(half-.15),deck+1.14,length/2,.32,.16,length)
    for(let v=.6;v<length;v+=2.1){
      site.put(white,side*(half-.15),deck+.68,v,.26,.9,.4,'wall')
      for(const s of [-1,1])site.slope(white,side*(half-.15),v+1.05,.12,.12,1.5,deck+.68-s*.38,deck+.68+s*.38)
    }
  }
  // Abutments. The one on A Toxa is a wall of eighty metres.
  for(const [a,b] of [[0,42],[piers[5]+2,length]] as const){
    site.put(masonry,0,(deck-4)/2,(a+b)/2,width-.3,deck+2,b-a,'wall')
    site.put(0x857a69,0,deck-1.12,(a+b)/2,width+.1,.22,b-a)
  }
  for(const v of piers){
    site.put(masonry,0,deck/2-1.8,v,width-.2,deck+2.4,3.4,'wall')
    site.put(0x857a69,0,-.2,v,width+1,2,4.4,'wall')
  }
  const ends=[42,...piers]
  for(let k=0;k<piers.length;k++){
    const a=ends[k],b=ends[k+1],n=Math.max(2,Math.round((b-a)/8.3))
    for(let i=1;i<n;i++){
      const v=a+(b-a)*i/n,bent=site.at(0,v)
      // Transverse frame: +v of this site looks to the left of the bridge.
      const frame=area(bent.x,bent.z,along(area,toxaBridge.from,toxaBridge.to).angle+Math.PI/2)
      frame.put(pile,0,deck-1.3,0,.7,.6,width-.4)
      frame.put(pile,0,1.5,0,.4,.4,width-1.6)
      for(const w of [-3.6,-1.2,1.2,3.6])frame.put(pile,0,deck/2-2,w,.5,deck+1.6,.5)
      // Raking piles lean out on both faces.
      for(const s of [-1,1])frame.slope(0xa79d8a,0,s*(half+.35),.55,.55,2.3,s<0?-1.5:deck-1.2,s<0?deck-1.2:-1.5)
    }
    for(const u of [-3.6,3.6]){
      site.put(pile,u,1.5,(a+b)/2,.36,.36,b-a)
      for(let i=0;i<n;i++)site.slope(pile,u,a+(b-a)*(i+.5)/n,.26,.26,(b-a)/n,i%2?1.5:deck-1.4,i%2?deck-1.4:1.5)
    }
  }
  // Pairs of lamps with two globes over each pier.
  for(const v of [42,...piers])for(const side of [-1,1]){
    const u=side*(half-.15)
    site.put(white,u,deck+1,v,.8,1.9,.8)
    site.put(white,u,deck+3.1,v,.2,2.6,.2)
    site.put(white,u,deck+4.1,v,.14,.14,1.5,'balcony')
    for(const s of [-.75,0,.75])site.put(0xfffbe8,u,deck+(s?4.4:4.75),v+s,.46,.46,.46)
  }
  for(let i=0;i<4;i++)site.put([0xd9dbda,0x7a2a26,0x25292d,0xe8e8e4][i],i%2?-1.9:1.9,deck+.06,70+68*i,1,1,1,'car')
  // Sea wall and masts with flags on the island.
  const land=area(-10283,-27082,0),y=Math.max(height(-10283,-27082),deck-.6)
  for(let i=0;i<5;i++){
    land.put(white,2,y+4,-9+4*i,.12,8,.12)
    land.put([0x2f7fc4,0xc8302b,0x2f4fa0,0xf1c531,0x2f7fc4][i],2.9,y+7.3,-9+4*i,1.7,1.1,.05)
  }
}

/** Gran Hotel da Toxa, in metres along and across its own axes. */
export const granHotel={x:-9640,z:-26825,angle:-.575}
function hotel(area:Area,height:Ground){
  const site=area(granHotel.x,granHotel.z,granHotel.angle),y=3.3,storey=3.5
  /** A wing with its windows or galleries, floor by floor. */
  const wing=(u:number,v:number,w:number,d:number,floors:number,galleries=false)=>{
    const h=floors*storey+1
    site.put(white,u,y+h/2-1,v,w,h+2,d)
    site.put(0xa89a82,u,y+.2,v,w+.3,1.4,d+.3)
    for(const [n,f] of [[floors-1,.5],[floors,.9]] as const)site.put(0xfbfaf5,u,y+n*storey+1,v,w+f,.35,d+f)
    site.put(0x96634f,u,y+h+.08,v,w-1,.12,d-1)
    for(let k=0;k<floors;k++){
      const b=y+1+k*storey+1.75
      for(const s of [-1,1]){
        const nu=Math.max(1,Math.round(w/(galleries?6:3.6))),nv=Math.max(1,Math.round(d/(galleries?6:3.6)))
        const wide=galleries&&k>0
        for(let i=0;i<nu;i++)site.put(wide?0x6f7f86:glass,u+w*((i+.5)/nu-.5),b,v+s*(d/2+.02),wide?4:1.3,wide?2:1.9,.12,'pane')
        for(let i=0;i<nv;i++)site.put(wide?0x6f7f86:glass,u+s*(w/2+.02),b,v+d*((i+.5)/nv-.5),.12,wide?2:1.9,wide?4:1.3,'pane')
        if(k&&galleries){
          for(let i=0;i<nu;i++)site.put(0xe4e6e2,u+w*((i+.5)/nu-.5),b-.75,v+s*(d/2+.14),4.1,.6,.1,'balcony')
          for(let i=0;i<nv;i++)site.put(0xe4e6e2,u+s*(w/2+.14),b-.75,v+d*((i+.5)/nv-.5),.1,.6,4.1,'balcony')
        }
      }
      if(k)site.put(0xe3e2da,u,y+1+k*storey,v,w+.24,.16,d+.24)
    }
    return y+h
  }
  // Attic set back behind a terrace with its rail.
  const attic=(u:number,v:number,w:number,d:number,base:number)=>{
    site.put(white,u,base+1.5,v,w,3,d)
    site.put(0x96634f,u,base+3.1,v,w+.8,.25,d+.8)
    for(const s of [-1,1]){
      for(let i=0;i<w/4-1;i++)site.put(glass,u-w/2+3+4*i,base+1.5,v+s*(d/2+.03),1.7,2,.1,'pane')
      for(let i=0;i<d/4-1;i++)site.put(glass,u+s*(w/2+.03),base+1.5,v-d/2+3+4*i,.1,2,1.7,'pane')
    }
  }
  const main=wing(10,-18,30,32,5)
  attic(10,-18,22,23,main)
  site.put(0x7fa0ab,10,main+3.4,-18,6,.5,6,'pane')
  for(const s of [-1,1]){
    site.put(white,10+s*14.8,main+.9,-18,.1,.1,31,'balcony')
    site.put(white,10,main+.9,-18+s*15.8,29,.1,.1,'balcony')
  }
  wing(-10,-8,11,51,4)
  const west=wing(-12,31,48,23,4,true)
  attic(-12,31,38,15,west)
  // Restaurant and glazed gallery facing the water.
  site.put(white,31,y+2,-14,12,5,33)
  site.put(glass,37.05,y+2.3,-14,.1,2.7,31,'pane')
  for(let i=0;i<9;i++)site.put(white,37.1,y+2.3,-29+3.75*i,.25,3,.3)
  site.put(0x96634f,31,y+4.56,-14,12.4,.2,33.4)
  site.put(0xe8b53a,16,y+3,8,9,.15,8)
  // Pool and spa.
  site.put(0xd7d2c4,22,y+.1,29,17,.3,28)
  site.put(0x43b4d6,22,y+.2,29,12,.2,23,'pane')
  site.put(0xdadfdd,-4,y+1.6,57,26,3.4,13)
  site.put(0x7fb0ba,-4,y+3.4,57,24,.25,11,'pane')

  // Granite sea wall with white balustrade, landing steps and two jetties.
  const wall:Point[]=[[-9567,-26851],[-9597,-26800],[-9650,-26745],[-9700,-26690]]
  for(let i=0;i<3;i++){
    const {site:edge,length}=along(area,wall[i],wall[i+1])
    edge.put(0xa08c6c,0,y/2-1,length/2,1.3,y+2.2,length,'wall')
    edge.solid(0,length/2,1.6,length)
    edge.put(white,0,y+.5,length/2,.35,.8,length,'wall')
    for(let v=0;v<length;v+=9){
      edge.put(white,0,y+1,v,.7,2,.7)
      edge.put(0xfffbe8,0,y+2.3,v,.5,.5,.5,'balcony')
    }
  }
  for(let i=0;i<7;i++){
    const steps=along(area,[-9578,-26832],[-9594,-26805]).site
    steps.put(0xb3a68c,2+.5*i,y-.35-.45*i,15.7,1+i,.5,29)
  }
  jetty(area,[-9582,-26816],[-9559,-26801],2.4,2.6,white,true)
  jetty(area,[-9600,-26794],[-9577,-26778],2.4,2.6,white,true)
  for(let i=0;i<22;i++){
    const u=-50+74*noise(i*3.1,1.7),v=50+62*noise(i*2.3,8.4),p=site.at(u,v)
    if(height(p.x,p.z)>2&&!(u>-19&&u<11&&v<66))palm(area,p.x,p.z,height(p.x,p.z),8+5*noise(i,6),i)
  }
}
function palm(area:Area,x:number,z:number,y:number,tall:number,i:number){
  area(x,z,i).put(0x6b5a45,0,y+tall/2-.3,0,.55,tall+.6,.55)
  for(let k=0;k<9;k++){
    const leaf=area(x,z,i+k*.698)
    leaf.slope(k%2?0x4f6b35:0x5f7a3c,0,1.1,.75,.12,2.2,y+tall,y+tall+.9)
    leaf.slope(k%2?0x46602f:0x557038,0,3.1,.6,.1,2.2,y+tall+.9,y+tall-.6)
  }
}

/** San Caralampio, the chapel clad in scallop shells. */
export const shellChapel={x:-9756,z:-26686,angle:.22}
function chapel(area:Area,height:Ground){
  const site=area(shellChapel.x,shellChapel.z,shellChapel.angle),y=height(shellChapel.x,shellChapel.z),shell=0xe9e5dc
  const body=(u:number,v:number,w:number,h:number,d:number)=>{
    site.put(shell,u,y+h/2-.5,v,w,h+1,d)
    site.put(0xf3f0e9,u,y+h+.1,v,w+.3,.3,d+.3)
  }
  body(0,0,8.4,5.6,19);body(0,-1,18,5.6,8)
  for(const [v,d] of [[6.9,4.8],[-7.1,4.4]])site.put(0x93503f,0,y+6,v,6.6,.5,d)
  // Curved gables in steps, a low dome on its drum and the belfry.
  for(const s of [-1,1])for(let j=0;j<4;j++){
    site.put(shell,s*8.8,y+6+.5*j,-1,.6,.55,7.4-1.7*j)
    site.put(shell,0,y+6+.6*j,s*9.2,8-1.8*j,.65,.6)
  }
  for(let j=0;j<5;j++)for(const t of [0,Math.PI/4])area(site.at(0,-1).x,site.at(0,-1).z,shellChapel.angle+t)
    .put(0xbfb9ac,0,y+6.1+.55*j,0,6.8*Math.sqrt(1-j*j/27),.6,6.8*Math.sqrt(1-j*j/27))
  site.put(shell,0,y+9.3,-1,1,1.5,1)
  site.put(shell,0,y+8.6,8.6,2.8,5.6,1.8);site.put(dark,0,y+9.4,8.6,1,2.2,1.9)
  for(let j=0;j<4;j++)site.put(shell,0,y+11.8+.9*j,8.6,2-.45*j,1,1.5-.33*j)
  site.put(dark,0,y+15.8,8.6,.1,1.2,.1);site.put(dark,0,y+15.9,8.6,.7,.1,.1)
  for(const s of [-1,1]){
    for(const v of [-5,4,7])site.put(0x3b4547,s*4.25,y+2.9,v,.1,2.2,.6,'pane')
    for(const v of [-3,1])site.put(0x3b4547,s*9.05,y+2.9,v,.1,2.4,.7,'pane')
  }
  site.put(0x5a4632,0,y+1.4,9.55,1.8,2.9,.12)
}

function toxaMarina(area:Area){
  jetty(area,[-9430,-27306],[-9430,-27251],2.6,3,0xc9c4b8)
  pontoon(area,[-9430,-27250],[-9468,-27126],3,yacht,[6.5,8.5],4.4,.12,12,[-1])
  pontoon(area,[-9441,-27205],[-9394,-27190],2.4,yacht,[9,11],6.2,.25,3)
  pontoon(area,[-9457,-27157],[-9412,-27143],2.4,yacht,[7.5,9.5],5.4,.35,3)
  floats(area,[-9471,-27122],[-9403,-27102],4)
  floats(area,[-9402,-27101],[-9377,-27184],3.6)
}

function meloxo(area:Area,height:Ground){
  const top=3.3
  const west=mole(area,...ogroveMoles.meloxo,27,top)
  west.site.put(concrete,-13,top+1.1,west.length/2,1,2.2,west.length+4,'wall')
  armour(area,west.site,-1,13.5,-12,west.length+4,top)
  const tip=mole(area,[-13460,-27240],[-13470,-27208],13,top)
  armour(area,tip.site,-1,6.5,0,tip.length,top,4);armour(area,tip.site,1,6.5,6,tip.length,top,3)
  head(area,-13470,-27208,6.2,top)
  light(tip.site,0,tip.length-2,top,0x2f8a55)
  const quays=[mole(area,[-13424,-27358],[-13250,-27356],14,top,-1),mole(area,[-13252,-27356],[-13178,-27368],14,top,-1),
    mole(area,[-13185,-27362],[-13194,-27422],14,top)]
  cars(quays[0].site,4,top,20,160,7)
  mole(area,[-13329,-27352],[-13331,-27286],12,2.5);mole(area,[-13267,-27350],[-13256.5,-27295],9,2.5);mole(area,[-13224,-27360],[-13217,-27305],9,2.5)
  jetty(area,[-13179,-27362],[-13097,-27376],3.6,3,concrete)
  pontoon(area,[-13148,-27365],[-13135,-27273],2.4,skiff,[5.5,7.5],3,.1)
  pontoon(area,[-13105,-27373],[-13088,-27281],2.4,skiff,[5,7],3,.12)
  // Mussel boats rafted four deep against the mole.
  for(const [x,z] of [[-13405,-27336],[-13412,-27310],[-13419,-27282],[-13432,-27249]] as Point[])for(let i=0;i<4;i++)
    trawler(area,x+5*i,z+1.5*i,.12+(i%2?.06:0),12+1.5*noise(x+i,z),i+Math.round(-x))
  ;([[-13380,-27341],[-13350,-27341],[-13305,-27340],[-13282,-27340],[-13243,-27340],[-13203,-27347]] as Point[])
    .forEach(([x,z],i)=>trawler(area,x,z,Math.PI/2+(i%2?Math.PI:0),14,i))
  ;([[-13172,-27270],[-13148,-27252],[-13175,-27224],[-13106,-27237],[-13095,-27215],[-13269,-27235],[-13315,-27222],[-13360,-27211],[-13289,-27209],[-13262,-27196],
    [-13398,-27170],[-13358,-27177],[-13356,-27150],[-13448,-27078],[-13395,-27079],[-13296,-27088],[-13333,-27062],[-13315,-27035],[-13188,-27187],[-13117,-27164],
    [-13050,-27197],[-13057,-27235],[-13017,-27290]] as Point[]).forEach(([x,z],i)=>{
    if(height(x,z)!==0)return
    const size=i<18?9+5*noise(i,1.3):6.5,turn=-1.15+.4*noise(i*2.1,5)
    if(i%5===4||size<7)skiff(area,x,z,turn,Math.min(size,8),i,true);else trawler(area,x,z,turn,size,i)
    area(x,z,turn,true).put(0xe8662d,0,.22,-size/2-2,.55,.55,.55,'balcony')
  })
  shed(area,height,[-13392,-27417],[-13392,-27376],12,5,white,white,.1)
  shed(area,height,[-13242,-27394],[-13223,-27430],25,7,0xcfd3d2,0x8f979b)
  shed(area,height,[-13357,-27461],[-13351,-27430],26,6,0xdfe3e2,0x5d7488,.1)
}

function negras(area:Area,height:Ground){
  const top=3.3
  const mole1=mole(area,...ogroveMoles.negras,16,top,1),mole2=mole(area,[-15650,-23729],[-15641,-23780],15,top,1)
  for(const [site,length,start] of [[mole1.site,mole1.length,6],[mole2.site,mole2.length,-6]] as const){
    site.put(0xcfc8b8,-7.4,top+1.2,(length+start)/2,1.2,2.4,length-start,'wall')
    armour(area,site,-1,8,start,length+4,top+.8,7)
  }
  head(area,-15642,-23783,9,top,5)
  area(-15642,-23783,0).put(concrete,0,top/2-1,0,13,top+2.2,13)
  light(mole2.site,0,mole2.length+3,top,0x2f8a55)
  cars(mole1.site,-5.2,top,18,120,9)
  const quay=mole(area,[-15794,-23774],[-15761,-23680],15,top,1)
  cars(quay.site,-4,top,8,70,2)
  // Yachts ashore on the hard standing.
  for(let i=0;i<3;i++){const p=quay.site.at(-1,24+15*i),b=area(p.x,p.z,.35);b.put([white,0x1f3f5c,white][i],0,top+1.5,0,3,2,9,'hull');b.put(steel,0,top+.5,0,1.6,.9,5)}
  mole(area,[-15798,-23846],[-15737,-23873],7,2.6)
  mole(area,[-15800,-23838],[-15776,-23848],9,top)
  // Two pavilions of the club on the quay, with tiled roofs.
  mole(area,[-15811,-23797],[-15784,-23783],19,top)
  shed(area,height,[-15810,-23796],[-15790,-23786],15,4.2,0xe9dfcb,clay,.22)
  shed(area,height,[-15816,-23820],[-15797,-23810],14,5,white,white,.08)
  shed(area,height,[-15828,-23672],[-15802,-23668],20,4,0xefe6d4,clay,.24)
  pontoon(area,[-15738,-23690],[-15769,-23757],2.2,yacht,[7,8.5],3.6,.12)
  pontoon(area,[-15711,-23704],[-15755,-23795],2.4,yacht,[8,10],3.9,.06,8)
  pontoon(area,[-15678,-23720],[-15720,-23812],2.4,yacht,[10,12.5],4.8,.15,8)
  ;([[-15763,-23832],[-15758,-23834],[-15742,-23838],[-15722,-23853],[-15707,-23857],[-15788,-23826]] as Point[]).forEach(([x,z],i)=>{
    if(height(x,z)===0)skiff(area,x,z,.5,5.5,i,true)
  })
}

// Pines that the flight of 2009 reads as slender towers: x, z and radius. Each
// stands inside a wood of the photo (scripts/costa/relieve/pinar.py).
const crowns:[x:number,z:number,r:number][]=[
  [-11968,-28324,6],[-12408,-28076,6],[-11319,-28006,6],[-11280,-27989,5],[-11279,-27854,5],[-11296,-27817,6],[-11146,-27990,6],[-10934,-27946,6],
  [-10997,-27935,6],[-10983,-27933,6],[-11072,-27878,6],[-10867,-27794,4],[-10962,-27760,6],[-11247,-27744,6],[-10895,-27742,6],[-11220,-27734,6],
  [-11027,-27719,5],[-11172,-27716,6],[-10779,-27664,4],[-11820,-27188,8],[-11390,-27462,4],[-11404,-27344,6],[-11559,-27202,6],[-11464,-27182,5],
  [-11538,-27140,6],[-11062,-27628,6],[-10988,-27628,6],[-11014,-27606,5],[-11048,-27603,5],[-10896,-27584,6],[-10873,-27550,5],[-10728,-27488,6],
  [-9801,-27188,5],[-9854,-27183,4],[-9792,-27150,6],[-9859,-27146,10],[-9782,-27150,6],[-9386,-27822,6],[-9371,-27819,6],[-9446,-27637,10],
  [-9658,-27592,6],[-9502,-27562,5],[-12474,-27010,6],[-12448,-26966,10],[-12372,-26944,4],[-12450,-26936,4],[-12524,-26748,6],[-11954,-26665,6],
  [-11405,-27128,5],[-11538,-26924,5],[-11564,-26860,6],[-11761,-26872,11],[-10880,-26766,7],[-11071,-27021,5],[-10684,-27124,6],[-9918,-27120,13],
  [-9872,-27124,5],[-9948,-27101,10],[-9804,-27071,6],[-9818,-27051,6],[-9892,-27014,4],[-9906,-26840,4],[-9874,-26656,6],[-9756,-26856,5],
  [-9848,-26841,6],[-9838,-26795,6],[-13390,-26392,4],[-13491,-26468,6],[-13722,-26274,5],[-13731,-26266,6],[-11160,-26578,5],[-11052,-26180,4],
  [-9837,-26572,6],[-13800,-25802,5],[-13464,-26014,4],[-12414,-25867,6],[-12370,-25962,5],[-12383,-25946,6],[-12396,-25909,8],[-12514,-25966,4],
  [-11066,-25688,8],[-13534,-24114,4],[-13796,-24512,6],[-13783,-24236,6],[-13506,-24114,4],[-12898,-24471,12],[-13134,-24362,6],[-13123,-24347,8],
  [-13141,-24324,9],[-13107,-24341,6],[-13154,-24142,5],[-13218,-24123,6],[-13232,-24086,6],[-13448,-24062,5],[-12868,-23936,4],[-12861,-23924,6],
  [-13102,-24040,8],[-12722,-24007,4],[-16906,-25918,4],[-17000,-25783,6],[-16782,-25898,8],[-16648,-25822,8],[-16634,-25817,8],[-16867,-25879,6],
  [-16732,-25847,4],[-16231,-25912,6],[-16092,-25772,6],[-16188,-25966,6],[-16075,-25918,6],[-16054,-25860,6],[-16103,-25982,5],[-16096,-25856,4],
  [-13904,-26096,5],[-16554,-25169,4],[-16700,-25416,5],[-16163,-25174,5],[-15114,-25268,5],[-15060,-25528,4],[-15185,-25190,6],[-14036,-25556,6],
  [-13964,-25148,6],[-14067,-25426,4],[-13920,-25324,4],[-13946,-25148,5],[-16667,-25051,7],[-16859,-24620,8],[-16442,-24881,4],[-15862,-24639,4],
  [-15610,-24768,6],[-15598,-24624,6],[-14906,-24642,6],[-14906,-24612,4],[-15177,-24948,6],[-15336,-24702,5],[-14352,-24750,8],[-14403,-24702,6],
  [-14423,-24660,4],[-16816,-24202,5],[-16818,-24170,4],[-15440,-24337,5],[-15598,-24362,4],[-15314,-24446,5],[-14898,-24447,5],[-14460,-24446,10],
  [-14444,-24442,7],[-14463,-24406,6],[-14470,-24312,8],[-14534,-24220,8],[-14420,-24433,4],[-16614,-23919,10],[-15963,-24036,5],[-16072,-23533,6],
  [-16128,-23531,5],[-16245,-23506,6],[-16177,-23495,7],[-16150,-23430,6],[-16180,-23400,6]
]

export const ogrove:Zone={
  // Between the town and San Vicente, so that both harbours are within reach.
  name:'O Grove e A Toxa',...at(42.475,-8.8837),reach:7600,
  starts:[
    {name:'O Grove',note:'El puerto, con A Toxa detrás',...at(42.505,-8.856),look:200},
    {name:'San Vicente do Mar',note:'Calas de granito en la punta de la península',...at(42.4500,-8.9345),look:350}
  ],
  beacons:[
    {name:'O Grove',...at(42.49793,-8.85859),y:11,colour:'green',rhythm:flashes(2,7),focal:11,range:'3'},
    {name:'Bajo Golfeira',...at(42.505,-8.86637),y:10,colour:'green',rhythm:quick,focal:10,range:'3'},
    {name:'Pombeiriño',...at(42.48188,-8.94699),y:15,colour:'green',rhythm:flashes(2,12),focal:15,range:'7'},
    {name:'Bajo Praguero',...at(42.51593,-8.87962),y:10,colour:'green',rhythm:flashes(4,11),focal:10,range:'5'},
    {name:'Lobeira de Cambados',...at(42.51171,-8.86504),y:11,colour:'red',rhythm:flashes(3,9),focal:11,range:'5'}
  ],
  landmarks:[
    {name:'O Grove',...at(42.4955,-8.864),y:12},
    {name:'A Toxa',...at(42.488,-8.848),y:12},
    {name:'Monte Siradella',...at(42.476,-8.895),y:160}
  ],
  patches:['puerto','meloxo','toxa','hotel','sanvicente','norte','balea'].map(n=>'ogrove-'+n+'.bin'),
  // No house of the 2009 flight stands on the quays, the bridge or the hotel.
  pads:[
    {x:-11220,z:-28170,r:62},{x:-11145,z:-28222,r:42},{x:-11100,z:-28100,r:34},{x:-11090,z:-28040,r:34},{x:-10955,z:-27990,r:32},{x:-10900,z:-27990,r:26},
    {x:-10797,z:-27957,r:36},{x:-10750,z:-27985,r:30},{x:-10700,z:-27988,r:30},
    {x:-10310,z:-27085,r:34},{x:-10650,z:-27095,r:16},
    {x:-9630,z:-26838,r:34},{x:-9665,z:-26808,r:34},{x:-9595,z:-26830,r:24},{x:-9690,z:-26770,r:24},{x:-9756,z:-26686,r:14},
    {x:-13440,z:-27300,r:40},{x:-13460,z:-27225,r:30},{x:-13392,z:-27396,r:28},{x:-13232,z:-27412,r:30},{x:-13357,z:-27445,r:26},{x:-13205,z:-27390,r:26},
    // Rocks and a pine read as houses.
    {x:-9722,z:-27065,r:14},{x:-10782,z:-27802,r:26},{x:-10780,z:-27768,r:30},{x:-9979,z:-27910,r:32},{x:-16084,z:-23138,r:14},...crowns.map(([x,z,r])=>({x,z,r})),
    {x:-15800,z:-23790,r:20},{x:-15806,z:-23815,r:14},{x:-15815,z:-23670,r:18},{x:-15775,z:-23720,r:26}
  ],
  works(area,height){
    grove(area,height)
    bridge(area,height)
    hotel(area,height)
    chapel(area,height)
    toxaMarina(area)
    meloxo(area,height)
    negras(area,height)
  }
}
