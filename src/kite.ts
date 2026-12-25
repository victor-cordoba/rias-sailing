import * as T from 'three/webgpu'
import {SailMaterial} from './sail-material.ts'
import {cord} from './ropework.ts'
import {raised,sprit as runOut,spritAxis,type Kite} from './kite-trim.ts'
import {aftBlock,kiteWheels,lazySheet,leeSheet,sheetColour} from './kite-sheets.ts'
import {girth,kiteTall,locker,patches,sailOf,seams,selvedges,type Design} from './kite-art.ts'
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
  const {draw,flax}=sailOf(design)
  const paint=(dark:string,patch:string)=>(c:CanvasRenderingContext2D)=>{
    c.lineJoin='round'
    draw(c)
    if(flax)return
    c.globalCompositeOperation='multiply'
    c.fillStyle=patch;patches(c)
    // A sewn seam is two fingers wide. Lit from the front it barely shows.
    c.strokeStyle=dark;c.lineWidth=.016;seams(c)
  }
  // Luff, leech and foot are bound with tape: white on nylon, a tarred
  // bolt rope on flax. Folded over the edge, it lets little light through.
  const bind=(canvas:HTMLCanvasElement,tape:string,blend:GlobalCompositeOperation)=>{
    const c=canvas.getContext('2d')!,size=canvas.width,wide=flax?.07:.05
    c.globalCompositeOperation=blend
    c.fillStyle=tape
    for(let y=0;y<size;y++){
      const w=Math.max(1.5,wide/girth(1-(y+.5)/size)*size)
      c.fillRect(0,y,w,1);c.fillRect(size-w,y,w,1)
    }
    const hem=Math.max(2,wide/kiteTall*size)
    c.fillRect(0,size-hem,size,hem)
    return canvas
  }
  const make=(canvas:HTMLCanvasElement)=>{
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    return map
  }
  // Doubled cloth lets less light through: seams and corners show from behind.
  return {
    map:make(bind(cut(paint('#dcdce0','#f1f1f1'),1024),flax?'#8f7a58':'rgba(250,250,247,.82)',flax?'multiply':'source-over')),
    through:make(bind(cut(paint('#77777c','#c4c4c4'),512),flax?'#6a6a6a':'#8c8c8c','multiply'))
  }
}
// Puckered seams and the creases that run out from the three loaded corners.
function creases(flax:boolean){
  const size=512,sewn=cut(c=>{
    c.fillStyle='#000';c.fillRect(-9,-1,18,12)
    c.strokeStyle='#fff';c.lineWidth=.045
    if(flax)selvedges(c)
    else seams(c)
  },size).getContext('2d')!.getImageData(0,0,size,size).data
  const high=new Float32Array(size*size),corners=[[0,-.2],[-3.05,kiteTall],[3.05,kiteTall]]
  for(let j=0;j<size;j++){
    const y=kiteTall*(j+.5)/size,w=girth(1-y/kiteTall)
    for(let i=0;i<size;i++){
      const x=((i+.5)/size-.5)*w
      let h=.0035*sewn[4*(i+j*size)]/255+.009*noise(x*1.1+7,y*4.6)+.004*noise(x*3.1,y*11)
      // Load runs from the head to the foot and gathers the cloth in long
      // soft streaks. Thin nylon also keeps the crumple of its bag.
      if(!flax)h+=.007*noise(x/w*23+3,y*.33)*Math.min(1,y/1.5)+.0022*noise(x*15+50,y*17)
      // Heavy old cloth never lies quite flat.
      if(flax)h+=.03*noise(x*1.7+20,y*1.2)+.0032*noise(x*21,y*19)
      corners.forEach(([a,b],n)=>{
        const far=Math.hypot(x-a,y-b),turn=Math.atan2(y-b,x-a)
        h+=.021*Math.exp(-far/2.4)*Math.min(1,far*1.4)*noise(turn*13+20*n+40,far*.55)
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
/** Up, in boat axes, and the height of a boat point over the drawn water. */
export type Water={up:Corner,over:(x:number,y:number,z:number)=>number}
const clear=.8,heaped=new Float32Array(columns),lifts=new Float32Array(columns)
// A crew eases the tack line and the sheet when the foot nears the water:
// the whole lower half rides up. Neighbouring columns share the lift, so
// the foot stays a curve and never follows each ripple.
function keepDry(out:Float32Array,{up,over}:Water){
  for(let pass=0;pass<3;pass++){
    let wet=false
    for(let i=0;i<columns;i++){
      let need=0
      for(let j=rows-1;j>rows-14;j-=4){
        const n=3*(i+j*columns),v=1-j/(rows-1),short=clear-over(out[n],out[n+1],out[n+2])
        // Rounded: the lift starts a little before it is needed.
        need=Math.max(need,(short+Math.hypot(short,.12))/2/(1-v)**1.4)
      }
      heaped[i]=need;wet||=need>.03
    }
    if(!wet)return
    for(let i=0;i<columns;i++){
      let sum=0,all=0
      for(let q=-9;q<=9;q++){
        const w=Math.exp(-q*q/30)
        sum+=w*heaped[Math.max(0,Math.min(columns-1,i+q))];all+=w
      }
      lifts[i]=sum/all
    }
    for(let j=0;j<rows;j++){
      const part=(j/(rows-1))**1.4
      for(let i=0;i<columns;i++){
        const n=3*(i+j*columns),lift=part*lifts[i]
        out[n]+=up[0]*lift;out[n+1]+=up[1]*lift;out[n+2]+=up[2]*lift
      }
    }
  }
}
// cos and sin of 7u: the ripple of a puff needs no sine per vertex.
const ripple=Float32Array.from({length:2*columns},(_,n)=>(n%2?Math.sin:Math.cos)(7*(n>>1)/(columns-1)))
/** Vertices for a state. Pure: the same state always gives the same sail. */
export function kiteShape(out:Float32Array,k:Kite,angle:number,time:number,water?:Water){
  const soft=T.MathUtils.smoothstep,sign=Math.sign(k.side)||1,across=soft(Math.abs(k.side),0,1),h=raised(k.hoist),full=k.fill
  const loose=1-full,broad=Math.abs(angle),deep=soft(broad,95,160)
  // While it goes up the cloth is still bunched. It opens at the top.
  const open=mix(.16,.45,h)+.55*full
  // Off the wind the tack line is eased and the foot flies higher.
  const tack:Corner=[.085,deck+.2+.5*full*soft(broad,85,150),stem-reach*runOut(k.hoist)]
  const top:Corner=[mastTop[0],mix(1.35,mastTop[1],h),mastTop[2]]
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
  const slack=loose>.004,sway=.6*Math.sin(1.1*time)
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
    const rise=(1-v)*1.75*open,depth=width*(.29*full+.05)*breath
    const held=Math.min(1,4*(1-v)),fold=curl*soft(v,.18,.5)*(1-soft(v,.78,.98))
    // Cloth that is not spread has to go somewhere: it gathers in deep
    // folds, as deep as the width that the sail has lost.
    // Low on the hoist it is still a bundle too narrow to show them.
    const gather=loose*held*soft(h,.08,.5)*Math.min(girth(v)*Math.sqrt(Math.max(0,1-open*open))/15,.3*width)
    const skirt=Math.max(0,1-v/.1)**2
    const gust=full*belly*.03*(.5+.5*Math.sin(.47*time+1.3))**2,rowSin=Math.sin(5.2*time-2.5*v),rowCos=Math.cos(5.2*time-2.5*v)
    for(let i=0;i<columns;i++){
      const u=i/(columns-1)
      const camber=depth*4*u*(1-u)*(1+.55*(1-2*u))*across
      // Unloaded cloth hangs in pleats and shakes from the luff back.
      const edges=Math.min(1,6*u,5*(1-u))
      // A set sail has none of this: a millimetre of it is not worth the sums.
      let shake=0
      if(slack){
        const wave=Math.sin(19*u+2.2*v+sway)
        const folds=gather*edges*(.78+.22*Math.sin(6.3*u+7.1*v+.9))*(wave+.55*Math.sin(31*u-5.2*v+1.3+.5*Math.sin(.8*time+2*v)))
        shake=loose*open*held*(.2*wave*Math.min(1,6*u)+u*(.32*Math.sin(8.2*time-5.5*u-3.1*v)+.17*Math.sin(14.7*time-9*u+5*v)))+folds
      }
      // Set, only the last hand's breadth of the leech trembles.
      const hem=Math.max(0,(u-.84)/.16)**2
      const buzz=hem&&hem*held*(.045*full+.06*loose)*(Math.sin(23*time-17*v)+.45*Math.sin(34*time-26*v+1))*(.6+.4*Math.sin(2.7*time+5*v))
      // The foot hangs free between its corners and flutters too. A puff
      // now and then sends a soft ripple from the luff to the leech.
      const flutter=skirt&&skirt*4*u*(1-u)*(.04*full+.06*loose)*Math.sin(19*time-13*u)*(.55+.45*Math.sin(3.1*time+4*u))
      const puff=gust*4*u*(1-u)*(rowSin*ripple[2*i]-rowCos*ripple[2*i+1])
      // Before the luff folds in, its edge lifts and shivers.
      const shiver=u<.13&&full?full*(1-u/.13)**2*held*soft(v,.12,.4)*(.02+.05*edge)*Math.sin(17*time-11*v)*(.5+.5*Math.sin(1.9*time+3*v)):0
      const lip=Math.max(0,1-u/.2)**2*fold,off=camber+(shake+buzz+flutter+shiver)*flap+puff*across-.62*lip*open*across
      const along=width*u+.42*lip*open
      const n=3*(i+j*columns)
      out[n]=lx+cx*along+outX*off
      // The foot is cut round and hangs below the line of its corners.
      out[n+1]=ly+rise*u-.35*camber*(1-v)*(1-v)-.2*open*4*u*(1-u)*(1-v)**4
      out[n+2]=lz+cz*along+outZ*off
    }
  }
  if(water)keepDry(out,water)
  const foot=3*(rows-1)*columns,last=foot+3*(columns-1)
  corners.tack=[out[foot],out[foot+1],out[foot+2]]
  corners.clew=[out[last],out[last+1],out[last+2]]
  return corners
}
export const kiteGrid={columns,rows}
/** Where the end of the sprit lies along the boat, bow at -Z. */
export const spritTip=(hoist:number)=>stem-reach*runOut(hoist)

export function spinnaker(group:T.Group){
  const root=new T.Group()
  root.name='Spinnaker'
  group.add(root)
  const cloth=new T.PlaneGeometry(1,1,columns-1,rows-1),pos=cloth.attributes.position as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  const relief:Partial<Record<'flax'|'nylon',T.Texture>>={}
  const material=new SailMaterial({emissiveIntensity:0,color:0xf4f4f4,side:T.DoubleSide})
  let worn=locker.design,sheets=cloths(worn)
  function bend(){
    const flax=!!sailOf(worn).flax
    material.map=sheets.map;material.emissiveMap=sheets.through
    material.normalMap=relief[flax?'flax':'nylon']??=creases(flax)
    material.roughness=flax?.88:.56
    material.translucence=flax?.42:.62
    material.needsUpdate=true
  }
  bend()
  const sail=new T.Mesh(cloth,material)
  sail.name='Paño del spinnaker'
  sail.frustumCulled=false
  const sprit=new T.Mesh(new T.CylinderGeometry(.043,.043,2.1,14),new T.MeshStandardMaterial({color:0x1f323a,roughness:.4,metalness:.1}))
  sprit.name='Botalón'
  sprit.rotation.x=Math.PI/2
  const ropes=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7,1,true),cord(0xffffff,10),64)
  ropes.name='Escotas del spinnaker'
  ropes.frustumCulled=false
  ropes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(sail,sprit,ropes)
  const pose=new T.Object3D(),axis=new T.Vector3(0,1,0),end=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),tint=new T.Color()
  let count=0,sea:Water|undefined
  // A rope through points, in short straight lengths.
  function rope(points:readonly Corner[],colour:number){
    a.fromArray(points[0])
    for(let i=1;i<points.length;i++){
      b.fromArray(points[i])
      // A slack bight stays out of the water too.
      const short=sea&&i<points.length-1?.12-sea.over(b.x,b.y,b.z):0
      if(sea&&short>0)b.addScaledVector(end.fromArray(sea.up),short)
      end.subVectors(b,a)
      const length=end.length()
      pose.position.lerpVectors(a,b,.5)
      pose.quaternion.setFromUnitVectors(axis,end.normalize())
      pose.scale.set(.006,length+.003,.006)
      pose.updateMatrix()
      ropes.setMatrixAt(count,pose.matrix)
      ropes.setColorAt(count++,tint.setHex(colour))
      a.copy(b)
    }
  }
  const hub=new T.Vector3()
  return (k:Kite,angle:number,time:number,water?:Water)=>{
    root.visible=k.hoist>0
    sea=water
    if(!root.visible)return
    if(worn!==locker.design){
      sheets.map.dispose();sheets.through.dispose()
      worn=locker.design;sheets=cloths(worn)
      bend()
    }
    const {tack,top,clew}=kiteShape(pos.array as Float32Array,k,angle,time,water)
    pos.needsUpdate=true
    cloth.computeVertexNormals()
    // The tack may fly off the sprit: the pole does not follow it.
    const tip=spritTip(k.hoist)
    sprit.position.set(spritAxis[0],spritAxis[1],tip+1.05)
    // Below decks until the sprit is out.
    sail.visible=k.hoist>.2
    const lee=Math.sign(k.side)||1
    count=0
    if(sail.visible){
      const foot=Array.from({length:12},(_,i):Corner=>{
        const n=3*((rows-1)*columns+Math.round((columns-1)*(1-i/11)))
        return [pos.array[n],pos.array[n+1],pos.array[n+2]]
      })
      // Each sheet keeps its colour and its side of the boat. In a gybe they
      // change jobs, not places.
      rope(leeSheet(lee,clew,mix(.55,.02,k.fill)),sheetColour(lee))
      rope(lazySheet(-lee,foot),sheetColour(-lee))
      kiteWheels.turn(lee,hub.fromArray(clew).distanceTo(end.fromArray(aftBlock(lee))))
      const [fx,fy,fz]=foot[foot.length-1]
      kiteWheels.turn(-lee,hub.set(fx,fy,fz).distanceTo(end.fromArray(aftBlock(-lee))))
      rope([top,[0,9.75,-.7]],0xe6d9b8)
      rope([[.085,deck+.05,tip],tack],0xc4673f)
    }
    ropes.count=count
    ropes.instanceMatrix.needsUpdate=true
    if(ropes.instanceColor)ropes.instanceColor.needsUpdate=true
  }
}
