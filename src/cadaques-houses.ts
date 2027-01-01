import {Kit,made,type P2,type P3} from './cadaques-kit.ts'

// The houses of Cadaqués and Portlligat on their own plan of OpenStreetMap,
// as high as the flight of the IGN measured them (scripts/mapas/cadaques.py).
// Windows, balconies, shutters and chimneys are scenery drawn after photographs.
export type Roof=0|1|2
export type House={
  /** Mean height of the roof above the sea, in metres. */
  top:number,
  /** 0 terrace, 1 two slopes, 2 one slope. */
  roof:Roof,
  /** Direction of the ridge, in radians from east to south. */
  ridge:number,tile:number,
  /** For each side: 0 party wall, 1 street, 2 open to the sea. */
  sides:string,plan:P2[],
  /** Colour of the front, where it is not the white of Cadaqués. */
  wall?:number
}
type Height=(x:number,z:number)=>number
export type Packed=[top:number,roof:Roof,ridge:number,tile:number,sides:string,plan:number[],wall?:number]
export const unpack=([top,roof,ridge,c,sides,p,wall]:Packed):House=>({top:top/10,roof,ridge:ridge*Math.PI/180,
  tile:Math.round((c>>11)*8.2)<<16|Math.round((c>>5&63)*4.05)<<8|Math.round((c&31)*8.2),sides,wall,
  plan:Array.from({length:p.length/2},(_,i)=>[p[2*i]/10,p[2*i+1]/10])})

const fract=(v:number)=>v-Math.floor(v)
export const dice=(x:number,z:number,k=0)=>fract(Math.abs(Math.sin(x*12.9898+z*78.233+k*3.717)*43758.5453))
const white=[0xf7f5ef,0xf5f2ea,0xfaf8f3,0xf3efe4,0xf8f6f1,0xf1ecdf,0xf6f4ee,0xefe6d3]
const paints=[0x2f4f3c,0x35563f,0x2f5f92,0x27527f,0x4a3a2c,0x5b4632,0x6d7a80,0x3f6b72]

/** Keep the part of a ring where `side` is not negative. */
function clip(ring:P2[],side:(p:P2)=>number){
  const out:P2[]=[]
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length],a=side(p),b=side(q)
    if(a>=0)out.push(p)
    if(a>=0!==b>=0&&Math.abs(a-b)>1e-6){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  })
  return out
}
export const signed=(p:readonly P2[])=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2

/** Walls up to their roof, tiles with eaves over the streets. Returns the
 *  height of the roof, for whoever hangs something on the front. */
