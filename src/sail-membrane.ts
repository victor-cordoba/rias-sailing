import type {BoatId} from './fleet.ts'
import type {Grid} from './cloth-shape.ts'

type Air={angle:number,speed:number}
const rad=Math.PI/180
function ease(x:number){
  const a=Math.max(0,Math.min(1,x))
  return a*a*(3-2*a)
}

// Quasi-static membrane. Project each section onto 4u(1-u) for depth and
// 4u(1-u)(1-2u) for forward draft. Their coefficients are coupled along
// the luff by the spanwise yarn tension. The leech is a third, tensioned
// line between head and clew. SI units, with game estimates for the cloth,
// sheet tension and pressure coefficients. No feedback into the hull polar.
export function sailMembrane(columns:number,rows:number){
  const row=()=>new Float64Array(rows)
  const width=row(),span=row(),spring=row(),force=row(),upper=row()
  const leech=row(),depth=row(),draft=row()
  const section=new Float64Array(columns),arc=new Float64Array(columns)
  const end=rows-1,last=columns-1
  const sinU=Float64Array.from(section,(_,i)=>Math.sin(i*7.6/last))
  const cosU=Float64Array.from(section,(_,i)=>Math.cos(i*7.6/last))

  // Solve -d(T dw/ds)/ds + k w = f with fixed ends, or a free jib foot.
  // The arguments scale the projected force, chord stiffness and span
  // stiffness by the integrals of each basis function and its derivatives.
  function solve(w:Float64Array,p:number,k:number,t:number,free=false){
    w[0]=w[end]=upper[0]=0
    const stop=free?end:end-1
    for(let i=1;i<=stop;i++){
      const a=.5*t*(span[i-1]+span[i])
      const b=i===end?0:.5*t*(span[i]+span[i+1])
      const cell=i===end?.5:1
      const inverse=1/(a*(1-upper[i-1])+b+cell*k*spring[i])
      upper[i]=b*inverse
      w[i]=(cell*p*force[i]+a*w[i-1])*inverse
    }
    for(let i=stop-1;i>0;i--)w[i]+=upper[i]*w[i+1]
  }

  // The work arrays above hold no history. A seek, camera change or pause
  // with the same simulation state must give exactly the same vertices.
  return function shapeMembrane(grid:Grid,cut:readonly number[],angle:number,load:number,time:number,air:Air,
    id:BoatId='j80'){
    const [,,height,foot,rake=0,rise=0,roach]=cut
    // The cat's fully battened main rotates about a raked mast too.
    // Only a headsail has a raised (or dropped) clew and a loose foot.
    const jib=rise!==0,batten=id==='cat16'&&!jib
    const stiffness=batten?1.46:id==='ilca'?.78:id==='oceanis'?1.24:1
    const luff=Math.hypot(height,rake),y=height/luff,z=rake/luff
    const ds2=(end/luff)**2
    const tension=Math.min(1,Math.max(0,load))
    const q=.5*1.225*air.speed**2
    const windX=-Math.sin(air.angle*rad),windZ=y*Math.cos(air.angle*rad)
    const ca=Math.cos(angle*rad),sa=Math.sin(angle*rad)
    const normal=windX*ca-windZ*sa,aft=windX*sa+windZ*ca
    const pressure=q*1.28*(.56+.44*ease(tension*10))
    function push(incidence:number){
      // A backed headsail can carry pressure against the sheet. Retain
      // the signed flow through the local sail plane on either tack.
      return pressure*Math.tanh(3.7*incidence)*(.22+.78*ease(Math.abs(incidence)/.43))
    }
    const lead=jib?.81:.62,base=push(normal)
    const line=stiffness*(110+1030*tension)+12*q
    for(let j=0;j<=end;j++){
      const v=1-j/end
      width[j]=foot*(1-v)*(1+(roach??(jib?-.055:.215))*v)
      const breadth=width[j]*y-rise*(1-v)*z
      span[j]=line
      spring[j]=0
      force[j]=base*breadth
    }
    solve(leech,.5-lead/6,0,ds2)

    for(let j=1;j<=end;j++){
      const v=1-j/end,c=width[j]*y-rise*(1-v)*z
      // Twist changes the incidence higher up. Limit the angle smoothly
      // near the head, where the chord shrinks to a point.
      const twist=.29*Math.tanh(leech[j]/(.29*c))
      leech[j]=twist
      const p=push(normal*Math.cos(twist)-aft*Math.sin(twist))*(.87+.26*v)
      force[j]=p*c
      // Arc excess of a shallow parabolic section is 8/3 (depth/chord)^2.
      // Estimate the nonlinear tension of each strip before coupling it
      // to its neighbours. Five Newton iterations from the same seed.
      const preload=stiffness*(9+c*(2.3+21*tension))+.21*c*tension*Math.abs(p)
      let d=.14
      for(let i=0;i<5;i++){
        const a=1800*d*d,b=320000*d**4
        d-=(d*(preload+a+b)-Math.abs(force[j])/8)/(preload+3*a+5*b)
      }
      const pull=preload+1800*d*d+320000*d**4
      spring[j]=pull/c
      span[j]=c*(19+.78*pull)
    }
    span[0]=0
    solve(depth,2/3,16/3,ds2*8/15,jib)
    solve(draft,2*lead/15,16/5,ds2*8/105,jib)

    // A travelling disturbance crosses the unloaded trailing panels.
    // Its phase uses only simulation time. Air at rest excites no mode.
    // An eased boom can still press against the shroud on a broad reach.
    const free=(1-ease(tension/.3))*(1-.88*ease((Math.abs(normal)-.18)/.44))*q/(q+7)
    for(let j=0;j<=end;j++){
      const v=1-j/end,c=width[j],lift=rise*(1-v),reach=y*c-z*lift
      const ca=Math.cos(leech[j]),sa=Math.sin(leech[j])
      const phase=(jib?15.7:12.3)*time-11*v
      const ripple=(batten?.017:.047)*free*c*(jib?1:ease(v/.2))
      const sine=ripple*Math.sin(phase),cosine=ripple*Math.cos(phase)
      const step2=(c*c+lift*lift)/(last*last)
      for(let i=1;i<=last;i++){
        const u=i/last
        const bow=4*u*(1-u)*(depth[j]+draft[j]*(1-2*u))
        const flutter=u*u*(1-u+u*4*v*(1-v))*(sine*cosU[i]-cosine*sinU[i])
        section[i]=bow+flutter
        arc[i]=arc[i-1]+Math.sqrt(step2+(section[i]-section[i-1])**2)
      }
      // Redistribute the yarn by arc length. This keeps the weave and
      // printed bands from stretching locally over the fullest section.
      for(let i=0,k=1;i<=last;i++){
        const target=i/last*arc[last]
        while(k<last&&arc[k]<target)k++
        const t=j?(target-arc[k-1])/(arc[k]-arc[k-1]):0
        const u=(k-1+t)/last
        const w=section[k-1]+t*(section[k]-section[k-1])
        const offset=w*sa+reach*u*(1-ca)
        grid.setXYZ(j*columns+i,reach*u*sa+w*ca,height*v+lift*u+z*offset,rake*v+c*u-y*offset)
      }
    }
  }
}
