import * as T from 'three/webgpu'
import {attribute,float,mix as mixed} from 'three/tsl'
import {cross,minus,plus,unit,type V} from './crew-frames.ts'
import type {Body} from './crew-body.ts'

// Trapeze harness cut to measure. Every point is dropped on the clothes of
// that person in the bound pose and takes the bone weights of the spot where
// it lands, so the webbing follows the cloth in any posture.
// Lengths in metres; heights are measured from the hip joints.
const black=0x1d2225,edge=0x343d43,web=0x3c464c,thread=0x7d878c,steel=0xb9bfc2
const {sin,cos,PI:pi}=Math

export type Skin=[number,number][] // bone, weight
type Hit={r:number,skin:Skin}
type Spot={p:V,skin:Skin}

export function harnessGeometry({geo,header}:Pick<Body,'geo'|'header'>){
  const {bones,joints:j}=header
  const p=geo.getAttribute('position'),index=geo.getIndex()!
  const bone=geo.getAttribute('skinIndex'),weight=geo.getAttribute('skinWeight')
  // Only the trunk and the thighs of the bound figure, never the arms.
  function cloth(names:string[],near:(i:number)=>boolean){
    const own=new Set(names.map(n=>bones.indexOf(n))),fits=new Uint8Array(p.count)
    for(let i=0;i<p.count;i++){
      let share=0
      for(let c=0;c<4;c++)if(own.has(bone.getComponent(i,c)))share+=weight.getComponent(i,c)
      if(share>.8&&near(i))fits[i]=1
    }
    const list:number[]=[]
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      if(fits[a]&&fits[b]&&fits[c])list.push(a,b,c)
    }
    return list
  }
  const ray=new T.Ray(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),at=new T.Vector3(),bary=new T.Vector3()
  // Outermost layer of cloth in one direction.
  function drop(list:number[],from:V,to:V,limit:number):Hit|undefined{
    ray.origin.fromArray(from)
    ray.direction.fromArray(to)
    let r=0,found=-1
    for(let i=0;i<list.length;i+=3){
      A.fromBufferAttribute(p,list[i]);B.fromBufferAttribute(p,list[i+1]);C.fromBufferAttribute(p,list[i+2])
      if(!ray.intersectTriangle(A,B,C,false,at))continue
      const d=at.distanceTo(ray.origin)
      if(d>r&&d<limit){
        r=d
        found=i
        T.Triangle.getBarycoord(at,A,B,C,bary)
      }
    }
    if(found<0)return
    const sum=new Map<number,number>()
    for(let k=0;k<3;k++)for(let c=0;c<4;c++){
      const w=bary.getComponent(k)*weight.getComponent(list[found+k],c),b=bone.getComponent(list[found+k],c)
      if(w>0)sum.set(b,(sum.get(b)??0)+w)
    }
    return {r,skin:trimmed(sum)}
  }

  const position:number[]=[],colour:number[]=[],polish:number[]=[],weave:number[]=[],faces:number[]=[]
  const skinIndex:number[]=[],skinWeight:number[]=[],tint=new T.Color()
  function vertex(q:V,skin:Skin,c:number,metal=0,u=0,v=0){
    position.push(...q)
    tint.setHex(c)
    colour.push(tint.r,tint.g,tint.b)
    polish.push(metal)
    weave.push(u,v)
    for(let k=0;k<4;k++){
      skinIndex.push(skin[k]?.[0]??0)
      skinWeight.push(skin[k]?.[1]??0)
    }
    return position.length/3-1
  }
  // A panel is a grid of directions. Taking the widest neighbour bridges the
  // folds of the cloth, as stiff padding does, before it is smoothed.
  function panel(columns:number,rows:number,closed:boolean,spot:(u:number,v:number)=>{from:V,to:V},
    list:number[],lift:(u:number,v:number)=>number,limit:number,paint:(u:number,v:number)=>number){
    const grid:(Hit|undefined)[][]=[]
    const rays=Array.from({length:columns},(_,i)=>Array.from({length:rows},(_,k)=>spot(i/(closed?columns:columns-1),k/(rows-1))))
    for(const line of rays)grid.push(line.map(({from,to})=>drop(list,from,to,limit)))
    // Where the ray finds a gap, use the closest direction that has cloth.
    const near=(i:number,k:number)=>{
      for(let d=0;d<columns;d++)for(const e of [d,-d]){
        const hit=grid[closed?(i+e+columns)%columns:Math.max(0,Math.min(columns-1,i+e))][k]
        if(hit)return hit
      }
      throw new Error('Arnés sin ropa debajo')
    }
    const full=grid.map((line,i)=>line.map((_,k)=>near(i,k)))
    const neighbour=(m:number[][],i:number,k:number)=>
      m[closed?(i+columns)%columns:Math.max(0,Math.min(columns-1,i))][Math.max(0,Math.min(rows-1,k))]
    const each=(m:number[][],f:(v:number[])=>number)=>m.map((line,i)=>line.map((_,k)=>
      f([neighbour(m,i,k),neighbour(m,i-1,k),neighbour(m,i+1,k),neighbour(m,i,k-1),neighbour(m,i,k+1)])))
    let r=each(full.map(line=>line.map(h=>h.r)),v=>Math.max(...v))
    for(let i=0;i<5;i++)r=each(r,v=>.3*v[0]+.25*(v[1]+v[2])+.1*(v[3]+v[4]))
    const spots:Spot[][]=[]
    const first=position.length/3,stride=rows+2
    for(let i=0;i<columns;i++){
      spots.push([])
      // The rim turns in towards the body, which gives the padding a thickness.
      for(let k=-1;k<=rows;k++){
        const row=Math.max(0,Math.min(rows-1,k)),{from,to}=rays[i][row],u=i/(closed?columns:columns-1),v=row/(rows-1)
        const q=plus(from,to,r[i][row]+(row===k?lift(u,v):-.012)),{skin}=full[i][row]
        vertex(q,skin,paint(u,v),0,u,v)
        if(row===k)spots[i].push({p:q,skin})
      }
    }
    for(let i=0;i<(closed?columns:columns-1);i++)for(let k=0;k<stride-1;k++){
      const a=first+i*stride+k,b=first+(i+1)%columns*stride+k
      faces.push(a,b,a+1,b,b+1,a+1)
    }
    return spots
  }
  // Rigid fittings: every ring takes the weights it is given.
  function tube(path:V[],r:number,skins:Skin[],c:number,metal:number,flat=1){
    const n=10,first=position.length/3
    path.forEach((q,i)=>{
      const axis=unit(minus(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]))
      const x=unit(cross(Math.abs(axis[1])<.9?[0,1,0]:[1,0,0],axis)),y=cross(axis,x)
      const size=i===0||i===path.length-1?.72*r:r
      for(let k=0;k<n;k++)vertex(plus(plus(q,x,size*flat*cos(2*pi*k/n)),y,size*sin(2*pi*k/n)),skins[i],c,metal)
    })
    for(let i=0;i<path.length-1;i++)for(let k=0;k<n;k++){
      const a=first+i*n+k,b=first+i*n+(k+1)%n
      faces.push(a,b,a+n,b,b+n,a+n)
    }
    for(const [i,sign] of [[0,1],[path.length-1,-1]]){
      const centre=vertex(path[i],skins[i],c,metal)
      for(let k=0;k<n;k++){
        const a=first+i*n+k,b=first+i*n+(k+1)%n
        if(sign>0)faces.push(centre,b,a)
        else faces.push(centre,a,b)
      }
    }
  }

  const pelvis=j.pelvis,trunk=cloth(['pelvis','spine','chest','th1.L','th1.R'],i=>Math.abs(p.getY(i)-pelvis[1]-.09)<.24)
  // Zero is aft, half a turn is the buckle. High behind the kidneys, scooped
  // under the seat and narrow where the thighs fold.
  const heights=(a:number):[number,number]=>{
    const back=.5+.5*cos(a),low=.092-.030*(.5-.5*cos(2*a))-.142*back**1.5
    return [low,.150+.034*back+.052*back**3]
  }
  const around=(a:number,y:number)=>({from:[pelvis[0],pelvis[1]+y,pelvis[2]] as V,to:[sin(a),0,cos(a)] as V})
  // Bound rims, a stitched line inside them and two seams that shape the seat.
  const rim=[0,.045,.075,.1,.2,.32,.45,.58,.7,.8,.9,.925,.955,1]
  const seams=[7,8,64,65]
  panel(72,rim.length,true,(u,v)=>{
    const a=2*pi*u,[low,high]=heights(a)
    return around(a,low+(high-low)*rim[Math.round(v*(rim.length-1))])
  },trunk,(u,v)=>{
    const k=Math.round(v*(rim.length-1)),i=Math.round(u*72)
    return k<2||k>rim.length-3?.012:k===2||k===rim.length-3||seams.includes(i)?.0085:.0115
  },.27,(_,v)=>{
    const k=Math.round(v*(rim.length-1))
    return k<2||k>rim.length-3?edge:k===2||k===rim.length-3?thread:black
  })
  // Load strap from hip to hip through the spreader bar.
  const span=1.92
  const belt=panel(35,3,false,(u,v)=>around(pi+span*(2*u-1),.104+.034*v+.018*Math.abs(2*u-1)),trunk,u=>.017-.012*Math.abs(2*u-1)**6,.27,()=>web)
  // One strap around the top of each thigh keeps the seat down.
  for(const s of ['.L','.R']){
    const hip=j['th1'+s],knee=j['shin'+s],axis=unit(minus(knee,hip))
    const list=cloth(['pelvis','th1'+s,'th2'+s],i=>Math.abs(p.getX(i)-hip[0])<.16)
    const out=unit(plus([Math.sign(hip[0]),0,0],axis,-Math.sign(hip[0])*axis[0])),up=cross(axis,out)
    panel(26,3,true,(u,v)=>{
      const a=2*pi*u
      // The outer side climbs to meet the seat panel.
      const from=plus(hip,axis,.112-.034*cos(a)+.036*v)
      return {from,to:plus([out[0]*cos(a),out[1]*cos(a),out[2]*cos(a)],up,sin(a))}
    },list,()=>.007,.135,()=>web)
  }

  // Stainless spreader bar with its hook, standing off the belly.
  const mid=belt[17][1],ends=[belt[13][1],belt[21][1]]
  const y=pelvis[1]+.115,front=Math.min(mid.p[2],ends[0].p[2],ends[1].p[2])-.012
  const bar=Array.from({length:9},(_,i)=>{
    const t=i/4-1
    return [pelvis[0]+t*.084,y,front+.014*t*t] as V
  })
  tube(bar,.0075,bar.map(()=>mid.skin),steel,1)
  for(const [i,q] of [bar[0],bar[8]].entries()){
    const end=i?bar[8]:bar[0],other=belt[Math.abs(ends[0].p[0]-end[0])<Math.abs(ends[1].p[0]-end[0])?12:22][1]
    tube([[q[0],y-.026,q[2]],[q[0],y,q[2]-.001],[q[0],y+.026,q[2]]],.0065,[mid.skin,mid.skin,mid.skin],steel,1)
    tube([q,plus(other.p,[0,0,-.004])],.011,[mid.skin,other.skin],black,0,.42)
  }
  const plate=[[0,-.022,-.004],[0,-.010,-.017],[0,.004,-.024],[0,.018,-.022],[0,.026,-.014]] as V[]
  tube(plate.map(q=>plus([pelvis[0],y,front],q)),.0058,plate.map(()=>mid.skin),steel,1)

  const fit=new T.BufferGeometry()
  fit.setAttribute('position',new T.Float32BufferAttribute(position,3))
  fit.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  fit.setAttribute('polish',new T.Float32BufferAttribute(polish,1))
  fit.setAttribute('uv',new T.Float32BufferAttribute(weave,2))
  fit.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4))
  fit.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeight,4))
  fit.setIndex(faces)
  fit.computeVertexNormals()
  fit.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,2.2),4.6)
  return fit
}

function trimmed(sum:Map<number,number>):Skin{
  const top=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4),all=top.reduce((n,e)=>n+e[1],0)
  return top.map(([b,w])=>[b,w/all])
}

let finish:T.MeshStandardNodeMaterial|undefined
function material(){
  if(finish)return finish
  finish=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.DoubleSide})
  finish.name='Cat 16 · Arnés'
  const metal=attribute('polish','float') as unknown as ReturnType<typeof float>
  finish.metalnessNode=metal
  finish.roughnessNode=mixed(float(.82),float(.24),metal)
  return finish
}

export function harnessFor(body:Pick<Body,'geo'|'header'>,skeleton:T.Skeleton){
  const mesh=new T.SkinnedMesh(harnessGeometry(body),material())
  mesh.name='Cat 16 · Arnés'
  mesh.bindMode=T.DetachedBindMode
  mesh.bind(skeleton,new T.Matrix4())
  mesh.frustumCulled=false
  mesh.castShadow=true
  return mesh
}
