import * as T from 'three/webgpu'
import {SailMaterial} from './sail-material.ts'
import {cord} from './ropework.ts'
import type {Kite} from './kite-trim.ts'
import {designs,girth,kiteTall,locker,patches,seams,type Design} from './kite-art.ts'
import {noise} from './noise.ts'

// Paño, botalón y escotas del spinnaker asimétrico. Metros, proa en -Z.
const columns=34,rows=40,mastTop:[number,number,number]=[0,9.55,-.74]
const stem=-4.19,reach=1.72,deck=.79
const mix=T.MathUtils.lerp

// The drawing is in metres. Each row of the texture stretches the width that
// the cloth has at that height, so a circle on the pattern sews up as one.
function cut(draw:(c:CanvasRenderingContext2D)=>void,size:number){
  const flat=document.createElement('canvas'),sewn=document.createElement('canvas')
  flat.width=flat.height=sewn.width=sewn.height=size
  const c=flat.getContext('2d')!,across=girth(.5)*1.08
  c.setTransform(size/across,0,0,size/kiteTall,size/2,0)
  draw(c)
  const to=sewn.getContext('2d')!
  for(let y=0;y<size;y++){
    const w=Math.min(size,girth(1-(y+.5)/size)*size/across)
    to.drawImage(flat,(size-w)/2,y,w,1,0,y,size,1)
  }
  return sewn
}
function cloths(design:Design){
  const {draw}=designs[design]
  const paint=(dark:string,patch:string)=>(c:CanvasRenderingContext2D)=>{
    c.lineJoin='round'
    draw(c)
    c.globalCompositeOperation='multiply'
    c.fillStyle=patch;patches(c)
    c.strokeStyle=dark;c.lineWidth=.022;seams(c)
  }
  const make=(canvas:HTMLCanvasElement)=>{
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    return map
  }
  // Doubled cloth lets less light through: seams and corners show from behind.
  return {map:make(cut(paint('#c2c2c6','#f1f1f1'),1024)),through:make(cut(paint('#77777c','#c4c4c4'),512))}
}
// Puckered seams and the creases that run out from the three loaded corners.
function creases(){
  const size=512,sewn=cut(c=>{
    c.fillStyle='#000';c.fillRect(-9,-1,18,12)
    c.strokeStyle='#fff';c.lineWidth=.045;seams(c)
  },size).getContext('2d')!.getImageData(0,0,size,size).data
  const high=new Float32Array(size*size),corners=[[0,-.2],[-3.05,kiteTall],[3.05,kiteTall]]
  for(let j=0;j<size;j++){
    const y=kiteTall*(j+.5)/size,w=girth(1-y/kiteTall)
    for(let i=0;i<size;i++){
      const x=((i+.5)/size-.5)*w
      let h=.0035*sewn[4*(i+j*size)]/255+.009*noise(x*1.1+7,y*4.6)+.004*noise(x*3.1,y*11)
      corners.forEach(([a,b],n)=>{
        const far=Math.hypot(x-a,y-b),turn=Math.atan2(y-b,x-a)
        h+=.009*Math.exp(-far/1.5)*Math.min(1,far*1.4)*noise(turn*13+20*n+40,far*.55)
      })
      high[i+j*size]=h
    }
  }
  const bytes=new Uint8Array(4*size*size)
  for(let j=0;j<size;j++){
    const w=girth(1-(j+.5)/size)
    for(let i=0;i<size;i++){
      const dx=(high[Math.min(size-1,i+1)+j*size]-high[Math.max(0,i-1)+j*size])*size/(2*w)
      const dy=(high[i+Math.max(0,j-1)*size]-high[i+Math.min(size-1,j+1)*size])*size/(2*kiteTall)
      const n=4*(i+(size-1-j)*size),l=127.5/Math.hypot(dx,dy,1)
      bytes[n]=127.5-dx*l;bytes[n+1]=127.5-dy*l;bytes[n+2]=127.5+l;bytes[n+3]=255
    }
  }
  const map=new T.DataTexture(bytes,size,size)
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.anisotropy=8
  map.needsUpdate=true
  return map
}

