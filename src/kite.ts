import * as T from 'three/webgpu'
import {SailMaterial} from './sail-material.ts'
import {cord} from './ropework.ts'
import type {Kite} from './kite-trim.ts'

// Paño, botalón y escotas del spinnaker asimétrico. Metros, proa en -Z.
const columns=22,rows=28,foot=6.1,mastTop:[number,number,number]=[0,9.55,-.74]
const stem=-4.19,reach=1.72,deck=.79
const mix=T.MathUtils.lerp

// Printed panels: petrol head, cream belly and a sun going down over the sea.
function print(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')!
  c.fillStyle='#f3e6cb';c.fillRect(0,0,512,512)
  c.fillStyle='#0f5a6b';c.fillRect(0,0,512,150)
  c.fillStyle='#e9a23b';c.fillRect(0,150,512,34)
  c.fillStyle='#d9532f';c.beginPath();c.arc(256,372,104,0,Math.PI*2);c.fill()
  c.fillStyle='#0f5a6b'
  c.beginPath();c.moveTo(0,398)
  for(let x=0;x<=512;x+=8)c.lineTo(x,398+9*Math.sin(x*.049)+4*Math.sin(x*.11+1))
  c.lineTo(512,512);c.lineTo(0,512);c.fill()
  c.fillStyle='#e9a23b';c.fillRect(0,470,512,14)
  // Seams: horizontal in the belly, radial from the head and both corners.
  c.strokeStyle='#1c243026';c.lineWidth=1.4
  for(let y=170;y<400;y+=38){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()}
  for(let i=0;i<=8;i++){c.beginPath();c.moveTo(64*i,0);c.lineTo(64*i,170);c.stroke()}
  for(const x of [0,512])for(let i=1;i<6;i++){
    const a=i*Math.PI/12,s=x?-1:1
    c.beginPath();c.moveTo(x,512);c.lineTo(x+s*230*Math.cos(a),512-230*Math.sin(a));c.stroke()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export type Corner=[number,number,number]
/** Vertices for a state. Pure: the same state always gives the same sail. */
export function kiteShape(out:Float32Array,k:Kite,angle:number,time:number){
  const lee=Math.sign(k.side)||1,across=Math.abs(k.side),h=k.hoist,full=k.fill
  // While it goes up the cloth is still bunched. It opens at the top.
  const open=mix(.16,.45,h)+.55*full,loose=1-full
  const tack:Corner=[.085,deck+.14,stem-reach*Math.min(1,h*2.4)]
  const top:Corner=[mastTop[0],mix(1.7,mastTop[1],h),mastTop[2]]
  // Eased further the more the wind comes from behind.
  const swing=mix(.32,1.12,T.MathUtils.smoothstep(Math.abs(angle),55,150))*mix(.45,1,across)
  const dirX=lee*Math.sin(swing),dirZ=Math.cos(swing)
  const outX=lee*Math.cos(swing),outZ=-Math.sin(swing)
  const corners={tack,top,clew:[0,0,0] as Corner}
  for(let j=0;j<rows;j++){
    const v=1-j/(rows-1),belly=4*v*(1-v)
    const bulge=belly*(.95*full+.12)
    const lx=mix(tack[0],top[0],v)+bulge*outX*.55-bulge*dirX*.35
    const ly=mix(tack[1],top[1],v)
    const lz=mix(tack[2],top[2],v)+bulge*outZ*.8-bulge*dirZ*.5
    const width=foot*open*(1-v**2.3)*(1+.42*v)*(.55+.45*Math.min(1,h*1.3))
    // The clew rides high and the leech twists open towards the head.
    const twist=.34*v*full,cx=dirX*Math.cos(twist)+outX*Math.sin(twist),cz=dirZ*Math.cos(twist)+outZ*Math.sin(twist)
    const rise=(1-v)*1.15*open
    const depth=width*(.27*full+.05)
    for(let i=0;i<columns;i++){
      const u=i/(columns-1)
      const camber=depth*4*u*(1-u)*(1+.55*(1-2*u))
      // Unloaded cloth shakes from the luff back, never the head or tack.
      const shake=loose*open*u*Math.min(1,3*(1-v))*(.34*Math.sin(9.2*time-5.5*u-3.1*v)+.16*Math.sin(15.7*time-9*u+5*v))
      const n=3*(i+j*columns)
      out[n]=lx+cx*width*u+(outX)*(camber+shake)
      out[n+1]=ly+rise*u-.35*camber*(1-v)
      out[n+2]=lz+cz*width*u+(outZ)*(camber+shake)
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
  const map=print()
  const material=new SailMaterial({map,emissiveMap:map,emissiveIntensity:0,color:0xf2f2f2,roughness:.62,side:T.DoubleSide})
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
