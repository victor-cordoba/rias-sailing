import * as T from 'three/webgpu'

// Many small parts of one colour each, gathered in a single draw call.
const tone=new T.Color()
export function solid(){
  const pos:number[]=[],nor:number[]=[],col:number[]=[],uv:number[]=[]
  const pose=new T.Object3D()
  const s={
    add(g:T.BufferGeometry,hex:number,x=0,y=0,z=0,turn=0,sx=1,sy=1,sz=1){
      pose.position.set(x,y,z);pose.rotation.set(0,turn,0);pose.scale.set(sx,sy,sz);pose.updateMatrix()
      const q=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(pose.matrix)
      const p=q.getAttribute('position'),n=q.getAttribute('normal')
      tone.setHex(hex)
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(tone.r,tone.g,tone.b)
        // Metres on the face, whichever way it looks.
        const up=Math.abs(n.getY(i))>.7,east=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
        uv.push(up||!east?p.getX(i):p.getZ(i),up?p.getZ(i):p.getY(i))
      }
      return s
    },
    box(w:number,h:number,d:number,hex:number,x=0,y=0,z=0,turn=0){return s.add(new T.BoxGeometry(w,h,d),hex,x,y,z,turn)},
    geometry(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
      g.setAttribute('color',new T.Float32BufferAttribute(col,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      return g
    }
  }
  return s
}
/** A prism over a plan of [along, across] points, bevelled by `lean` metres
 *  per metre of height at its leading end (+Z of the piece is forward). */
export function house(plan:[number,number][],h:number,lean=0){
  const shape=new T.Shape(plan.map(([u,v])=>new T.Vector2(v,u))),g=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
  const p=g.getAttribute('position')
  const long=Math.max(...plan.map(q=>q[0])),back=Math.min(...plan.map(q=>q[0]))
  for(let i=0;i<p.count;i++){
    const v=p.getX(i),u=p.getY(i),y=p.getZ(i),k=Math.max(0,(u-back)/(long-back))
    p.setXYZ(i,-v,y,u-lean*y*k**3)
  }
  g.computeVertexNormals()
  return g
}
/** Hull of length l and beam b: sheer, flare at the bow and a flat transom.
 *  Forward is +Z; the waterline is y = 0. */
export function hullShell(l:number,b:number,free:number,draught:number,bow=.34,flare=.5){
  const n=22,rows=[-draught,-.05*free,.32*free,.7*free,1*free],pos:number[]=[],idx:number[]=[]
  for(let i=0;i<=n;i++){
    const t=i/n,ahead=Math.max(0,(t-(1-bow))/bow)
    rows.forEach((y,k)=>{
      const v=k/(rows.length-1),sheer=1+.22*ahead**2
      const half=b/2*Math.max(.004,(1-ahead**(1.7+flare*2*v)))*(k?1:.72)
      const rake=(v-.35)*l*.055*ahead
      pos.push(half,y*(k>2?sheer:1),(t-.5)*l+rake)
    })
  }
  const m=rows.length,c=pos.length/3
  for(let i=0;i<c;i++)pos.push(-pos[3*i],pos[3*i+1],pos[3*i+2])
  for(let i=0;i<n;i++)for(let k=0;k<m-1;k++){
    const q=i*m+k
    idx.push(q,q+1,q+m,q+1,q+m+1,q+m,c+q,c+q+m,c+q+1,c+q+1,c+q+m,c+q+m+1)
  }
  // Sides in one smooth skin; transom and deck with their own edges.
  const caps:number[]=[]
  for(let k=0;k<m-1;k++)caps.push(k,c+k,k+1,k+1,c+k,c+k+1)
  for(let i=0;i<n;i++){const q=i*m+m-1;caps.push(q,c+q,q+m,c+q,c+q+m,q+m)}
  const shell=(list:number[])=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(list)
    return g
  }
  const skin=shell(idx);skin.computeVertexNormals()
  const side=skin.toNonIndexed(),cap=shell(caps).toNonIndexed();cap.computeVertexNormals()
  const g=new T.BufferGeometry()
  for(const key of ['position','normal'])g.setAttribute(key,new T.Float32BufferAttribute([...side.getAttribute(key).array,...cap.getAttribute(key).array],3))
  return g
}
