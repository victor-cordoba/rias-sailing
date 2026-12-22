import * as T from 'three/webgpu'
import type {Sections} from './hull-contact.ts'

type V=[number,number,number]

// Original dockside study of the caravel in Baiona. Approximate game lines,
// not a survey of the replica. Metres, -Z forward. The bowsprit is overhead.
// [aft, half beam at the shoulder, top of the hull] for scene and contact.
export const pintaSections=[
  [-11.4,.09,3.56],[-11.1,.72,3.45],[-10.4,1.45,3.25],[-9.3,2.1,2.99],
  [-7.8,2.64,2.77],[-6.3,2.97,2.61],[-4,3.2,2.47],[-1.5,3.3,2.4],
  [1,3.27,2.42],[3.4,3.17,2.54],[5.25,3.04,2.7],[7,2.87,2.91],
  [8.7,2.59,3.16],[10.3,2.2,3.48],[11.4,1.84,3.73]
] as const satisfies Sections

const sides=[-1,1]
const tau=2*Math.PI
const oak=0x89502d,tar=0x30231e,pitch=0x221e1b,iron=0x38383a,hemp=0x916d47
const pine=0xbd8850,brass=0xc79349,red=0x942e20,pale=0xe3c269
const grain=[0x945733,0x884b2b,0x995c37,0x844924,0x935331,0x804427,0x9e6138]
function mix(a:V,b:V,t:number):V{
  return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]
}
function offset([x,y,z]:V,u:number,v:number,w:number):V{return [x+u,y+v,z+w]}
function cross([x,y,z]:V,[u,v,w]:V):V{return [y*w-z*v,z*u-x*w,x*v-y*u]}
function unit([x,y,z]:V):V{
  const d=Math.hypot(x,y,z)
  return [x/d,y/d,z/d]
}