export type Corner=[number,number,number]
/** Vertices for a state. Pure: the same state always gives the same sail. */
export function kiteShape(out:Float32Array,k:Kite,angle:number,time:number){
  const soft=T.MathUtils.smoothstep,sign=Math.sign(k.side)||1,across=soft(Math.abs(k.side),0,1),h=k.hoist,full=k.fill
  const loose=1-full,broad=Math.abs(angle),deep=soft(broad,95,160)
  // While it goes up the cloth is still bunched. It opens at the top.
  const open=mix(.16,.45,h)+.55*full
  const tack:Corner=[.085,deck+.14,stem-reach*Math.min(1,h*2.4)]
  const top:Corner=[mastTop[0],mix(1.7,mastTop[1],h),mastTop[2]]
  // Eased further the more the wind comes from behind. In a gybe the clew
  // blows round ahead of the luff, so mid-turn the sail streams forward.
  const eased=mix(.32,1.12,soft(broad,55,150))+full*(.035*Math.sin(.61*time)+.02*Math.sin(1.37*time+2))
  const swing=eased+(Math.PI-eased)*(1-across)
  const dirX=sign*Math.sin(swing),dirZ=Math.cos(swing)
  const outX=sign*Math.cos(swing)*Math.sign(Math.cos(swing)||1),outZ=-Math.abs(Math.sin(swing))
  const breath=1+full*(.045*Math.sin(.83*time)+.03*Math.sin(1.91*time+1))
  // The luff folds in and opens again, more often close to its limit.
  const edge=1-soft(broad,72,125),pulse=soft(Math.sin(.9*time)+.55*Math.sin(2.3*time+.7),mix(.55,-.6,edge),1.5)
  const curl=full*pulse*mix(.35,1,edge)+.7*loose
  // Both boards meet at mid-turn: one flapping sheet, no jump.
  const flap=across+(1-across)*sign*.5
  const corners={tack,top,clew:[0,0,0] as Corner}
  for(let j=0;j<rows;j++){
    const v=1-j/(rows-1),belly=4*v*(1-v)
    const bulge=belly*(.95*full+.12)
    const width=girth(v)*open*(.55+.45*Math.min(1,h*1.3))
    // Running deep the luff rolls out to windward of the bow.
    const roll=mix(.38,.85,deep)*bulge+.42*width*v*v
    const lx=mix(tack[0],top[0],v)+bulge*outX*.55*across-roll*dirX
    const ly=mix(tack[1],top[1],v)
    const lz=mix(tack[2],top[2],v)+bulge*outZ*.8-roll*dirZ
    // The clew rides high and the leech twists open towards the head.
    const twist=.34*v*full*across,cx=dirX*Math.cos(twist)+outX*Math.sin(twist),cz=dirZ*Math.cos(twist)+outZ*Math.sin(twist)
    const rise=(1-v)*1.15*open,depth=width*(.29*full+.05)*breath
    const held=Math.min(1,4*(1-v)),fold=curl*soft(v,.18,.5)*(1-soft(v,.78,.98))
    for(let i=0;i<columns;i++){
      const u=i/(columns-1)
      const camber=depth*4*u*(1-u)*(1+.55*(1-2*u))*across
      // Unloaded cloth hangs in pleats and shakes from the luff back.
      const pleat=.2*Math.sin(19*u+2.2*v+.6*Math.sin(1.1*time))*Math.min(1,6*u)
      const shake=loose*open*held*(pleat+u*(.32*Math.sin(8.2*time-5.5*u-3.1*v)+.17*Math.sin(14.7*time-9*u+5*v)))
      // Set, only the last hand's breadth of the leech trembles.
      const hem=Math.max(0,(u-.84)/.16)**2,buzz=hem*held*(.045*full+.06*loose)*Math.sin(23*time-17*v)*(.6+.4*Math.sin(2.7*time+5*v))
      const lip=Math.max(0,1-u/.2)**2*fold,off=camber+(shake+buzz)*flap-.62*lip*open*across
      const along=width*u+.42*lip*open
      const n=3*(i+j*columns)
      out[n]=lx+cx*along+outX*off
      // The foot is cut round and hangs below the line of its corners.
      out[n+1]=ly+rise*u-.35*camber*(1-v)*(1-v)-.2*open*4*u*(1-u)*(1-v)**4
      out[n+2]=lz+cz*along+outZ*off
      if(j===rows-1&&i===columns-1)corners.clew=[out[n],out[n+1],out[n+2]]
    }
  }
  return corners
}
export const kiteGrid={columns,rows}

