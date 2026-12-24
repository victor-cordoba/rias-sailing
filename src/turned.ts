type Point=[number,number,number]
type Row=[number,number]

/**
 * Rings of a part turned on a lathe, for `loft`. It runs from `a` towards
 * `b`; each row gives metres from `a` and the radius there. Start and end on
 * a small radius to close the ends.
 */
export function turned(a:Point,b:Point,rows:Row[],n=16):Point[][]{
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(d[0],d[1],d[2])
  const w=d.map(v=>v/l)
  // Any vector off the axis gives the first radius; the second completes it.
  const k=Math.abs(w[1])<.9?[0,1,0]:[1,0,0]
  const dot=k[0]*w[0]+k[1]*w[1]+k[2]*w[2]
  let u=k.map((v,i)=>v-dot*w[i])
  const m=Math.hypot(u[0],u[1],u[2])
  u=u.map(v=>v/m)
  const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]]
  return rows.map(([t,r])=>Array.from({length:n},(_,i):Point=>{
    const c=Math.cos(i*2*Math.PI/n),s=Math.sin(i*2*Math.PI/n)
    return [a[0]+w[0]*t+r*(u[0]*c+v[0]*s),a[1]+w[1]*t+r*(u[1]*c+v[1]*s),a[2]+w[2]*t+r*(u[2]*c+v[2]*s)]
  }))
}

/** A foam or rubber grip: shallow rounded grooves between two soft ends. */
export function gripRows(from:number,to:number,r:number,core:number,pitch=.021,depth=.0011):Row[]{
  const rows:Row[]=[[from,core],[from+.004,r-.004],[from+.009,r-.0012],[from+.016,r]]
  const count=Math.max(1,Math.round((to-from-.04)/pitch)),step=(to-from-.04)/count
  for(let i=0;i<count;i++){
    const t=from+.02+i*step
    rows.push([t+.2*step,r],[t+.5*step,r],[t+.8*step,r],[t+step,r-depth])
  }
  rows.push([to-.014,r],[to-.007,r-.0015],[to-.002,r-.006],[to,.0012])
  return rows
}

/** The rubber universal joint under an extension: two bulbs and a waist. */
export function jointRows(from:number,r:number):Row[]{
  return [[from,r],[from+.004,r+.0012],[from+.011,r+.0012],[from+.015,.62*r],[from+.022,.58*r],
    [from+.026,r],[from+.031,r+.0012],[from+.04,r+.0012],[from+.044,r]]
}
