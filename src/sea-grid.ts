import {activeTrains,band,crossSea,trainHeight} from './wind-sea.ts'
import {swellFade,swells} from './swell.ts'

// The same waves as swell.ts and wind-sea.ts for a whole rectangular grid.
// Phases split into a column and a row, so the sines are taken once per line
// and combined by the angle sum. This used to be a third of each frame.
type Point=(x:number,z:number)=>number
export type SeaLines={xs:Float64Array,zs:Float64Array,wide:Float64Array,deep:Float64Array}
type Wave={kx:number,kz:number,omega:number,phase:number,amplitude:number,k:number,swell:boolean,fade:(size:number)=>number}

export function seaGrid({xs,zs,wide,deep}:SeaLines){
  const cols=xs.length,rows=zs.length,most=crossSea.length+4+swells.length
  const line=(n:number)=>Array.from({length:most},()=>new Float64Array(n))
  const cosX=line(cols),sinX=line(cols),gainX=line(cols),cosZ=line(rows),sinZ=line(rows),gainZ=line(rows)
  const at=new Float64Array(cols),near=new Float64Array(cols),open=new Float64Array(cols)
  return (out:Float32Array,from:number,chop:number,time:number,cx:number,cz:number,level:number,exposure:Point,shelter:Point,
    special:(x:number,z:number,size:number)=>number|undefined)=>{
    const waves:Wave[]=[
      ...crossSea.map(w=>({...w,phase:0,k:0,swell:false,fade:(size:number)=>band(size,w.filter)})),
      ...chop>0?activeTrains(from).map(w=>({...w,amplitude:trainHeight(chop,w.gain),
        swell:false,fade:(size:number)=>band(size,w.k)})):[],
      ...swells.map((w,i)=>({...w,phase:0,k:0,swell:true,fade:(size:number)=>swellFade(i,size)}))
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
    for(let j=0;j<rows;j++){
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
        if(k)for(let i=first;i<last;i++)sum[i]+=crest(cx[i]*cz-sx[i]*sz,sx[i]*cz+cx[i]*sz,k,gain[i]<most?gain[i]:most)
        else for(let i=first;i<last;i++)sum[i]+=(gain[i]<most?gain[i]:most)*(sx[i]*cz+cx[i]*sz)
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

// trochoid() from the sine and cosine of its phase. The shift never passes a
// quarter of a radian, so a short series is exact to a few micrometres.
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