// A single indexed batch. Shared rings give smooth spars and rounded sails.
// Separate strips keep the arrises of individual boards and rails crisp.
function build(detail:boolean){
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[]
  const add=(p:V,c:number)=>{
    xyz.push(...p)
    return rgb.push(c)-1
  }
  function join(a:number,b:number,c:number,d:number){
    indices.push(a,b,c,a,c,d)
  }
  function face(a:V,b:V,c:V,d:V,tint:number){
    join(add(a,tint),add(b,tint),add(c,tint),add(d,tint))
  }
  function strip(lo:V[],hi:V[],tint:number){
    let a=add(lo[0],tint),b=add(hi[0],tint)
    for(let j=1;j<lo.length;j++){
      const c=add(hi[j],tint),d=add(lo[j],tint)
      join(a,b,c,d)
      a=d;b=c
    }
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
    const ring=(r:number):V[]=>[[x-w/2,r,z-d/2],[x+w/2,r,z-d/2],[x+w/2,r,z+d/2],[x-w/2,r,z+d/2]]
    const a=ring(y-h/2),b=ring(y+h/2)
    face(a[0],a[1],a[2],a[3],tint)
    face(b[3],b[2],b[1],b[0],tint)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(a[i],b[i],b[j],a[j],tint)
    }
  }
  // Axis shared across a bent stay or yard, so no seam at its lowest point.
  function spar(path:V[],radii:number[],tint:number,n:number,cap=false){
    const first=path[0],last=path[path.length-1]
    const axis=unit([last[0]-first[0],last[1]-first[1],last[2]-first[2]])
    const u=unit(cross(axis,Math.abs(axis[1])<.88?[0,1,0]:[1,0,0]))
    const v=cross(axis,u)
    const base=rgb.length
    for(const [i,p] of path.entries()){
      for(let j=0;j<n;j++){
        const x=Math.cos(tau*j/n)*radii[i],y=Math.sin(tau*j/n)*radii[i]
        const a=add(offset(p,x*u[0]+y*v[0],x*u[1]+y*v[1],x*u[2]+y*v[2]),tint)
        if(i>0){
          const b=j===n-1?a-j:a+1
          join(a-n,b-n,b,a)
        }
      }
    }
    if(cap){
      const end=rgb.length-n,a=add(first,tint),b=add(last,tint)
      for(let j=0;j<n;j++){
        const k=(j+1)%n
        indices.push(a,base+k,base+j,b,end+j,end+k)
      }
    }
  }
  function rod(a:V,b:V,r:number,c:number,t=r){
    spar([a,b],[r,t],c,detail?(r>.12?10:r>.045?6:4):4,r>.115&&detail)
  }
  function line(a:V,b:V,r=.021,c=pitch,sag=0){
    const w=detail?r:Math.max(.037,r)
    if(!sag||!detail)spar([a,b],[w,w],c,3)
    else{
      const curve=[0,.25,.5,.75,1].map(t=>offset(mix(a,b,t),0,-4*t*(1-t)*sag,0))
      spar(curve,curve.map(()=>r),c,3)
    }
  }
  function band(a:V,b:V,t:number,len:number,r:number,c:number){
    rod(mix(a,b,t-len/2),mix(a,b,t+len/2),r,c)
  }
  const frames=detail?pintaSections:pintaSections.filter((_,i)=>i%2===0)
  const edge=(z:number,w:number,h:number,s:number,f:number,proud=0):V=>{
    const rake=z<0?Math.max(0,-z-8)*.28:-Math.max(0,z-8)*.36
    const width=w*(1-.235*(f-.45)**2)
    return [s*(width+proud),-.52+(h+.52)*f,z+rake*(1-f)]
  }
  const boards=detail?12:4
  for(const s of sides){
    const row=(f:number,p=0)=>frames.map(([z,w,h])=>edge(z,w,h,s,f,p))
    const bilge=frames.map(([z,w]):V=>[s*w*.69,-1.44,z*.84])
    const keel=frames.map(([z,w]):V=>[s*Math.min(.1,w),-2.34,z*.71])
    strip(keel,bilge,0x291c18)
    strip(bilge,row(0),0x392520)
    for(let i=0;i<boards;i++){
      const a=i/boards,b=(i+1)/boards
      const c=a<=.167?0x45281d:grain[i%grain.length]
      strip(row(a),row(detail?b-.006:b),c)
      if(detail)strip(row(b-.006),row(b),0x46291f)
    }
    // Heavy wales wrap the flared bow, with thin honey-coloured mouldings.
    for(const f of [.23,.52,.83,.97]){
      const t=f===.97?.03:.041
      const a=row(f,.06),b=row(f+t,.06)
      strip(a,b,tar)
      if(detail){
        strip(row(f),a,0x281b16)
        strip(b,row(f+t),f>.8?pine:0x5e3a27)
        if(f>.8)strip(row(f-.017,.019),row(f,.019),brass)
      }
    }
    const floor=frames.map(([z,w,h]):V=>[s*w*.9,h-.66,z])
    const inner=frames.map(([z,w,h]):V=>[s*(w*.929-.11),h,z])
    strip(floor,inner,0x58301e)
    strip(inner,row(1,.066),pine)
    const n=detail?9:1
    for(let i=0;i<n;i++){
      const side=(u:number)=>floor.map(([x,y,z]):V=>[u*x,y,z])
      strip(side(i/n),side((i+1)/n),i===n-1&&detail?0x926540:[0xb1855b,0xb98b5e,0xc39669][i%3])
    }
    const uplifts=frames.map(([z,w,h])=>edge(z,w,h,s,1,.058))
    for(let i=0;i+1<uplifts.length;i++){
      const a=uplifts[i],b=uplifts[i+1]
      if(a[2]>=5.2)continue
      const y=.28
      rod(offset(a,0,y,0),offset(b,0,y,0),.062,tar)
      const n=detail?Math.ceil((b[2]-a[2])/1.04):1
      for(let j=0;j<n;j++){
        const foot=mix(a,b,j/n)
        rod(foot,offset(foot,0,y,0),.045,oak)
      }
    }
    if(detail){
      // Paired timber fenders run down the sides. Forged heads pin the
      // rubbing strakes. Keep the holes above the waterline.
      for(const [i,[z,w,h]] of frames.entries()){
        if(i<2||i>frames.length-2)continue
        for(const f of [.545,.85]){
          const a=edge(z,w,h,s,f,.06)
          line(a,offset(a,s*.028,0,0),.038,iron)
        }
        if(i===3||i===6||i===9||i===11){
          const a=edge(z,w,h,s,.28,.065),b=edge(z,w,h,s,.66,.065),c=edge(z,w,h,s,1,.065)
          rod(a,b,.083,0x64361e);rod(b,c,.083,0x64361e)
        }
      }
    }
  }
  // Close the stem and transom. The rudder hangs on black iron straps.
  for(const [z,w,h] of [frames[0],frames[frames.length-1]]){
    const cap=(f:number,s:number)=>edge(z,w,h,s,f)
    for(let i=0;i<boards;i++){
      const a=i/boards,b=(i+1)/boards
      face(cap(a,-1),cap(a,1),cap(b,1),cap(b,-1),i<boards*.2?tar:grain[(i+2)%grain.length])
    }
    face(cap(0,-1),cap(0,1),[w*.69,-1.44,z*.84],[-w*.69,-1.44,z*.84],tar)
    rod([0,-1.42,z*.84],cap(0,0),.15,tar)
    rod(cap(0,0),[0,h+.27,z],.15,tar)
  }
  const helm:V=[0,2.52,11.26],toe:V=[0,-1.62,10.26]
  rod(toe,helm,.18,oak)
  for(const s of sides){
    const p=offset(toe,s*.096,0,0),q=offset(helm,s*.096,0,0)
    face(p,q,offset(q,0,0,.43),offset(p,0,.2,1.54),0x573220)
  }
  const heelEdge=offset(toe,0,.2,1.54),stockEdge=offset(helm,0,0,.43)
  face(offset(heelEdge,-.096,0,0),offset(heelEdge,.096,0,0),offset(stockEdge,.096,0,0),offset(stockEdge,-.096,0,0),tar)
  face(offset(helm,-.096,0,0),offset(helm,.096,0,0),offset(stockEdge,.096,0,0),offset(stockEdge,-.096,0,0),oak)
  if(detail){
    for(const t of [.17,.48,.78]){
      band(toe,helm,t,.038,.205,iron)
      for(const s of sides)rod(offset(mix(toe,helm,t),s*.104,0,0),offset(mix(heelEdge,stockEdge,t),s*.104,0,0),.037,iron)
    }
    // Transom wales and a hand-lettered name board facing aft.
    for(const f of [.25,.54,.99]){
      const end=(s:number)=>edge(11.4,1.84,3.73,s,f)
      rod(end(-1),end(1),.088,tar)
    }
    box(0,3.27,11.27,2.79,.52,.2,tar)
    for(const y of [3.044,3.496])box(0,y,11.378,2.73,.033,.028,brass)
    // Each path uses the 3 by 5 lattice of a carved capital.
    const letters=['0CE','1C 1E 68','','C01576','02 1D CE','C0E2','02 1D','1C 1E 68']
    for(const [i,glyph] of letters.entries()){
      const point=(p:string):V=>{
        const n=parseInt(p,16)
        return [(i-3.5)*.327+(n%3-1)*.104,3.423-Math.floor(n/3)*.076,11.397]
      }
      for(const stroke of glyph.split(' '))for(let j=1;j<stroke.length;j++){
        rod(point(stroke[j-1]),point(stroke[j]),.019,pale)
      }
    }
  }
  // Poop deck, carlings, glazed lights and raised quarter rails.
  const castle=pintaSections.slice(-5)
  const corners=(s:number,f:number)=>castle.map(([z,w,h]):V=>[s*w*(.924-.054*f),h+f*1.38,z])
  for(const s of sides){
    const lo=corners(s,0),hi=corners(s,1)
    const n=detail?6:1
    for(let i=0;i<n;i++)strip(corners(s,i/n),corners(s,(i+1)/n),grain[(i+3)%grain.length])
    const boards=detail?8:1
    for(let k=0;k<boards;k++){
      strip(corners(s*k/boards,1),corners(s*(k+1)/boards,1),[0xb18450,0xbf905e,0xaa7b4f][k%3])
    }
    for(let i=1;i<hi.length;i++){
      const a=hi[i-1],b=hi[i]
      const along=(p:V,h:number)=>offset(p,0,h,0)
      rod(lo[i-1],lo[i],.11,tar)
      rod(a,b,.116,tar)
      rod(along(a,.78),along(b,.78),.075,red)
      if(!detail){
        rod(a,along(a,.78),.064,oak)
        continue
      }
      rod(along(a,.36),along(b,.36),.042,oak)
      rod(along(a,.81),along(b,.81),.048,brass)
      for(const t of [0,.5]){
        const foot=mix(a,b,t)
        rod(foot,along(foot,.78),.055,oak)
      }
      const low=offset(lo[i-1],s*.075,0,0),high=offset(a,s*.075,0,0)
      rod(low,high,.075,tar)
      rod(low,offset(b,s*.075,0,0),.055,0x6d3a23)
      if(i>=2){
        const pane=(u:number,v:number)=>offset(mix(mix(lo[i-1],lo[i],u),mix(a,b,u),v),s*.14,0,0)
        face(pane(.22,.3),pane(.78,.3),pane(.78,.75),pane(.22,.75),0x16242c)
        for(const u of [.22,.5,.78])rod(pane(u,.27),pane(u,.78),u===.5?.021:.045,pine)
        for(const v of [.29,.75])rod(pane(.19,v),pane(.81,v),.042,brass)
      }
    }
    const last=hi[hi.length-1]
    rod(lo[lo.length-1],offset(last,0,.92,0),.095,tar)
    if(detail)rod(offset(last,0,.84,0),offset(last,0,1.02,0),.1,brass,.07)
  }
  for(const end of [0,castle.length-1]){
    const a=corners(-1,1)[end],b=corners(1,1)[end]
    const sill=end===0?2.03:3.7
    const lo:V=[a[0],sill,a[2]],hi:V=[b[0],sill,a[2]]
    face(lo,hi,b,a,0x64351f)
    rod(a,b,.12,tar)
    if(end===0){
      box(0,3.02,5.21,.91,1.86,.12,tar)
      if(detail){
        box(0,3.98,5.18,4.95,.16,.17,tar)
        box(0,3.82,5.16,1.23,.1,.12,pine)
        for(const s of sides){
          box(s*.51,2.96,5.12,.115,1.93,.19,oak)
          box(s*2.17,2.96,5.12,.14,1.93,.17,tar)
          box(s*1.33,3.3,5.21,.97,.63,.17,pine)
          box(s*1.33,3.3,5.1,.81,.49,.08,0x1d2928)
          for(let j=-2;j<=2;j++)box(s*1.33+j*.13,3.3,5.04,.044,.49,.074,oak)
        }
        // Port steps rise from the waist onto the quarterdeck.
        for(let j=0;j<9;j++)box(-1.42,2.12+.24*j,3.35+.22*j,.88,.08,.26,pine)
        for(const x of [-1.87,-.97])rod([x,1.9,3.13],[x,4.1,5.25],.067,tar)
      }
      continue
    }
    const point=(u:number,h:number,d=.04)=>offset(mix(a,b,u),0,h,d)
    for(const y of [-1.31,-1.08,.32,.78])rod(point(0,y),point(1,y),.075,y===.78?red:tar)
    if(detail){
      for(let j=0;j<9;j++)rod(point(j/8,0),point(j/8,.78),.05,oak)
      for(const x of [-1,0,1]){
        box(x,4.53,11.47,.7,.72,.09,brass)
        box(x,4.53,11.53,.57,.6,.06,0x19252b)
        box(x,4.53,11.58,.046,.6,.07,pine)
        box(x,4.53,11.58,.57,.05,.07,pine)
      }
    }
  }
  if(detail){
    // A wooden steering lever and hooded companionway on the poop.
    // No modern spoked wheel on a fifteenth-century caravel.
    box(0,4.98,10.13,.62,.54,.78,tar)
    rod([0,5.04,10.13],[0,5.63,10.13],.105,iron)
    rod([0,5.53,10.21],[-.42,5.49,7.7],.127,oak,.057)
    rod([-.42,5.49,7.7],[-.47,5.49,7.39],.058,hemp)
    for(const x of [-1.14,1.14]){
      box(x,4.39,6.28,1.04,.71,1.58,oak)
      box(x,4.79,6.28,1.15,.13,1.68,pine)
      for(const z of [5.73,6.83])box(x,4.87,z,1.16,.044,.093,iron)
    }
    // Raised bell and bitts, with coils of spare line on deck.
    rod([-.34,3.11,.42],[.6,3.11,.42],.056,oak)
    rod([.47,3.1,.42],[.47,2.91,.42],.027,tar)
    rod([.47,2.73,.42],[.47,2.94,.42],.158,brass,.057)
    line([.47,2.74,.42],[.47,2.5,.42],.023,hemp)
    for(const s of sides){
      box(s*1.87,2.14,-4.37,.19,.81,.19,tar)
      box(s*1.87,2.41,-4.37,.16,.13,.71,oak)
      for(let j=0;j<30;j++){
        const coil=(k:number):V=>{
          const a=tau*k/10,r=.195+.007*k
          return [s*(1.7+r*Math.sin(a)),1.82-.028*r*Math.cos(a),-3.35+r*Math.cos(a)]
        }
        line(coil(j),coil(j+1),.034,hemp)
      }
    }
    // Open deck grating, windlass, spare oars lashed inboard, oak casks.
    box(0,1.82,-2.91,1.74,.14,1.66,pitch)
    for(let i=-5;i<=5;i++){
      box(i*.16,1.904,-2.91,.064,.062,1.68,pine)
      box(0,1.91,-2.91+i*.16,1.75,.08,.047,oak)
    }
    rod([-1.35,2.66,-7],[1.35,2.66,-7],.21,oak)
    for(const s of sides){
      box(s*1.18,2.36,-7,.23,.76,.33,tar)
      for(let j=0;j<3;j++){
        const a:V=[s*2.42,2.16+j*.096,-4.6],b:V=[s*2.55,2.08+j*.096,1.4]
        rod(a,b,.043,pine)
        rod(a,mix(a,b,.16),.1,oak,.053)
      }
      for(const z of [-3.1,.31])box(s*2.48,2.24,z,.26,.43,.07,hemp)
      for(let j=0;j<2;j++){
        const x=s*(j?1.3:1.91),z=2.36
        const barrel=(y:number):V=>[x,y,z]
        spar([barrel(1.84),barrel(2.24),barrel(2.65)],[.247,.299,.247],0x87542e,9,true)
        for(const y of [1.95,2.54])rod(barrel(y),barrel(y+.056),.285,iron)
      }
    }
  }
  const sprit:V=[0,5,-15.45],heel:V=[0,2.24,-7.26]
  rod(heel,sprit,.19,oak,.082)
  line(sprit,[0,1.45,-10.89],.036)
  if(detail){
    for(const t of [.52,.56,.6,.87,.965])band(heel,sprit,t,.018,.16,t>.8?tar:hemp)
    for(const s of sides){
      line(sprit,[s*1.71,3.22,-10],.023)
      // Stock anchors lashed against the bows, with angled iron palms.
      const ring:V=[s*1.85,3.39,-10],crown:V=[s*2.72,1.19,-7.8]
      rod(ring,crown,.076,iron)
      const stock=mix(ring,crown,.16)
      rod(offset(stock,0,.39,.41),offset(stock,0,-.39,-.41),.096,tar)
      for(const d of sides){
        const arm=offset(crown,0,.49*d,.51*d)
        rod(crown,arm,.071,iron)
        rod(arm,offset(arm,0,.32,-.37),.16,iron,.018)
      }
      line(ring,[s*2.41,3.13,-8.43],.043,hemp,.09)
    }
  }
  const fore:V=[0,14.1,-6.96],main:V=[0,18.5,1.05],mizzen:V=[0,13.15,7.58]
  const step:V[]=[[0,1.96,-6.28],[0,1.66,.39],[0,4.17,7.02]]
  const heads=[fore,main,mizzen]
  for(const [i,top] of heads.entries()){
    const foot=step[i],r=[.176,.224,.134][i]
    rod(foot,top,r,0x9b6235,.52*r)
    rod(offset(top,0,-.72,0),top,r*.64,tar,r*.5)
    rod(top,offset(top,0,.21,0),r*.63,brass,.48*r)
    const height=top[1]-foot[1],hounds=mix(foot,top,.768)
    if(detail){
      for(const t of [.05,.28,.57,.77,.88]){
        band(foot,top,t,.22/height,r*(1.06-.48*t),tar)
        band(foot,top,t+.13/height,.036/height,r*(1.08-.48*t),brass)
      }
    }
    if(i===1){
      // Main top with a planked lip and open timber balustrade.
      const floor=offset(hounds,0,-.12,0)
      rod(offset(floor,0,-.56,0),floor,.35,tar,1.02)
      rod(floor,hounds,1.08,pine)
      if(detail){
        const rail=(j:number)=>offset(hounds,Math.cos(tau*j/12),.58,Math.sin(tau*j/12))
        for(let j=0;j<12;j++){
          const p=rail(j)
          rod(p,offset(p,0,-.6,0),.042,oak)
          rod(p,rail(j+1),.048,tar)
        }
      }
    }
    for(const s of sides){
      const n=i===1?5:i===0?4:3
      const width=[3.1,3.38,2.84][i]
      const height=[2.58,2.43,4.48][i]
      const pad=(t:number):V=>[s*width,height,foot[2]+(t-.19)*(n-1)*.62]
      const a=pad(0),b=pad(1)
      rod(a,b,.105,tar)
      for(let j=0;j<n;j++){
        if(!detail&&j>0&&j<n-1)continue
        const p=pad(j/(n-1))
        rod(p,offset(p,-s*.42,-.76,0),.045,iron)
        if(detail){
          rod(p,offset(p,0,.35,0),.034,hemp)
          band(p,offset(p,0,.35,0),.15,.34,.088,tar)
          band(p,offset(p,0,.35,0),.92,.33,.079,tar)
        }
        line(p,hounds,.029)
      }
      if(detail){
        const count=Math.floor((hounds[1]-height)/.44)
        for(let k=2;k<count-2;k++){
          const t=k/count
          line(mix(a,hounds,t),mix(b,hounds,t),.013,0x483a31)
        }
      }
      const back:V=i===0?[s*3.11,2.45,-2.41]:i===1?[s*2.59,3.14,8.45]:[s*1.5,5.12,11.4]
      line(offset(top,0,-1.02,0),back,.024)
    }
  }
  line(offset(fore,0,-.65,0),sprit,.034)
  line(offset(fore,0,-2.74,0),[0,3.7,-11.36],.036)
  line(offset(main,0,-.83,0),offset(fore,0,-4,0),.03)
  line(offset(main,0,-3.88,0),[0,2.52,-6.29],.047)
  line(offset(mizzen,0,-1.02,0),[0,5.7,.55],.032)

  // Clewed-up canvas. The belly hangs between the gaskets, darkening
  // along the folds. Long spars continue past the two ends of each bundle.
  function yard(a:V,b:V,r:number,wraps:number){
    const centre=mix(a,b,.5)
    spar([a,centre,b],[r*.49,r,r*.49],oak,detail?9:5)
    const path:V[]=[],radii:number[]=[]
    const count=detail?wraps*4:8
    for(let i=0;i<=count;i++){
      const t=i/count,tuck=detail?Math.sin(Math.PI*t*wraps)**2:.54
      const belly=Math.sin(Math.PI*t)
      path.push(offset(mix(a,b,.037+t*.926),0,-r*(.64+belly*.72+tuck*.67),-.026))
      radii.push(r*(.46+belly*.8+tuck*.63))
    }
    spar(path,radii,0xe0cfab,detail?9:5,true)
    if(detail){
      for(let j=0;j<wraps;j++){
        const k=4*j+2,p=path[k],q=offset(p,0,-radii[k]*.7,-radii[k]*.74)
        line(path[k-2],q,.018,0xb9a381)
        line(q,path[k+2],.018,0xb9a381)
        if(!j)continue
        const u=.037+.926*j/wraps
        const top=offset(mix(a,b,u),0,.95*r,0),low=offset(path[4*j],0,-radii[4*j],0)
        for(const s of sides){
          const knot=offset(mix(top,low,.56),0,0,s*r*1.53)
          line(top,knot,.025,hemp);line(knot,low,.025,hemp)
        }
      }
      for(const t of [.033,.966])band(a,b,t,.017,r*.59,tar)
    }
  }
  for(const [i,c] of ([[0,7.94,-6.84],[0,10.37,.48],[0,15.48,.78]] as V[]).entries()){
    const span=[4.83,6.21,3.13][i]
    const tip=(s:number)=>offset(c,s*span,s*.08,s*span*(i===0?.12:-.13))
    yard(tip(-1),tip(1),[.135,.17,.095][i],[8,10,6][i])
    const lift=i===0?offset(fore,0,-1.25,0):offset(main,0,i===1?-4.28:-.52,0)
    for(const s of sides){
      line(tip(s),lift,.021,tar,.15)
      if(i!==2)line(tip(s),i===0?[s*3.17,2.5,.12]:[s*2.23,4.86,9.53],.023,hemp,.44)
      if(detail){
        line(tip(s),i===0?[s*2.71,2.8,-7.8]:i===1?[s*3.28,2.4,-.41]:offset(main,0,-6.9,0),.017,hemp,.24)
      }
    }
  }
  const lateen:V=[-.29,14.07,11.9]
  yard([-.29,4.62,2.89],lateen,.127,9)
  const parrel:V=[-.29,9.26,7.31]
  rod(parrel,[0,9.26,7.3],.126,hemp)
  line(offset(parrel,-.11,0,0),offset(mizzen,0,-.57,0),.041,hemp)
  line(lateen,mizzen,.027)
  line(lateen,[1.44,5.19,11.4],.022,hemp,.25)
  // Cloth streamers with a split fly. Flags are decorative game patterns.
  function pennant(head:V,len:number,h:number,swallow:boolean){
    const count=detail?14:5
    const point=(t:number,v:number):V=>{
      const d=t-(swallow ? .26*Math.pow(t,5)*(1-2*Math.abs(.5-v)):0)
      const bend=Math.sin(9*t)
      return offset(head,len*(.39*d+.1*t*bend),-.22*d-v*h*(swallow?1:1-.83*t)+.16*t*Math.cos(8*t),len*d)
    }
    const palette=swallow?[red,0xf1dfae,red]:[red,pale,red]
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count
      for(let k=0;k<3;k++)face(point(a,k/3),point(a,(k+1)/3),point(b,(k+1)/3),point(b,k/3),palette[k])
    }
  }
  pennant(offset(main,0,-.05,0),3.03,.61,false)
  pennant(offset(fore,0,-.05,0),2.09,.48,false)
  const staff:V=[0,8.31,11.91]
  rod([0,5.08,11.36],staff,.065,oak,.042)
  pennant(staff,2.32,1.34,true)

  const color=new Float32Array(rgb.length*3),shade=new T.Color()
  for(const [j,value] of rgb.entries()){
    shade.setHex(value)
    color[3*j]=shade.r;color[3*j+1]=shade.g;color[3*j+2]=shade.b
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.BufferAttribute(color,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

export function createPinta(){
  const boat=new T.Group(),lod=new T.LOD()
  boat.name='La Pinta · Baiona'
  const wood=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.81,metalness:.015})
  lod.addLevel(new T.Mesh(build(true),wood),0)
  lod.addLevel(new T.Mesh(build(false),wood),410,.1)
  boat.add(lod)
  return boat
}
