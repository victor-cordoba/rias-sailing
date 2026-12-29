import {activeTrains,band,crossSea,trainHeight} from './wind-sea.ts'
import {grouped,groups} from './sea-groups.ts'
import {swellFade,swellShare,swells} from './swell.ts'

// The same waves as swell.ts and wind-sea.ts for a whole rectangular grid.
// Phases split into a column and a row, so the sines are taken once per line
// and combined by the angle sum. This used to be a third of each frame.
type Point=(x:number,z:number)=>number
export type SeaLines={xs:Float64Array,zs:Float64Array,wide:Float64Array,deep:Float64Array}
type Wave={kx:number,kz:number,omega:number,phase:number,amplitude:number,k:number,swell:boolean,group:'none'|'wind'|'cross',fade:(size:number)=>number}

export function seaGrid({xs,zs,wide,deep}:SeaLines){
  const cols=xs.length,rows=zs.length,most=crossSea.length+4+swells.length
  const line=(n:number)=>Array.from({length:most},()=>new Float64Array(n))
  const cosX=line(cols),sinX=line(cols),gainX=line(cols),cosZ=line(rows),sinZ=line(rows),gainZ=line(rows)
  const slow=()=>groups.map(()=>new Float64Array(cols)),slowCos=slow(),slowSin=slow(),row=new Float64Array(8)
  // Height and turn of the short waves along one row, for either group.
  const tall={wind:new Float64Array(cols),cross:new Float64Array(cols)},turnC=new Float64Array(cols),turnS=new Float64Array(cols)
  // Beyond this size of triangle windSea() draws no short wave either.
  const coarse=6.2
  let from0=0,to0=cols
  while(from0<cols&&wide[from0]>=coarse)from0++
  while(to0>from0&&wide[to0-1]>=coarse)to0--
  const at=new Float64Array(cols),near=new Float64Array(cols),open=new Float64Array(cols)
  return (out:Float32Array,from:number,chop:number,time:number,cx:number,cz:number,level:number,exposure:Point,shelter:Point,
    special:(x:number,z:number,size:number)=>number|undefined)=>{
    const waves:Wave[]=[
      ...crossSea.map((w,i)=>({...w,phase:0,k:0,swell:false,group:i?'cross' as const:'none' as const,fade:(size:number)=>band(size,w.filter)})),
      ...chop>0?activeTrains(from).map(w=>({...w,amplitude:trainHeight(chop,w.gain),
        swell:false,group:'wind' as const,fade:(size:number)=>band(size,w.k)})):[],
      ...swells.map((w,i)=>({...w,amplitude:w.amplitude*swellShare(),phase:0,k:0,swell:true,group:'none' as const,fade:(size:number)=>swellFade(i,size)}))
    ]
    const n=waves.length
    for(let i=0;i<cols;i++)at[i]=cx+xs[i]
    waves.forEach((w,m)=>{
      for(let i=0;i<cols;i++){
        const a=w.kx*at[i]
        cosX[m][i]=Math.cos(a);sinX[m][i]=Math.sin(a);gainX[m][i]=w.amplitude*w.fade(wide[i])
      }
      for(let j=0;j<rows;j++){
        const a=w.kz*(cz+zs[j])-w.omega*time+w.phase
        cosZ[m][j]=Math.cos(a);sinZ[m][j]=Math.sin(a);gainZ[m][j]=w.amplitude*w.fade(deep[j])
      }
    })
    groups.forEach((g,m)=>{
      for(let i=from0;i<to0;i++){slowCos[m][i]=Math.cos(g.kx*at[i]);slowSin[m][i]=Math.sin(g.kx*at[i])}
    })
    const [ca,cb,cc,cd]=slowCos,[sa,sb,sc,sd]=slowSin
    for(let j=0;j<rows;j++){
      if(deep[j]<coarse){
        groups.forEach((g,m)=>{
          const a=g.kz*(cz+zs[j])-g.omega*time+g.phase
          row[2*m]=Math.cos(a);row[2*m+1]=Math.sin(a)
        })
        for(let i=from0;i<to0;i++){
          const g=grouped(sa[i]*row[0]+ca[i]*row[1],sb[i]*row[2]+cb[i]*row[3],
            sc[i]*row[4]+cc[i]*row[5],sd[i]*row[6]+cd[i]*row[7])
          const u=g.bend,q=1/(1+u*u)
          tall.wind[i]=g.wind;tall.cross[i]=g.cross
          turnC[i]=(1-u*u)*q;turnS[i]=2*u*q
        }
      }
      near.fill(0);open.fill(0)
      for(let m=0;m<n;m++){
        const most=gainZ[m][j]
        if(most===0)continue
        const cx=cosX[m],sx=sinX[m],gain=gainX[m],cz=cosZ[m][j],sz=sinZ[m][j],{k,swell}=waves[m]
        const sum=swell?open:near
        // The filter only grows away from the centre: skip both blank ends.
        let first=0,last=cols
        while(first<last&&gain[first]===0)first++
        while(last>first&&gain[last-1]===0)last--
        if(waves[m].group==='none'){
          for(let i=first;i<last;i++)sum[i]+=(gain[i]<most?gain[i]:most)*(sx[i]*cz+cx[i]*sz)
          continue
        }
        const height=tall[waves[m].group as 'wind'|'cross'],way=k?1:-1
        for(let i=first;i<last;i++){
          const c=cx[i]*cz-sx[i]*sz,v=sx[i]*cz+cx[i]*sz,tc=turnC[i],ts=way*turnS[i]
          const a=(gain[i]<most?gain[i]:most)*height[i],turned=v*tc+c*ts
          sum[i]+=k?crest(c*tc-v*ts,turned,k,a):a*turned
        }
      }
      const z=cz+zs[j],size=deep[j]
      for(let i=0;i<cols;i++){
        const x=at[i],exact=special(x,z,wide[i]>size?wide[i]:size)
        let y=near[i]
        if(open[i]!==0)y+=open[i]*exposure(x,z)
        out[3*(i+j*cols)+1]=exact??(level+(y===0?0:y*shelter(x,z)))
      }
    }
  }
}

// trochoid() from the sine and cosine of its phase. The shift stays under
// half a radian, so a short series is exact to a few micrometres.
function crest(c:number,s:number,k:number,a:number){
  const steep=.84*k*a
  let e=steep*s
  for(let turn=0;turn<2;turn++){
    const q=e*e
    e=steep*(s*(1-q*(.5-q/24))+c*e*(1-q*(1/6-q/120)))
  }
  const q=e*e
  return a*(c*(1-q*(.5-q/24))-s*e*(1-q*(1/6-q/120))+steep*.5)
}
