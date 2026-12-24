import * as T from 'three/webgpu'
import plan from './club-plan.json' with {type:'json'}

// Monte Real Club de Yates stands on the old battery of Monterreal: a paved
// platform closed by masonry on every side that meets sand or water, with
// the yard of the travelift one level below it on the north.
type Point=[number,number,number]
export type Mason={
  quad:(a:Point,b:Point,c:Point,d:Point,u:number,v:number,w:number,h:number)=>void
  flag:(turn:number,...corners:Point[])=>void
  battlements:(p:number[],q:number[],yp:number,yq:number,depth:number)=>void
  sentry:(x:number,z:number,y:number)=>void
  height:(x:number,z:number)=>number
}
const level=(name:string)=>name==='wharf'?plan.wharf:plan.floor
const fan=(line:number[][])=>T.ShapeUtils.triangulateShape(line.map(([x,z])=>new T.Vector2(x,z)),[])

export function clubMasonry({quad,flag,battlements,sentry,height}:Mason){
  for(const {line,level:base,rise,thick,batter,merlons} of plan.walls){
    const top=level(base)+rise,n=line.length
    // The outside is on the right of the line as it is listed.
    const out=line.map((p,i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(n-1,i+1)]
      const unit=(u:number[],v:number[])=>{const x=v[0]-u[0],z=v[1]-u[1],l=Math.hypot(x,z)||1;return [-z/l,x/l]}
      const s=i?unit(a,p):unit(p,b),t=i<n-1?unit(p,b):s
      const x=s[0]+t[0],z=s[1]+t[1],l=Math.hypot(x,z)||1,k=1/Math.max(.45,(x*t[0]+z*t[1])/l)
      return [x/l*k,z/l*k]
    })
    let run=0
    for(let i=0;i<n-1;i++){
      const p=line[i],q=line[i+1],span=Math.hypot(q[0]-p[0],q[1]-p[1]),parts=Math.max(1,Math.ceil(span/8))
      const at=(t:number,k:number)=>[p[0]+(q[0]-p[0])*t+(out[i][0]+(out[i+1][0]-out[i][0])*t)*k,p[1]+(q[1]-p[1])*t+(out[i][1]+(out[i+1][1]-out[i][1])*t)*k]
      // The battered face reaches below the sand, the rock or the sea bed.
      const foot=(t:number)=>{
        let reach=0,y=0
        for(let k=0;k<3;k++){const o=at(t,reach);y=Math.min(height(o[0],o[1]),top-2)-1.6;reach=batter*(top-y)}
        return [...at(t,reach),y]
      }
      for(let k=0;k<parts;k++){
        const s=k/parts,t=(k+1)/parts,u=run+span*s,w=span/parts
        const fa=foot(s),fb=foot(t),la=at(s,0),lb=at(t,0),ia=at(s,-thick),ib=at(t,-thick)
        quad([fb[0],fb[2],fb[1]],[fa[0],fa[2],fa[1]],[la[0],top,la[1]],[lb[0],top,lb[1]],u,Math.min(fa[2],fb[2]),w,top-Math.min(fa[2],fb[2]))
        quad([la[0],top,la[1]],[lb[0],top,lb[1]],[ib[0],top,ib[1]],[ia[0],top,ia[1]],u,0,w,thick)
        if(rise>0)quad([ia[0],top-rise,ia[1]],[ib[0],top-rise,ib[1]],[ib[0],top,ib[1]],[ia[0],top,ia[1]],u,top-rise,w,rise)
      }
      if(merlons)battlements(at(0,-thick/2),at(1,-thick/2),top,top,thick)
      run+=span
    }
  }
  // Granite flags of the platform, in the same stone as its walls and laid
  // along the north wall.
  const floor=plan.floor
  for(const [a,b,c] of fan(plan.upper)){
    flag(.675,...[a,b,c].map(i=>[plan.upper[i][0],floor,plan.upper[i][1]] as Point))
  }
  sentry(plan.garita[0],plan.garita[1],floor+.9)
}

// Lawns of the battery and of the north terrace, and the painted concrete
// of the yard, as one small mesh with its colours on the vertices.
export function clubGrounds(){
  const xyz:number[]=[],rgb:number[]=[],tone=new T.Color()
  function lay(line:number[][],y:number,color:number){
    tone.set(color)
    for(const face of fan(line))for(const i of face){xyz.push(line[i][0],y,line[i][1]);rgb.push(tone.r,tone.g,tone.b)}
  }
  for(const lawn of plan.lawns)lay(lawn,plan.floor+.04,0x5d7a3c)
  lay(plan.lower,plan.wharf,0x8a9094)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}))
  mesh.name='Club de yates · suelos'
  return mesh
}
