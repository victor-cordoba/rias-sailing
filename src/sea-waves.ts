import * as T from 'three/webgpu'
import type {Flow} from './shader-node.ts'
import {Fn,If,float,positionLocal,smoothstep,texture,uniform,vec2,vec4} from 'three/tsl'
import {activeTrains,crossSea,trainHeight} from './wind-sea.ts'
import {shelterGrid,swells} from './swell.ts'

// The waves that move the hull, evaluated again at every pixel. The mesh
// only carries heights. Slopes no longer depend on the size of a triangle,
// so the light does not break into flat facets away from the boat.
const tau=2*Math.PI

// a·cos(k·p + phase) for every component, with the phase already moved to
// the centre of the grid. Local metres keep the full precision of the GPU.
export function seaWaves(from:number,chop:number,time:number,cx:number,cz:number){
  const at=(kx:number,kz:number,omega:number,phase:number)=>{
    const p=(kx*cx+kz*cz-omega*time+phase)%tau
    return p<0?p+tau:p
  }
  return [
    ...crossSea.map(w=>[w.kx,w.kz,w.amplitude,at(w.kx,w.kz,w.omega,-tau/4)]),
    ...activeTrains(from).map(w=>[w.kx,w.kz,trainHeight(chop,w.gain),at(w.kx,w.kz,w.omega,w.phase)]),
    ...swells.map(w=>[w.kx,w.kz,w.amplitude,at(w.kx,w.kz,w.omega,-tau/4)])
  ]
}
const cross=crossSea.length,count=cross+4+swells.length

function shelterMap(exposure:(x:number,z:number)=>number){
  const {west,north,step,cols,rows}=shelterGrid,data=new Uint8Array(cols*rows*4)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    data.fill(Math.round(255*exposure(west+i*step,north+j*step)),4*(j*cols+i),4*(j*cols+i)+4)
  const map=new T.DataTexture(data,cols,rows)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function waveLight(exposure:(x:number,z:number)=>number){
  const waves=Array.from({length:count},()=>uniform(new T.Vector4()))
  const map=shelterMap(exposure)
  // eye: horizontal direction to the camera. rise: sine of its elevation.
  // reach: metres covered by one pixel across the view. near: 0 where the
  // long tile has taken over and no wave needs to be solved.
  function sample(world:Flow,eye:Flow,rise:Flow,reach:Flow,shelter:Flow,near:Flow){
    const {west,north,step,cols,rows}=shelterGrid
    const open=texture(map,world.sub(vec2(west,north)).div(step).add(.5).div(vec2(cols,rows))).r
    const stretch=rise.max(.02).pow(-2).sub(1)
    const folds=waves.map(wave=>{
      // A pixel is much longer along the view than across it. Real crests
      // are also short, so they blur even when they point at the eye.
      const k=wave.xy,k2=k.dot(k),along=k.dot(eye)
      return smoothstep(.8,2.6,k2.add(along.mul(along).add(k2.mul(.05)).mul(stretch)).sqrt().mul(reach)).oneMinus()
    })
    const rough=waves.map((wave,i)=>{
      const height=wave.z.mul(i<cross+4?shelter:shelter.mul(open))
      return height.mul(height).mul(wave.xy.dot(wave.xy)).mul(.5).mul(folds[i].mul(folds[i]).oneMinus())
    }).reduce<Flow>((a,b)=>a.add(b),float(0))
    const live=Fn(()=>{
      const lee=float(shelter).toVar(),sea=float(open).toVar(),fade=float(near).toVar()
      const seen=folds.map(f=>float(f).toVar()),at=vec2(positionLocal.xz).toVar()
      const slope=vec2(0,0).toVar(),bend=float(0).toVar(),trail=float(0).toVar()
      If(fade.greaterThan(0),()=>waves.forEach((wave,i)=>{
        const k=wave.xy,theta=at.dot(k).add(wave.w)
        const train=i>=cross&&i<cross+4
        const a=wave.z.mul(i<cross+4?lee:lee.mul(sea)),k2=k.dot(k)
        const turned=(train?theta.add(a.mul(k2.sqrt()).mul(.84).mul(theta.sin())):theta).toVar()
        const c=turned.cos().toVar(),v=turned.sin().toVar(),share=a.mul(seen[i]).toVar()
        slope.subAssign(k.mul(share).mul(v))
        bend.addAssign(share.mul(k2).mul(c))
        // The same crest a moment earlier: foam stays behind on its back.
        trail.addAssign(share.mul(k2).mul(c.mul(.36).add(v.mul(i===1?.93:-.93))))
      }))
      return vec4(slope.mul(fade),bend.mul(fade),trail.mul(fade))
    })().toVar()
    return {slope:live.xy,bend:live.z,trail:live.w,lost:rough,open}
  }
  function update(from:number,chop:number,time:number,cx:number,cz:number){
    seaWaves(from,chop,time,cx,cz).forEach(([a,b,c,d],i)=>waves[i].value.set(a,b,c,d))
  }
  return {sample,update}
}
