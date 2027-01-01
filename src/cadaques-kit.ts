import * as T from 'three/webgpu'
import {attribute,float,floor,fract,fwidth,max,mix,positionWorld,sin,smoothstep,step,texture,uniform,uv,vec2,vec3} from 'three/tsl'
import {landTile} from './land-cover.ts'
import {masonry} from './quay-finish.ts'
import {nightfall,skyShare} from './daylight.ts'

// Walls, tiles and openings of the houses of Cadaqués and Portlligat: one
// material and one mesh for a whole quarter. What a face is made of travels
// in the alpha of its tint.
export const made={paving:0,tile:1,stone:2,rail:3,arch:4,shutters:5,window:6,leaf:7,glazed:8,plaster:9} as const
export type Made=typeof made[keyof typeof made]
export type P3=[number,number,number]
export type P2=[number,number]
const ink=new T.Color()

export class Kit{
  pos:number[]=[];nor:number[]=[];st:number[]=[];tint:number[]=[]
  /** Walls and roofs, drawn at any distance. */
  base:number[]=[]
  /** Openings, balconies and chimneys, only from near by. */
  fine:number[]=[]
  /** A flat face seen from the side of `n`, whatever the turn of its points. */
  face(p:P3[],n:P3,colour:number,kind:Made,uvs:P2[],detail=false){
    const first=this.pos.length/3,l=Math.hypot(...n)||1
    ink.setHex(colour)
    p.forEach((q,i)=>{
      this.pos.push(...q);this.nor.push(n[0]/l,n[1]/l,n[2]/l);this.st.push(...uvs[i])
      this.tint.push(Math.round(ink.r*255),Math.round(ink.g*255),Math.round(ink.b*255),Math.round(kind*25.5))
    })
    const flat=p.length===3?[[0,1,2]]:p.length===4?[[0,1,2],[0,2,3]]:T.ShapeUtils.triangulateShape(this.plane(p,n),[])
    const list=detail?this.fine:this.base
    for(const [a,b,c] of flat){
      const u=p[a],v=p[b],w=p[c]
      const x=(v[1]-u[1])*(w[2]-u[2])-(v[2]-u[2])*(w[1]-u[1]),y=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]),z=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])
      if(x*n[0]+y*n[1]+z*n[2]>0)list.push(first+a,first+b,first+c)
      else list.push(first+a,first+c,first+b)
    }
  }
  private plane(p:P3[],n:P3){
    const k=Math.abs(n[1])>.4?1:Math.abs(n[0])>Math.abs(n[2])?0:2
    return p.map(q=>k===1?new T.Vector2(q[0],q[2]):k===0?new T.Vector2(q[2],q[1]):new T.Vector2(q[0],q[1]))
  }
  /** Upright box: centre of its foot, half sizes and direction of its width. */
  box(x:number,y:number,z:number,w:number,h:number,d:number,dx:number,dz:number,colour:number,kind:Made,detail=false,roof=colour,top:Made=kind){
    const at=(u:number,v:number,t:number):P3=>[x+dx*u-dz*v,y+t,z+dz*u+dx*v]
    for(const [u,v,n] of [[w,d,[-dz,0,dx]],[-w,-d,[dz,0,-dx]]] as [number,number,P3][])
      this.face([at(-u,v,0),at(u,v,0),at(u,v,h),at(-u,v,h)],n,colour,kind,[[0,0],[2*w,0],[2*w,h],[0,h]],detail)
    for(const [u,n] of [[w,[dx,0,dz]],[-w,[-dx,0,-dz]]] as [number,P3][])
      this.face([at(u,-d,0),at(u,d,0),at(u,d,h),at(u,-d,h)],n,colour,kind,[[0,0],[2*d,0],[2*d,h],[0,h]],detail)
    this.face([at(-w,-d,h),at(w,-d,h),at(w,d,h),at(-w,d,h)],[0,1,0],roof,top,[[0,0],[2*w,0],[2*w,2*d],[0,2*d]],detail)
  }
  /** Ring of points at several heights, closed by its own top. */
  drum(x:number,z:number,rings:[radius:number,y:number][],sides:number,turn:number,colour:number,kind:Made,sy=1){
    for(let k=1;k<rings.length;k++){
      const [r0,y0]=rings[k-1],[r1,y1]=rings[k],slope=Math.hypot(y1-y0,r0-r1)||1
      for(let i=0;i<sides;i++){
        const a=turn+2*Math.PI*i/sides,b=turn+2*Math.PI*(i+1)/sides,m=(a+b)/2
        const at=(r:number,y:number,t:number):P3=>[x+r*Math.cos(t),y,z+r*sy*Math.sin(t)]
        this.face([at(r0,y0,a),at(r0,y0,b),at(r1,y1,b),at(r1,y1,a)],[Math.cos(m)*(y1-y0),r0-r1,Math.sin(m)*(y1-y0)],colour,kind,
          [[i*r0*6.28/sides,y0],[(i+1)*r0*6.28/sides,y0],[(i+1)*r0*6.28/sides,y0+slope],[i*r0*6.28/sides,y0+slope]])
      }
    }
  }
  /** Something flat on a wall: where its foot is, half width and height. */
  opening(x:number,y:number,z:number,n:P2,w:number,h:number,colour:number,kind:Made,out=.04,detail=true){
    const dx=-n[1],dz=n[0],X=x+n[0]*out,Z=z+n[1]*out,a=Math.floor(Math.abs(Math.sin(x*7.1+z*3.3+y)*4375))%64
    this.face([[X-dx*w,y,Z-dz*w],[X+dx*w,y,Z+dz*w],[X+dx*w,y+h,Z+dz*w],[X-dx*w,y+h,Z-dz*w]],[n[0],0,n[1]],colour,kind,
      [[2*a+.002,.002],[2*a+.998,.002],[2*a+.998,.998],[2*a+.002,.998]],detail)
  }
  /** Round dark opening with its stone ring. */
  oculus(x:number,y:number,z:number,n:P2,r:number,ring:number,glass:number){
    for(const [s,c,o,k] of [[r*1.18,ring,.05,made.plaster],[r,glass,.09,made.paving]] as [number,number,number,Made][]){
      const p:P3[]=Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return [x+n[0]*o-n[1]*s*Math.cos(a),y+s*Math.sin(a),z+n[1]*o+n[0]*s*Math.cos(a)]})
      this.face(p,[n[0],0,n[1]],c,k,p.map(q=>[q[0],q[1]]))
    }
  }
  mesh(material:T.Material){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.st,2))
    g.setAttribute('tint',new T.BufferAttribute(new Uint8Array(this.tint),4,true))
    g.setIndex(this.base.concat(this.fine))
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    return mesh
  }
}