export function spinnaker(group:T.Group){
  const root=new T.Group()
  root.name='Spinnaker'
  group.add(root)
  const cloth=new T.PlaneGeometry(1,1,columns-1,rows-1),pos=cloth.attributes.position as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  let worn=locker.design,sheets=cloths(worn)
  const material=new SailMaterial({map:sheets.map,emissiveMap:sheets.through,emissiveIntensity:0,normalMap:creases(),color:0xf4f4f4,roughness:.46,side:T.DoubleSide})
  material.translucence=.62
  const sail=new T.Mesh(cloth,material)
  sail.name='Paño del spinnaker'
  sail.frustumCulled=false
  const sprit=new T.Mesh(new T.CylinderGeometry(.043,.043,2.1,14),new T.MeshStandardMaterial({color:0x1f323a,roughness:.4,metalness:.1}))
  sprit.name='Botalón'
  sprit.rotation.x=Math.PI/2
  const ropes=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7,1,true),cord(0xffffff,10),40)
  ropes.name='Escotas del spinnaker'
  ropes.frustumCulled=false
  ropes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(sail,sprit,ropes)
  const pose=new T.Object3D(),axis=new T.Vector3(0,1,0),end=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),tint=new T.Color()
  let count=0
  // A sagging line in short straight lengths.
  function line(from:Corner,to:Corner,sag:number,colour:number,steps:number,bend=0){
    a.fromArray(from)
    for(let i=1;i<=steps;i++){
      const t=i/steps
      b.set(mix(from[0],to[0],t)+bend*4*t*(1-t),mix(from[1],to[1],t)-sag*4*t*(1-t),mix(from[2],to[2],t))
      end.subVectors(b,a)
      const length=end.length()
      pose.position.lerpVectors(a,b,.5)
      pose.quaternion.setFromUnitVectors(axis,end.normalize())
      pose.scale.set(.0055,length+.002,.0055)
      pose.updateMatrix()
      ropes.setMatrixAt(count,pose.matrix)
      ropes.setColorAt(count++,tint.setHex(colour))
      a.copy(b)
    }
  }
  return (k:Kite,angle:number,time:number)=>{
    root.visible=k.hoist>0
    if(!root.visible)return
    if(worn!==locker.design){
      sheets.map.dispose();sheets.through.dispose()
      worn=locker.design;sheets=cloths(worn)
      material.map=sheets.map;material.emissiveMap=sheets.through
      material.needsUpdate=true
    }
    const {tack,top,clew}=kiteShape(pos.array as Float32Array,k,angle,time)
    pos.needsUpdate=true
    cloth.computeVertexNormals()
    sprit.position.set(.085,deck,tack[2]+1.05)
    const lee=Math.sign(k.side)||1
    count=0
    line(clew,[lee*1.06,1.0,3.05],mix(.5,.03,k.fill),0xd9532f,8)
    // The lazy sheet runs ahead of the forestay to the other side.
    line(clew,[lee*.35,1.15,tack[2]+.55],.35,0x2a7f8c,6)
    line([lee*.35,1.15,tack[2]+.55],[-lee*1.06,1.0,3.05],.02,0x2a7f8c,6,-lee*.55)
    line([.085,deck+.05,tack[2]],tack,0,0xc4673f,1)
    line(top,[0,9.75,-.7],0,0xe6d9b8,1)
    ropes.count=count
    ropes.instanceMatrix.needsUpdate=true
    if(ropes.instanceColor)ropes.instanceColor.needsUpdate=true
  }
}
