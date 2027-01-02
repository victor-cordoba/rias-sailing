import * as T from 'three/webgpu'
import {texture,vec3,mix} from 'three/tsl'
import {skyShare} from './daylight.ts'
import type {deckBatch} from './deck.ts'
import {knot,rad,wrap,type State} from './sim.ts'

type Point=[number,number,number]
type Batch=ReturnType<typeof deckBatch>
type Course=Pick<State,'heading'|'speed'>
const steel=0xbecad1,carbon=0x131a20,alloy=0x63707b
const z=3.54,dial=1.922,screenY=1.904,screenZ=3.644,tilt=1.03
const up=Math.sin(tilt),aft=Math.cos(tilt)

// The head of the pedestal is below eye level. Pitch the face, rather than
// the whole pedestal, so the helmsman can read it over the top of the rim.
function bezel(x:number,w:number,h:number,r:number,depth:number):Point[]{
  return Array.from({length:16},(_,i)=>{
    const k=Math.floor(i/4),a=(k+(i%4)/3)*Math.PI/2
    const u=(k===0||k===3?1:-1)*(w/2-r)+r*Math.cos(a)
    const v=(k<2?-1:1)*(h/2-r)-r*Math.sin(a)
    return [x+u,screenY+v*aft+depth*up,screenZ-v*up+depth*aft]
  })
}

// Add the fixed hardware to the two existing PBR batches.
export function binnacle(deck:Batch,metal:Batch,x:number){
  deck.panel(x,1.817,3.608,.248,.043,.137,.021,carbon,'aft')
  for(const offset of [-.1,-.06,-.02,.02,.06,.1])
    deck.panel(x+offset,1.806,3.65,.024,.004,.013,.004,0x424c54,'aft')
  deck.loft([bezel(x,0,0,0,-.047),bezel(x,.248,.078,.012,-.047),bezel(x,.258,.088,.014,-.022),
    bezel(x,.258,.088,.014,-.008),bezel(x,.255,.085,.013,-.005)],carbon)
  metal.loft([bezel(x,.255,.085,.013,-.005),bezel(x,.254,.084,.012,-.003),
    bezel(x,.250,.080,.010,-.002)],alloy)
  deck.loft([bezel(x,.250,.080,.010,-.002),bezel(x,.246,.076,.009,.001),
    bezel(x,.241,.071,.007,.002),bezel(x,.230,.058,.002,.002),
    bezel(x,.228,.056,.001,-.001)],carbon)
  // Socket collars and the two slotted fasteners of each foot.
  for(const k of [-1,1]){
    const u=x+k*.102
    deck.disc(u,1.871,3.531,.024,.003,carbon)
    metal.disc(u,1.874,3.531,.023,.005,steel)
    metal.disc(u,1.879,3.531,.014,.008,alloy)
    metal.disc(u,1.966,3.531,.0128,.011,steel)
    for(const delta of [-.018,.018])metal.screw(u,1.879,3.531+delta,.0034)
  }
  metal.disc(x,1.87,z,.067,.009,alloy)
  deck.disc(x,1.879,z,.061,.035,carbon)
  const collar=(r:number,height:number):Point[]=>Array.from({length:48},(_,i)=>{
    const a=i*Math.PI/24
    return [x+r*Math.cos(a),height,z+r*Math.sin(a)]
  })
  metal.loft([collar(.060,1.908),collar(.063,1.910),collar(.063,1.919),
    collar(.061,1.924),collar(.058,1.925),collar(.054,1.925),collar(.052,1.917)],steel)
  for(let i=0;i<4;i++){
    const a=(.25+i*.5)*Math.PI
    metal.screw(x+.058*Math.sin(a),1.925,z+.058*Math.cos(a),.0026)
  }
  // The lubber's line is fixed to the housing. The card turns under it.
  deck.box(x,1.927,z-.057,.011,.006,.010,carbon)
  deck.solid(new T.ConeGeometry(.004,.016,3).rotateX(Math.PI/2),x,1.931,z-.051,1,1,1,0xff5c25)
}

