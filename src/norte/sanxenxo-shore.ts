import {noise} from '../noise.ts'
import {along,clay,granite,house,legs,parapet,parasols,pick,span,steel,walk,white,type Area,type Ground,type Point} from './sanxenxo-kit.ts'

// The beaches of Silgar, Baltar and A Lanzada, the bronze of Silgar on its
// rock and the chapel of A Lanzada inside its wall. Plans are read on the
// 2023 orthophoto of the Xunta (© Instituto de Estudos do Territorio);
// heights and details come from public descriptions and are scenery.

/** Edge of the promenade over the sand of Silgar, from west to east. */
export const silgar:Point[]=[[-7280,-17390],[-7277,-17415],[-7265,-17445],[-7225,-17477],[-7170,-17497],[-7110,-17508],[-7040,-17512],[-6990,-17507],
  [-6920,-17492],[-6850,-17481],[-6785,-17467],[-6705,-17459],[-6675,-17437],[-6635,-17405],[-6580,-17385],[-6552,-17367],[-6542,-17340],[-6546,-17300]]
/** O Corbeiro, the rock of the Madama. */
export const corbeiro={x:-6631,z:-17256}
export const chapel={x:-12323.5,z:-20663}
/** Wall round the head of A Lanzada, from the gate and sunwise. */
export const precinct:Point[]=[[-12265,-20633],[-12281,-20625],[-12306,-20611],[-12318,-20611],[-12339,-20624],[-12349,-20663],[-12350,-20676],[-12335,-20672],
  [-12309,-20672],[-12307,-20667],[-12267,-20646]]

export const shorePads=[{x:chapel.x,z:chapel.z,r:16},{x:-12343,z:-20642,r:22},{x:-12352,z:-20612,r:24},{x:-12310,z:-20612,r:20},{x:-12300,z:-20650,r:18},{x:-12267,z:-20637,r:14},{x:corbeiro.x,z:corbeiro.z,r:12}]

function promenade(area:Area,height:Ground){
  // Retaining wall towards the sand, a pale balustrade, lamps and trees.
  for(const [a,b] of legs(silgar)){
    const site=along(area,a,b),long=span(a,b),parts=Math.max(1,Math.round(long/9))
    for(let i=0;i<parts;i++){
      const v=(i+.5)*long/parts,p=site.at(3,v),y=Math.max(3.4,height(p.x,p.z)),d=long/parts+.12
      site.put(0xfff4de,0,y-1.1,v,.7,3.2,d,'ashlar')
      site.put(0xd9cfb8,3,y+.06,v,6,.3,d)
      site.put(0xf0eee5,0,y+1.42,v,.34,.14,d)
      for(let k=0;k<4;k++)site.put(0xf0eee5,0,y+.9,v+(k-1.5)*d/4,.2,1,.24,'balcony')
    }
  }
  for(const [i,p] of walk(silgar.slice(1,13),9.5,5).entries()){
    const y=Math.max(3.4,height(p.x,p.z)),r=noise(i*2.2,3.1),tall=5+1.6*r,{put}=area(p.x,p.z,p.angle)
    put(0x6b5a45,0,y+1.1,0,.28,2.4,.28)
    put(pick([0xa9b894,0x9dae8a,0xb6bf98],r),0,y+1.7+tall*.36,0,tall*.8,tall*.82,tall*.8,'tree')
  }
  for(const p of walk(silgar,24,1.6)){
    const y=Math.max(3.4,height(p.x,p.z)),{put}=area(p.x,p.z,p.angle)
    put(0x39464a,0,y+2.7,0,.12,5.4,.12)
    put(0xe9ecea,.25,y+5.4,0,.9,.16,.36)
  }
  // Lifeguard post and the kiosk on the sand.
  for(const [x,z] of [[-7010,-17478],[-6760,-17436]]){
    const y=height(x,z),{put}=area(x,z,.1)
    for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])put(0xe9e7df,u,y+1,v,.14,2.2,.14,'balcony')
    put(0xd8452f,0,y+2.9,0,2.5,1.7,2.5)
    put(0xf4f2ea,0,y+3.9,0,3.2,.16,3.2)
    put(0x2f9a4a,1.6,y+5,0,.1,2.6,.1,'balcony')
    put(0x2f9a4a,2.2,y+6,0,1.2,.8,.05,'balcony')
  }
  parasols(area,height,silgar.slice(2,16),-14,-48,190,1)
  parasols(area,height,[[-7890,-16990],[-7872,-17060],[-7800,-17160],[-7700,-17215],[-7560,-17235]],-8,-26,60,2)
}

/** Bronze of Alfonso Vilar (1995): a leaning woman with raised arms. Built
 *  in short tapered lengths; the pose is read on photographs, its size is not
 *  published and has been taken as 5 m. */
