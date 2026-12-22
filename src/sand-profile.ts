import {centre,sanMartino} from './san-martino.ts'
import {cove,nosaSenora} from './nosa.ts'
import {rodasEdge} from './rodas.ts'
import type {Grid} from './height-field.ts'

function smooth(x:number,a:number,b:number){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
// Use the exact same survey grid and cross-shore guides as the moving
// wash. The weights colour existing triangles, never a second beach mesh.
export function beachWeights(p:Grid){
  const height=(x:number,z:number)=>p.contains(x,z)?Math.max(0,p.sample(x,z)):0
  const line=nosaSenora(height).line
  const south=sanMartino(height).edges
  const weights=new Float32Array(p.surface.length)
  for(let j=0;j<p.rows;j++){
    const z=p.z0+j*p.step
    if(z<2010||z>4890)continue
    const rodas=z<2810?rodasEdge(height,z):0
    for(let i=0;i<p.width;i++){
      const x=p.x0+i*p.step,k=j*p.width+i,y=p.surface[k]
      if(y>6)continue
      const cover=(land:number,from:number,to:number,h1:number,h2:number)=>
        smooth(land,-12,-5)*(1-smooth(land,from,to))*(1-smooth(y,h1,h2))
      if(rodas){
        weights[k]=smooth(Math.min(z-2010,2810-z),0,64)*cover(rodas-x,32,51.2,3,6)
      }else if(z<3200&&x>=cove.left&&x<=cove.right){
        const q=(x-cove.left)/cove.step
        const a=line[Math.floor(q)],b=line[Math.ceil(q)]
        const f=q-Math.floor(q)
        weights[k]=(a.fade+(b.fade-a.fade)*f)*cover(a.z+(b.z-a.z)*f-z,14,22,2,5)
      }else if(z>4400){
        const u=x-centre.x,v=z-centre.z,t=(u+v)*Math.SQRT1_2
        if(Math.abs(t)>=200)continue
        const q=(t+200)/4,a=Math.floor(q)
        const edge=south[a]+(south[a+1]-south[a])*(q-a)
        weights[k]=(1-smooth(Math.abs(t),154,200))*cover(edge-(u-v)*Math.SQRT1_2,19.2,32,2.2,5)
      }
    }
  }
  return weights
}