function face(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const c=canvas.getContext('2d')!
  c.fillStyle='#07101b'
  c.fillRect(0,0,w,h)
  c.textAlign='center'
  c.textBaseline='middle'
  paint(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Opaque, curved face. A specular highlight moves across the markings
// without a second transparent shell or any framebuffer refraction.
function compass(){
  const map=face(384,384,c=>{
    c.translate(192,192)
    for(let bearing=0;bearing<360;bearing+=5){
      c.fillStyle=bearing===0?'#ff593c':'#fffae4'
      const major=bearing%30===0
      c.fillRect(major?-3:-1.5,-191,major?6:3,major?26:bearing%10===0?17:10)
      if(major){
        const point='NESW'[bearing/90]
        c.font=point?'bold 50px sans-serif':'bold 26px sans-serif'
        c.fillText(point??String(bearing),0,-136)
        if(point){
          c.beginPath()
          c.moveTo(0,-100)
          c.lineTo(10,-18)
          c.lineTo(-10,-18)
          c.fill()
        }
      }
      c.rotate(5*rad)
    }
    c.beginPath()
    c.arc(0,0,13,0,2*Math.PI)
    c.fill()
  })
  const shape=new T.RingGeometry(0,.053,48,4).rotateX(-Math.PI/2)
  const p=shape.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,.009*(1-(p.getX(i)**2+p.getZ(i)**2)/.053**2))
  shape.computeVertexNormals()
  const glass=new T.MeshStandardNodeMaterial({map,roughness:.19})
  glass.emissiveNode=texture(map).rgb.mul(vec3(.28,.078,.024)).mul(skyShare.oneMinus())
  const mesh=new T.InstancedMesh(shape,glass,2)
  mesh.name='Oceanis · Rosas de rumbo'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

// The atlas never changes. Only the texture coordinates of these
// quads are rewritten on a change of degree or tenth of a knot.
const glyphs=['0','1','2','3','4','5','6','7','8','9','−','.','°','kn','│',' ']
function readout(){
  const map=face(1024,128,c=>{
    glyphs.forEach((glyph,i)=>{
      c.fillStyle=i===14?'#2b5b71':i===13?'#b0e5f8':'#fff9e8'
      c.font=i===13?'bold 50px sans-serif':'bold 103px sans-serif'
      if(glyph==='.'){
        c.beginPath()
        c.ellipse(i*64+32,96,19,9,0,0,2*Math.PI)
        c.fill()
      }else c.fillText(glyph,i*64+32,i===13?75:69,60)
    })
  })
  const glass=new T.MeshStandardNodeMaterial({color:0x060d15,roughness:.33})
  const light=mix(vec3(.14,.046,.018),vec3(.81,.92,.96),skyShare)
  glass.emissiveNode=texture(map).rgb.mul(light)
  const geometry=new T.BufferGeometry()
  const edges=[-116,-108,-82,-56,-30,-12,-4,8,26,50,61,85,109,116]
  const points:number[]=[],indices:number[]=[]
  for(let i=0;i<edges.length-1;i++){
    const a=edges[i]*.001,b=edges[i+1]*.001,k=i*4
    points.push(a,-.031,0,b,-.031,0,b,.031,0,a,.031,0)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const uv=new T.BufferAttribute(new Float32Array(points.length*2/3),2).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('uv',uv)
  const mesh=new T.InstancedMesh(geometry,glass,2)
  mesh.name='Oceanis · Rumbo y velocidad'
  const pose=new T.Matrix4().makeRotationX(-tilt)
  for(const i of [0,1])mesh.setMatrixAt(i,pose.setPosition(i? .99:-.99,screenY,screenZ))
  function show(heading:number,tenths:number){
    const course=String(heading).padStart(3,'0'),speed=Math.abs(tenths)
    const digits=String(Math.floor(speed/10)).padStart(2,' ')
    const sign=tenths<0?'−':' '
    const text=[' ',...course,'°','│',speed>=100?sign:' ',speed>=100?digits[0]:sign,digits[1],
      '.',String(speed%10),'kn',' ']
    text.forEach((s,i)=>{
      const start=glyphs.indexOf(s)/16,a=start+.002,b=start+.0605
      uv.setXY(4*i,a,0).setXY(4*i+1,b,0).setXY(4*i+2,b,1).setXY(4*i+3,a,1)
    })
    uv.needsUpdate=true
  }
  return {mesh,show}
}

export function instruments(boat:T.Group){
  const cards=compass(),display=readout(),pose=new T.Matrix4()
  boat.add(cards,display.mesh)
  let angle=NaN,hdg=NaN,log=NaN
  function update({heading,speed}:Course){
    if(heading!==angle){
      angle=heading
      pose.makeRotationY(angle*rad)
      cards.setMatrixAt(0,pose.setPosition(-.99,dial,z))
      cards.setMatrixAt(1,pose.setPosition(.99,dial,z))
      cards.instanceMatrix.needsUpdate=true
    }
    const h=wrap(Math.round(heading)),s=Math.round(speed*10/knot)
    if(h!==hdg||s!==log){
      hdg=h
      log=s
      display.show(h,s)
    }
  }
  update({heading:0,speed:0})
  return update
}
