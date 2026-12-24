import * as T from 'three/webgpu'

/** Brightness of the sky from lightning, 0 to 1, at a moment of the game
    clock. A strike falls in most slots of nine seconds, never at the same
    point of the slot, and flickers twice before it fades. */
export const slot=9
export function lightning(time:number){
  const n=Math.floor(time/slot)
  const chance=(k:number)=>{
    const v=Math.sin(n*127.1+k*311.7)*43758.5453
    return v-Math.floor(v)
  }
  if(chance(0)<.28)return 0
  const t=time-n*slot-(.6+chance(1)*(slot-2.2))
  if(t<0)return 0
  const again=.11+chance(2)*.12
  const first=Math.exp(-t*16),second=t<again?0:(.55+chance(3)*.45)*Math.exp(-(t-again)*9)
  const level=Math.max(first,second)
  return level<.02?0:Math.min(1,level)
}

/** Where a raindrop of the pattern is, measured from the eye. The pattern
    repeats every `size` metres and stays anchored to the world: turning or
    moving the camera never drags the rain along. */
export function wrapped(seed:number,drift:number,eye:number,size:number){
  const v=(seed*size+drift-eye)%size
  return (v<0?v+size:v)-size/2
}

// Streaks of rain around the camera: thin lines that fall with the wind.
// Nothing beyond a few metres is drawn. The distance is left to the fog.
const drops=5000,width=40,height=18,fall=9.5,exposure=.07
export function rain(scene:T.Scene){
  const seeds=new Float32Array(drops*3)
  let seed=7193
  for(let i=0;i<seeds.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    seeds[i]=seed/4294967296
  }
  const spots=new T.Float32BufferAttribute(new Float32Array(drops*6),3)
  spots.setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',spots)
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xa9b6bf,transparent:true,opacity:.1,depthWrite:false,fog:false}))
  lines.name='Lluvia'
  lines.frustumCulled=false
  lines.renderOrder=5
  lines.visible=false
  scene.add(lines)
  /** `from` is the compass bearing the wind comes from; `knots`, its force. */
  function update(on:boolean,camera:T.Camera,time:number,from:number,knots:number){
    lines.visible=on
    if(!on)return
    // Rain falls at its own speed and is carried at half the wind's.
    const speed=knots*.514*.5,a=from*Math.PI/180
    const vx=-Math.sin(a)*speed,vz=Math.cos(a)*speed
    const eye=camera.position,p=spots.array as Float32Array
    for(let i=0;i<drops;i++){
      const k=i*3,j=i*6
      const x=eye.x+wrapped(seeds[k],vx*time,eye.x,width)
      const y=eye.y+wrapped(seeds[k+1],-fall*time,eye.y,height)
      const z=eye.z+wrapped(seeds[k+2],vz*time,eye.z,width)
      p[j]=x;p[j+1]=y;p[j+2]=z
      p[j+3]=x-vx*exposure;p[j+4]=y+fall*exposure;p[j+5]=z-vz*exposure
    }
    spots.needsUpdate=true
  }
  return {update}
}