export function kitMaterial(sky:T.Color){
  const material=new T.MeshStandardNodeMaterial({roughness:.9})
  const tint=attribute('tint','vec4'),at=uv(),id=tint.a.mul(10),p=positionWorld
  const is=(k:number)=>step(float(id).sub(k).abs(),.5)
  type Value=ReturnType<typeof float>
  const soft=fwidth(at).add(.001),u=fract(at.x),v=at.y
  const rise=(e:number,x:Value,s:Value)=>smoothstep(float(e).sub(s),float(e).add(s),x)
  const bar=(a:number,b:number,x:Value,s:Value)=>rise(a,x,s).mul(rise(b,x,s).oneMinus())
  const seed=fract(sin(floor(at.x).mul(12.98)).mul(4375.5)),near=smoothstep(.15,.6,soft.x.max(soft.y)).oneMinus()
  const stain=texture(landTile('roca'),vec2(p.x.add(p.z),p.y.mul(.7)).div(17)).b
  // Lime wash, renewed each spring: bright, hardly any weathering.
  const lime=tint.rgb.mul(stain.mul(.20).add(.89))
  const block=texture(masonry(),vec2(at.x.div(7),at.y.div(3.6))).r
  const stone=tint.rgb.mul(block.mul(1.5).add(.35)).mul(stain.mul(.7).add(.62))
  const course=sin(at.x.mul(28)).mul(.5).add(.5),rows=smoothstep(.03,.14,fwidth(at.x)).oneMinus()
  const moss=texture(landTile('monte'),p.xz.div(23)).b
  const clay=tint.rgb.mul(mix(.96,course.mul(.62).add(.66),rows)).mul(moss.mul(.55).add(.70))
  const paving=tint.rgb.mul(stain.mul(.45).add(.76))
  const glass=vec3(uniform(sky)).mul(.07).add(vec3(.018,.022,.027))
  // The lintel throws a shadow on every opening, set back in a thick wall.
  const shade=mix(1,.35,rise(.90,v,soft.y)).mul(mix(1,.72,rise(.91,u,soft.x)))
  const slats=(x:Value)=>mix(.84,sin(x.mul(95)).mul(.16).add(.84),smoothstep(.02,.06,soft.y).oneMinus())
  const sash=(x:Value,s:Value)=>max(max(bar(.08,.92,x,s).oneMinus(),bar(.465,.535,x,s)),max(bar(.05,.95,v,soft.y).oneMinus(),bar(.64,.68,v,soft.y)))
  const wood=tint.rgb.mul(slats(v))
  const window=mix(glass,tint.rgb,sash(u,soft.x)).mul(shade)
  const inner=u.sub(.25).mul(2),open=bar(.25,.75,u,soft.x)
  const shutters=mix(wood.mul(bar(.02,.98,u,soft.x).mul(.35).add(.65)),mix(glass,vec3(.72,.71,.68),sash(inner,soft.x.mul(2))).mul(mix(1,.35,rise(.90,v,soft.y))),open)
  const leaf=wood.mul(bar(.485,.515,u,soft.x).mul(.5).oneMinus()).mul(shade)
  const third=fract(u.mul(3)),glazed=mix(glass.mul(1.3),tint.rgb,max(bar(.05,.95,third,soft.x.mul(3)).oneMinus(),bar(.04,.95,v,soft.y).oneMinus())).mul(shade)
  // Arcades: a round head over two straight jambs, dark inside.
  const ax=u.sub(.5).abs().mul(2.35),ay=v.sub(.52).max(0).mul(2.35)
  const arch=smoothstep(float(1).sub(soft.x.mul(2.4)),float(1).add(soft.x.mul(2.4)),ax.mul(ax).add(ay.mul(ay)).sqrt()).oneMinus()
  const arcade=mix(lime,tint.rgb.mul(mix(.10,.035,v)),arch)
  const wire=fract(at.x.mul(8)),bars=mix(.42,bar(.30,.70,wire,fwidth(at.x).mul(8)),smoothstep(.02,.06,fwidth(at.x)).oneMinus()).max(rise(.90,v,soft.y)).max(rise(.08,v,soft.y).oneMinus())
  const rail=mix(vec3(.60,.59,.56),vec3(.035,.04,.045),bars)
  const pane=is(made.window).mul(sash(u,soft.x).oneMinus()).add(is(made.shutters).mul(open).mul(sash(inner,soft.x.mul(2)).oneMinus())).add(is(made.glazed))
  type Tone=ReturnType<typeof vec3>
  const parts:[number,Tone][]=[[made.paving,paving],[made.tile,clay],[made.stone,stone],[made.rail,rail],[made.arch,arcade],[made.shutters,shutters],
    [made.window,window],[made.leaf,leaf],[made.glazed,glazed],[made.plaster,lime]] as unknown as [number,Tone][]
  let colour=vec3(0) as unknown as Tone
  for(const [k,c] of parts)colour=colour.add(vec3(c).mul(is(k))) as unknown as Tone
  material.colorNode=colour
  material.roughnessNode=mix(float(.92),float(.2),pane.mul(near))
  const lit=seed.mul(7).fract(),bulb=mix(vec3(1,.55,.22),vec3(1,.8,.52),seed.mul(41).fract()).mul(seed.mul(17).fract().mul(.7).add(.3))
  // Light that streets and the white fronts opposite throw back.
  const bounced=colour.mul(vec3(.38,.32,.235)).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(skyShare)
  material.emissiveNode=bulb.mul(pane).mul(step(.62,lit)).add(vec3(1,.6,.28).mul(is(made.arch)).mul(arch).mul(.35)).mul(nightfall).add(bounced)
  material.name='Cal de Cadaqués'
  return material
}

