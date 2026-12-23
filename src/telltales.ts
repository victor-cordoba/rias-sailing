import * as T from 'three/webgpu'
import {sailColumns as columns,sailRows as rows} from './cloth-shape.ts'

const steps=12,span=2*(steps+1)
const smooth=T.MathUtils.smoothstep
type Air={angle:number,speed:number}

// Rows count down from the head. Leave the numbers, logos and the
// transparent window on the sport jib clear. Both faces share one tab.
export const tabs=[[10,5],[18,4],[28,3]] as const

// A trim cue, not a second aerodynamic model. Use the same reference trim
// as the polar, allowing for the narrower sheeting angle of the headsail.
// A positive apparent angle puts starboard (+X) to windward.
export function tellFlow(air:Air,angle:number,jib:boolean,side:number,stop:number){
  const awa=Math.abs(air.angle),tack=Math.sign(air.angle)
  const trim=Math.min(awa*.48,stop)*(jib?.74:1)
  const error=trim+tack*angle
  const drive=smooth(air.speed,.12,2.1)
  const broken=Math.max(1-smooth(awa,3,16),smooth(awa,105,152),
    smooth(side===tack?-error:error,3,12))
  return {drive,flutter:drive*broken}
}

// Three pairs of short strips. Walk the actual triangles AFTER the jib
// clears the guards and the mainsail meets the shrouds. A UV offset alone
// would stretch the yarn with the chord and halve its length near the head.
export function telltales(sail:T.Mesh,jib:boolean,foot:number,stop:number){
  const g=new T.BufferGeometry(),indices:number[]=[]
  const count=2*tabs.length*span
  const points=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Float32Array(3*count),3)
  const length=T.MathUtils.clamp(.088*foot,.18,.29)
  const half=length*.033
  for(let k=0;k<count;k+=span){
    const c=new T.Color(k/span%2?0x008666:0xd52418)
    for(let a=k;a<k+span;a+=2){
      colors.setXYZ(a,c.r,c.g,c.b)
      colors.setXYZ(a+1,c.r*.82,c.g*.82,c.b*.82)
      if(a>k)indices.push(a-2,a-1,a,a,a-1,a+1)
    }
  }
  g.setAttribute('position',points)
  g.setAttribute('color',colors)
  g.setIndex(indices)
  const strips=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84}))
  strips.name=jib?'Catavientos de foque':'Catavientos de mayor'
  sail.add(strips)
  const p=sail.geometry.attributes.position
  const origin=new T.Vector3(),du=new T.Vector3(),dv=new T.Vector3()
  const normal=new T.Vector3(),across=new T.Vector3(),down=new T.Vector3()
  // Local basis of PlaneGeometry's two triangles (diagonal from lower
  // left to upper right). Positive normal always faces starboard.
  function frame(u:number,v:number){
    const x=Math.floor(u),y=Math.floor(v),reverse=u-x+v-y>1
    const a=x+columns*y+(reverse?columns+1:0),d=reverse?-1:1
    origin.fromBufferAttribute(p,a)
    du.fromBufferAttribute(p,a+d).sub(origin).multiplyScalar(d)
    dv.fromBufferAttribute(p,a+d*columns).sub(origin).multiplyScalar(d)
    origin.addScaledVector(du,u-x-(reverse?1:0)).addScaledVector(dv,v-y-(reverse?1:0))
    normal.crossVectors(du,dv).normalize()
    across.copy(du).normalize()
    down.crossVectors(normal,across)
  }
  return function update(air:Air|undefined,angle:number,time:number,capsized:boolean){
    strips.visible=!capsized
    if(capsized)return
    let k=0
    for(const side of [-1,1]){
      const {drive,flutter}=tellFlow(air??{speed:0,angle:0},angle,jib,side,stop)
      for(const [row,col] of tabs){
        let u:number=col,v:number=row
        const phase=time*(10+row*.31)+row*1.7+side*1.12
        for(let j=0;j<=steps;j++){
          frame(u,v)
          const t=j/steps,wave=Math.sin(phase-5*t)
          const lift=.002+drive*t*(.005+.003*wave)+flutter*t*(.045+.023*wave)
          origin.addScaledVector(normal,side*lift)
          const pitch=(1-drive)*Math.PI*.5+drive*(.03+.047*wave)-flutter*(.74+.58*wave+.36*Math.sin(phase*.72-8*t))
          const dx=Math.cos(pitch),dy=Math.sin(pitch)
          const width=half*(1.12-.24*t)
          const twist=drive*width*t*(.22+.44*flutter)*wave
          for(const edge of [-1,1]){
            const h=width*edge
            points.setXYZ(k++,origin.x+(down.x*dx-across.x*dy)*h+normal.x*twist*edge,
              origin.y+(down.y*dx-across.y*dy)*h+normal.y*twist*edge,
              origin.z+(down.z*dx-across.z*dy)*h+normal.z*twist*edge)
          }
          const step=length/steps
          const next=step*dy/dv.dot(down)
          u+=(step*dx-dv.dot(across)*next)/du.length()
          v+=next
        }
      }
    }
    points.needsUpdate=true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
}