function madama(area:Area){
  const rock=area(corbeiro.x,corbeiro.z,.5),bronze=0x80866e,worn=0x94a088
  rock.solid(0,0,13,10)
  for(let i=0;i<26;i++){
    const r=noise(i*3.3,1.7),s=noise(i*1.9,5.2),t=noise(i*6.1,2.4),far=5.4*Math.sqrt(r)
    const p=rock.at(far*Math.cos(i*2.4)*1.15,far*Math.sin(i*2.4)*.8)
    area(p.x,p.z,6.28*t).put(r>.7?0x6b6558:pick([0xa79a84,0x94897a,0xb5a88f],s),0,1.1-.24*far+.5*s,0,4.6+1.8*s,2.9+t,4.2+1.6*t,'rubble')
  }
  const foot=2.7
  // Each limb is a smooth curve through its joints, with a radius at each.
  const limb=(joints:[number,number,number,number][],tone=bronze,steps=5)=>{
    const at=(f:number)=>{
      const i=Math.min(joints.length-2,Math.floor(f)),t=f-i
      const [p,q,r,s]=[i-1,i,i+1,i+2].map(k=>joints[Math.max(0,Math.min(joints.length-1,k))])
      return q.map((v,k)=>.5*(2*v+(r[k]-p[k])*t+(2*p[k]-5*v+4*r[k]-s[k])*t*t+(3*v-p[k]-3*r[k]+s[k])*t*t*t))
    }
    const n=(joints.length-1)*steps
    for(let i=0;i<n;i++){
      const [x,y,z,w]=at(i/steps),[x1,y1,z1]=at((i+1.25)/steps>joints.length-1?joints.length-1:(i+1.25)/steps)
      rock.beam(tone,[x,foot+y,z],[x1,foot+y1,z1],w)
    }
  }
  limb([[-.3,0,.15,.2],[-.27,.45,.1,.27],[-.22,1,-.02,.25],[-.2,1.55,.05,.42],[-.17,2,.1,.46]])
  limb([[.42,0,-.5,.2],[.44,.45,-.5,.27],[.32,1,-.42,.25],[.2,1.5,-.2,.42],[.15,2,0,.46]])
  limb([[0,1.8,.02,.62],[.02,2.1,.04,.7],[.06,2.5,.1,.46],[.05,2.9,.24,.52],[.02,3.25,.38,.6],[0,3.5,.44,.3],[0,3.72,.48,.19]])
  limb([[0,3.72,.48,.22],[0,3.9,.54,.36],[.01,4.1,.56,.37],[.01,4.28,.54,.22]],worn)
  limb([[-.22,3.4,.4,.22],[-.62,3.5,.3,.2],[-.98,3.85,.12,.16],[-1.2,4.4,-.08,.12],[-1.24,4.75,-.14,.07]])
  limb([[.22,3.4,.4,.22],[.66,3.38,.24,.2],[1.05,3.62,0,.16],[1.35,4.05,-.24,.13]])
  limb([[1.3,3.95,-.2,.16],[1.4,4.15,-.28,.4],[1.58,4.35,-.36,.3],[1.8,4.5,-.42,.08]],worn)
  for(const k of [-1,1])limb([[k*.08,4.2,.55,.12],[k*.2,4.55,.58,.1],[k*.36,4.95,.62,.05]],worn,3)
}

