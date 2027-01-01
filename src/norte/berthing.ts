type P=readonly [x:number,z:number]
type Walk={a:P,b:P,width:number}

/** Berths that are really free. Where two pontoons meet or face each other,
 *  a boat would lie over the other walkway or over its neighbour: that berth
 *  stays empty. Ask with the middle of the boat, the angle of its site and
 *  the index of its own pontoon, which it touches on purpose. */
export function berthing(walks:readonly Walk[]){
  const taken:{x:number,z:number,r:number}[]=[]
  return (x:number,z:number,angle:number,length:number,own:number)=>{
    // Half a beam, as in the models, and five discs from end to end.
    const r=.4+.11*length,reach=length/2-r
    const discs=[-1,-.5,0,.5,1].map(k=>({x:x+k*reach*Math.sin(angle),z:z+k*reach*Math.cos(angle),r}))
    for(const [i,{a,b,width}] of walks.entries()){
      if(i===own)continue
      const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1
      for(const d of discs){
        const t=Math.max(0,Math.min(1,((d.x-a[0])*dx+(d.z-a[1])*dz)/l))
        if(Math.hypot(a[0]+dx*t-d.x,a[1]+dz*t-d.z)<width/2+r-.2)return false
      }
    }
    for(const t of taken)for(const d of discs)if(Math.hypot(t.x-d.x,t.z-d.z)<t.r+r-.5)return false
    taken.push(...discs)
    return true
  }
}
