import * as T from 'three/webgpu'
import {foamMaterial} from './sea-surface.ts'
import {foamSheet} from './spindrift.ts'

// One draw per moving bow. A thin, translucent lip rolls out of each
// shoulder. Its highest edge sheds drops on short ballistic trajectories.
// World coordinates, so a frozen replay holds the very same spray.
type Apply=(x:number,z:number)=>number
export function shoulder(parent:T.Object3D,texture:T.Texture,ferry=false){
  const n=24,drops=ferry?100:68,rows=4,band=(n+1)*rows
  const start=2*band,count=start+drops*3
  const g=new T.BufferGeometry(),indices:number[]=[]
  const p=new T.BufferAttribute(new Float32Array(count*3),3)
  const c=new T.BufferAttribute(new Float32Array(count*4),4)
  const uv=new T.BufferAttribute(new Float32Array(count*2),2)
  g.setAttribute('position',p)
  g.setAttribute('color',c)
  g.setAttribute('uv',uv)
  for(let side=0;side<2;side++)for(let i=0;i<n;i++){
    const k=side*band+i*rows
    for(let j=k;j<k+rows-1;j++)indices.push(j,j+1,j+rows,j+1,j+1+rows,j+rows)
  }
  for(let i=start;i<count;i+=3){
    indices.push(i,i+1,i+2)
    uv.setXY(i,.36,.52)
    uv.setXY(i+1,.66,.5)
    uv.setXY(i+2,.48,.58)
  }
  g.setIndex(indices)
  foamSheet(g)
  const material=foamMaterial({map:texture,transparent:true,side:T.DoubleSide,
    depthWrite:false,vertexColors:true,forceSinglePass:true},ferry?false:'soft')
  const mesh=new T.Mesh(g,material)
  mesh.name=ferry?'Dos amuras · ferri':'Rociones · proa'
  mesh.frustumCulled=false
  mesh.visible=false
  parent.add(mesh)
  const seeds=Array.from({length:drops},(_,i)=>({
    phase:i*.61803399%1,load:(i*.38197+.32)%1,tilt:Math.sin(i*132.42),length:(i*.7548777)%1,
    offset:i*8.312%1,slot:1+Math.floor(8*((i*.56984)%1))
  }))
  return (x:number,z:number,dx:number,dz:number,t:number,speed:number,length:number,lean:number,
    surface:Apply,entry:(t:number,sign:number)=>number,impact=1)=>{
    const scale=ferry?2.15:length/8
    const run=ferry?25:length*.54
    const power=T.MathUtils.smoothstep(speed,.42,ferry?8.6:4.3)
    mesh.visible=power>.005
    if(!mesh.visible)return
    const stem=ferry?11.45:length*.461
    for(let side=0;side<2;side++){
      const sign=2*side-1
      const pressure=Math.min(1,power*impact*(.94+sign*.62*lean))
      for(let i=0;i<=n;i++){
        const q=i/n,along=stem-run*q
        const width=entry(q,sign)
        const flow=q*(ferry?5.9:2.45)-t*(ferry?2.05:1.47)+sign*.17
        const crest=width<=0?0:pressure*Math.min(1,16*q)*(1-q)**(ferry?1.15:1.62)
        const strength=crest*(.84+.17*Math.sin(flow*7.71)+.093*Math.cos(flow*15))
        for(let j=0;j<rows;j++){
          const k=side*band+i*rows+j
          // The sheet opens from the stem like a V and thins out to nothing,
          // so neither its front nor its outer side shows as a cut.
          const open=ferry?1:.16+.84*T.MathUtils.smoothstep(q,0,.42)
          const spread=j===0?-.098:open*(j===1?.054:j===2?.2:ferry?.52+.48*q:.43+.45*q)
          const distance=sign*(width+spread*scale*(.5+.65*pressure))
          const u=x+dx*along-dz*distance,v=z+dz*along+dx*distance
          const lift=(j===1?.152:j===2?.092:0)*strength*scale
          p.setXYZ(k,u,surface(u,v)+lift+(ferry?.081:.024),v)
          uv.setXY(k,j===0?0:j===1?.36:j===2?.63:1,ferry?flow:.36*flow)
          const opacity=Math.min(1,(j===1?2.31:j===2?1.35:ferry?.44:0)*strength)
          c.setXYZW(k,j===2?.71:.94,.98,1,opacity)
        }
      }
    }
    for(let i=0;i<drops;i++){
      const a=seeds[i],side=i%2,sign=2*side-1
      const k=side*band+a.slot*rows+1
      const v0=(.86+1.05*a.load)*Math.sqrt(scale)*(.38+.62*power)
      const age=(t*(4.905/v0)+a.phase)%1
      const dt=age*v0/4.905,travel=dt*speed*(.39+.42*a.offset)
      const outward=sign*dt*(.74+v0*.58+a.tilt*.34)
      const px=p.getX(k)-travel*dx-outward*dz,pz=p.getZ(k)-travel*dz+outward*dx
      const py=p.getY(k)+dt*(v0-4.905*dt)
      const r=scale*(.004+.012*a.length)*(.65+.51*power)
      const j=start+3*i
      // A drop in flight reads as a short streak: a narrow head that fades
      // to nothing along its own path, never a flat chip on the waterline.
      const along=speed*(.39+.42*a.offset),across=sign*(.74+v0*.58+a.tilt*.34)
      const vx=-along*dx-across*dz,vy=v0-9.81*dt,vz=-along*dz+across*dx
      const flat=Math.hypot(vx,vz)||1,tail=r*3.4/Math.hypot(flat,vy),w=r*.42/flat
      p.setXYZ(j,px-vx*tail,py-vy*tail,pz-vz*tail)
      p.setXYZ(j+1,px-vz*w,py,pz+vx*w)
      p.setXYZ(j+2,px+vz*w,py,pz-vx*w)
      const alpha=.8*c.getW(k)*Math.min(1,age*6,(1-age)*3.2)
      c.setXYZW(j,.91,.98,1,0)
      c.setXYZW(j+1,.91,.98,1,alpha)
      c.setXYZW(j+2,.91,.98,1,alpha)
    }
    uv.needsUpdate=p.needsUpdate=c.needsUpdate=true
  }
}