/** Romanesque chapel: nave under tiles, lower apse of stone, small belfry. */
function ermida(area:Area,height:Ground){
  const y=height(chapel.x,chapel.z),site=area(chapel.x,chapel.z,.03),stone=0xb8aa8a,dark=0x3a362e
  const {put}=site
  put(stone,-3,y+2,0,9.4,6,7.6)
  // Roof slopes fall to north and south; u runs east along the ridge.
  for(const k of [-1,1])site.slope(0xa9583f,-3,k*2.05,9.9,.24,4.3,y+(k<0?5:7.1),y+(k<0?7.1:5))
  for(const u of [-7.5,1.5])for(let j=0;j<5;j++)put(stone,u,y+5.2+.4*j,0,.45,.44,7.6*(1-(j+.5)/5.4))
  put(stone,3.6,y+1.7,0,4,5.2,6.2)
  for(const k of [-1,1])site.slope(0x9c9179,3.6,k*1.65,4.2,.22,3.4,y+(k<0?4.3:5.7),y+(k<0?5.7:4.3))
  // The round apse, as three turned blocks under a cone.
  for(let i=0;i<4;i++)area(site.at(5.7,0).x,site.at(5.7,0).z,i*Math.PI/8).put(stone,0,y+1.5,0,4.9,4.8,4.9)
  put(0x9c9179,5.9,y+3.95,0,5.6,1.3,5.6,'hip')
  for(let v=-3;v<=3;v+=1)for(const k of [-1,1])put(0xa89b7e,-3+v*1.35,y+4.85,k*3.9,.24,.3,.24,'balcony')
  // West front: door, rose window and the three crosses of the ridge.
  put(dark,-7.74,y+1.2,0,.1,2.4,1.4,'balcony')
  put(0xd4c9ad,-7.76,y+2.6,0,.1,.34,2.2,'balcony')
  put(dark,-7.74,y+4.1,0,.1,1.1,1.1,'pane')
  put(dark,-3.5,y+1.1,3.84,1.2,2.2,.1,'balcony')
  for(const u of [-5,-1])put(dark,u,y+3.2,3.84,.22,1.2,.1,'pane')
  for(const [u,h] of [[-7.5,7.2],[1.5,7.2],[5.9,5.2]]){
    put(stone,u,y+h+.5,0,.2,1.2,.2)
    put(stone,u,y+h+.66,0,.18,.18,.8)
  }

  parapet(area,precinct,.8,1.5,height,0xa99c7f,'box',2)
  // Loose granite at the foot of the head and along the cove.
  for(let i=0;i<760;i++){
    const r=noise(i*3.3,7.7),s=noise(i*1.3,2.9),t=noise(i*5.9,4.1),far=40+32*r,a=6.283*((i*.618)%1)
    const x=-12305+1.25*far*Math.cos(a),z=-20642+far*Math.sin(a),y=height(x,z)
    if(y>4.5||y===0&&r>.6||noise(x/9,z/9)<.34)continue
    area(x,z,6.28*t).put(pick([0x9c8b72,0x8b7d68,0xa89678,0x776b5a],s),0,y-.15-.3*t,0,1.3+4.5*s*s+t,1.2+2.2*s*s,1.2+3*s*t+t,'rubble')
  }
  // Two tiled houses against the west wall, and the stump of the tower.
  for(const [x,z] of [[-12345.5,-20648.5],[-12341,-20634]])
    house(area,x,z,.27,6.6,14,Math.max(3,height(x,z)),3.1,{wall:0xcdbf9f,roof:clay,pitch:.22})
  const tower=area(-12267,-20636,.12),base=Math.max(3,height(-12267,-20636))
  for(const [u,v,w,h,d] of [[0,0,2.2,9.4,4.2],[-.1,-3,2,7.2,2.2],[.1,2.9,2.1,6.1,2],[-2.4,-3.3,3,4.2,1.6]])
    tower.put(0xa3967a,u,base+h/2-1.5,v,w,h+3,d)
  // Causeway over the sand that joins the rock to the land.
  const way=along(area,[-12262,-20640],[-12216,-20640]),level=Math.max(5,height(-12225,-20638))
  way.put(0xbdae8c,0,level-1.4,23,8.4,3.2,48)
  for(const u of [-4,4])way.put(0xa99c7f,u,level+.7,23,.5,1.1,48)
  for(let i=0;i<13;i++){
    const r=noise(i*3.7,2.9),x=-12212+9.5*(i%7)+2*r,z=i<7?-20646+.4*i:-20618,ground=height(x,z)
    area(x,z,.5*(r-.5)).put(pick([0xd9dbda,0x25292d,0x8e9497,0x7a2a26,0x2f4d6b],r),0,ground+.06,0,1,1,1,'car')
  }
}

/** Dry edge of a long beach: the first sand over `level` metres from the sea. */
function strandline(height:Ground,x0:number,x1:number,z0:number,z1:number,step:number,level:number){
  const line:Point[]=[]
  for(let z=z0;z>=z1;z-=step)for(let x=x0;x<x1;x+=4)if(height(x,z)>level){line.push([x,z]);break}
  return line
}
function lanzada(area:Area,height:Ground){
  const line=strandline(height,-13500,-11700,-21560,-23100,70,2.2)
  parasols(area,height,line,-2,-26,150,3)
  // Boardwalks over the dune and the lifeguards' towers.
  for(const [i,p] of walk(line,310).entries()){
    const site=area(p.x,p.z,p.angle)
    for(let u=18;u<84;u+=3){
      const q=site.at(-u,0),y=height(q.x,q.z)
      if(y>.8)area(q.x,q.z,p.angle).put(0xa48c68,0,y+.35,0,3.1,.12,2.2,'balcony')
    }
    const y=height(p.x,p.z)
    for(const [u,v] of [[-7,-1],[-9,-1],[-7,1],[-9,1]])site.put(0xe9e7df,u,y+1.2,v,.15,2.8,.15,'balcony')
    site.put(i%2?0xd8452f:0xf0c33c,-8,y+3.4,0,2.6,1.8,2.6)
    site.put(0xf4f2ea,-8,y+4.4,0,3.4,.16,3.4)
    site.put(steel,-10,y+4.5,0,.1,5,.1,'balcony')
    site.put(0xd8452f,-10,y+6.7,.6,.05,.5,1.2,'balcony')
    site.put(0xf0c33c,-10,y+6.2,.6,.05,.5,1.2,'balcony')
  }
}

export function shore(area:Area,height:Ground){
  promenade(area,height)
  madama(area)
  ermida(area,height)
  lanzada(area,height)
}