export function shell(kit:Kit,h:House,height:Height,wall:number){
  const {plan,sides}=h,n=plan.length,out=signed(plan)>0?1:-1
  const normal=(i:number):P2=>{const a=plan[i],b=plan[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [out*(b[1]-a[1])/l,-out*(b[0]-a[0])/l]}
  const nx=-Math.sin(h.ridge),nz=Math.cos(h.ridge),across=plan.map(p=>p[0]*nx+p[1]*nz)
  const low=Math.min(...across),high=Math.max(...across),mid=(low+high)/2,half=Math.max(.5,(high-low)/2)
  const rise=h.roof===1?Math.min(2.6,half*.34):h.roof===2?Math.min(2,half*.44):0
  // A single slope runs down to the street with most front.
  let fall=0
  for(let i=0;i<n;i++)if(sides[i]!=='0'){const q=normal(i),b=plan[(i+1)%n];fall+=(q[0]*nx+q[1]*nz)*Math.hypot(b[0]-plan[i][0],b[1]-plan[i][1])*(sides[i]==='2'?2:1)}
  const down=fall>=0?1:-1
  const roof=(x:number,z:number)=>{
    const d=x*nx+z*nz-mid
    return h.roof===1?h.top+rise*(.5-Math.abs(d)/half):h.roof===2?h.top-rise*.5*down*d/half:h.top
  }
  const ground=Math.min(...plan.map(p=>height(p[0],p[1])||0))-1.2
  for(let i=0;i<n;i++){
    const a=plan[i],b=plan[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=normal(i),da=across[i]-mid,db=across[(i+1)%n]-mid
    const stations:[P2,number][]=[[a,0]]
    if(h.roof===1&&da*db<0){const t=da/(da-db);stations.push([[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],t*l])}
    stations.push([b,l])
    const ring:P3[]=[[a[0],ground,a[1]],[b[0],ground,b[1]],...stations.reverse().map(([p]):P3=>[p[0],roof(p[0],p[1])+(h.roof?0:.35),p[1]])]
    kit.face(ring,[q[0],0,q[1]],wall,made.plaster,ring.map(r=>[Math.hypot(r[0]-a[0],r[2]-a[1]),r[1]]))
  }
  if(!h.roof){
    kit.face(plan.map(([x,z]):P3=>[x,h.top,z]),[0,1,0],0xcfc6b6,made.paving,plan)
    return roof
  }
  // Eaves: each side moves out by its own overhang, none over a neighbour.
  const wide=plan.map((_,i):P2=>{
    const j=(i+n-1)%n,p=normal(j),q=normal(i),a=sides[j]==='0'?.02:.28,b=sides[i]==='0'?.02:.28,det=p[0]*q[1]-p[1]*q[0]
    if(Math.abs(det)<.2)return [plan[i][0]+(p[0]*a+q[0]*b)/2,plan[i][1]+(p[1]*a+q[1]*b)/2]
    return [plan[i][0]+Math.max(-.6,Math.min(.6,(a*q[1]-b*p[1])/det)),plan[i][1]+Math.max(-.6,Math.min(.6,(b*p[0]-a*q[0])/det))]
  })
  const c=h.tile,tile=Math.round((c>>16)*.62+176*.38)<<16|Math.round((c>>8&255)*.62+112*.38)<<8|Math.round((c&255)*.62+74*.38)
  const slopes=h.roof===1?[1,-1]:[down]
  for(const s of slopes){
    const ring=h.roof===1?clip(wide,p=>s*(p[0]*nx+p[1]*nz-mid)):wide
    if(ring.length<3)continue
    const k=rise/half*(h.roof===1?1:.5)
    kit.face(ring.map(([x,z]):P3=>[x,roof(x,z)+.13,z]),[s*nx*k,1,s*nz*k],tile,made.tile,ring.map(([x,z])=>[-x*nz+z*nx,x*nx+z*nz]))
  }
  for(let i=0;i<n;i++)if(sides[i]!=='0'){
    const a=wide[i],b=wide[(i+1)%n],q=normal(i),l=Math.hypot(b[0]-a[0],b[1]-a[1]),da=a[0]*nx+a[1]*nz-mid,db=b[0]*nx+b[1]*nz-mid
    const line:P2[]=[a];if(h.roof===1&&da*db<0){const t=da/(da-db);line.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}line.push(b)
    for(let k=1;k<line.length;k++){
      const [s,e]=[line[k-1],line[k]],ys=roof(...s)+.13,ye=roof(...e)+.13
      kit.face([[s[0],ys-.2,s[1]],[e[0],ye-.2,e[1]],[e[0],ye,e[1]],[s[0],ys,s[1]]],[q[0],0,q[1]],0xa9805f,made.tile,[[0,0],[l,0],[l,.2],[0,.2]])
      kit.face([[s[0],ys-.2,s[1]],[e[0],ye-.2,e[1]],[e[0]-q[0]*.34,ye-.2,e[1]-q[1]*.34],[s[0]-q[0]*.34,ys-.2,s[1]-q[1]*.34]],[0,-1,0],0xd8cfc0,made.plaster,[[0,0],[l,0],[l,.3],[0,.3]])
    }
  }
  return roof
}

export function chimney(kit:Kit,x:number,y:number,z:number,turn:number,tall:number){
  const c=Math.cos(turn),s=Math.sin(turn)
  kit.box(x,y-.8,z,.3,tall+.8,.24,c,s,0xf6f3ec,made.plaster,true)
  // Two tiles leaning on each other keep the rain out.
  for(const k of [-1,1])kit.face([[x-c*.36,y+tall+.34,z-s*.36],[x+c*.36,y+tall+.34,z+s*.36],[x+c*.36-s*.32*k,y+tall,z+s*.36+c*.32*k],[x-c*.36-s*.32*k,y+tall,z-s*.36+c*.32*k]],
    [-s*k,1,c*k],0xb9754f,made.tile,[[0,0],[.7,0],[.7,.4],[0,.4]],true)
}

export function balcony(kit:Kit,x:number,y:number,z:number,n:P2,w:number,deep:number){
  const dx=-n[1],dz=n[0],X=x+n[0]*deep/2,Z=z+n[1]*deep/2
  kit.box(X,y-.16,Z,w,.16,deep/2,dx,dz,0xf0ece3,made.plaster,true)
  const rail=(a:P2,b:P2,m:P2)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(const k of [1,-1])kit.face([[a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+.98,b[1]],[a[0],y+.98,a[1]]],[m[0]*k,0,m[1]*k],0x22282b,made.rail,[[0,.001],[l,.001],[l,.999],[0,.999]],true)
  }
  const f=(u:number,v:number):P2=>[x+dx*u+n[0]*v,z+dz*u+n[1]*v]
  rail(f(-w,deep),f(w,deep),n);rail(f(-w,0),f(-w,deep),[-dx,-dz]);rail(f(w,0),f(w,deep),[dx,dz])
}

export function house(kit:Kit,h:House,height:Height){
  const {plan,sides}=h,n=plan.length,out=signed(plan)>0?1:-1,[x0,z0]=plan[0],own=dice(x0,z0)
  const wall=h.wall??white[Math.floor(dice(x0,z0,1)*white.length)],roof=shell(kit,h,height,wall)
  const paint=paints[Math.floor(dice(x0,z0,2)*paints.length)],taste=dice(x0,z0,3)
  // Es Baluard keeps its few small windows in a blank white front.
  const bare=Math.hypot(x0+643,z0+288)<20
  for(let i=0;i<n;i++){
    if(sides[i]==='0')continue
    const a=plan[i],b=plan[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(l<1.9)continue
    const q:P2=[out*(b[1]-a[1])/l,-out*(b[0]-a[0])/l],sea=sides[i]==='2',mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
    const ground=Math.max(height(a[0]+q[0]*.6,a[1]+q[1]*.6)||0,height(b[0]+q[0]*.6,b[1]+q[1]*.6)||0,height(mx+q[0],mz+q[1])||0)
    const under=Math.min(roof(...a),roof(...b))-.3,tall=2.65+own*.35,storeys=Math.max(1,Math.round((under-ground)/tall)),each=Math.min(3.3,Math.max(2.35,(under-ground)/storeys))
    const columns=Math.max(1,Math.floor((l-.7)/(2.15+dice(mx,mz)*1.1))),pitch=l/columns
    const sit=(u:number):P2=>[a[0]+(b[0]-a[0])*u/l,a[1]+(b[1]-a[1])*u/l]
    for(let s=0;s<storeys;s++){
      const y=under-each*(s+1),foot=s===storeys-1&&y-ground<1.1,way=dice(mx+s*5,mz,4)
      if(y+.6<ground)break
      // A glazed room or a loggia across the front, looking at the bay.
      if(sea&&!foot&&!bare&&l>3.2&&way<.17){
        const w=Math.min(l/2-.45,2.6),[x,z]=sit(l/2)
        kit.opening(x,y+.12,z,q,w,each-.55,way<.08?0xe9e7e0:0x3a3530,made.glazed)
        if(way<.12)balcony(kit,x,y+.1,z,q,w+.1,.9)
        continue
      }
      // Arcades of the houses that used to keep the boats.
      if(sea&&foot&&l>3&&way<.34){
        const k=Math.max(1,Math.floor(l/3.4))
        for(let c=0;c<k;c++){const [x,z]=sit(l*(c+.5)/k);kit.opening(x,Math.max(y,ground-.3),z,q,Math.min(1.45,l/k/2-.2),each-.3,wall,made.arch)}
        continue
      }
      for(let c=0;c<columns;c++){
        const r=dice(mx+c*3.1,mz+s*7.7,5)
        if(r<(bare?.5:sea?.10:.24))continue
        const [x,z]=sit(pitch*(c+.5+(dice(mx+c,mz+s,6)-.5)*.24)),small=r>.86,w=small?.33:.44+.14*taste
        if(foot){
          const door=r<.5,f=Math.max(y,ground)
          if(door)kit.opening(x,f,z,q,.55,2.1,paint,made.leaf)
          else kit.opening(x,f+1,z,q,w,1.05,0xf0ede4,made.window)
        }else if(sea&&!bare&&r<(way<.55?.62:.28)){
          // French window on its balcony; two share one when they are close.
          kit.opening(x,y+.12,z,q,taste<.5?.98:.55,2.05,taste<.5?paint:0xe8e5dc,taste<.5?made.shutters:made.window)
          balcony(kit,x,y+.08,z,q,Math.min(1.15,pitch/2-.06),.62)
        }else if(taste<.5&&!small&&pitch>2)r>.66?kit.opening(x,y+.85,z,q,w,1.3,paint,made.leaf):kit.opening(x,y+.85,z,q,w*2,1.3,paint,made.shutters)
        else kit.opening(x,y+(small?1.2:.9),z,q,w,small?.75:1.22,taste>.8?paint:0xe8e5dc,made.window)
      }
    }
  }
  const area=Math.abs(signed(plan)),stacks=area<28?0:area<90?1:2
  for(let k=0;k<stacks;k++){
    if(dice(x0,z0,8+k)<.18)continue
    const i=Math.floor(dice(x0,z0,10+k)*n),p=plan[i],cx=plan.reduce((s,q)=>s+q[0],0)/n,cz=plan.reduce((s,q)=>s+q[1],0)/n,t=.30+.2*own
    const x=p[0]+(cx-p[0])*t,z=p[1]+(cz-p[1])*t
    chimney(kit,x,roof(x,z)+.1,z,h.ridge,.9+.6*dice(x0,z0,12+k))
  }
}
