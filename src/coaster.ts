import * as T from 'three/webgpu'

// Original 120 m feeder. Stations are nominal game metres from the centre,
// negative Z forward. Preserve both the berth and its collision envelope.
// The flared bow and the narrower waterline belong to separate strakes.
export const feederStations=[
    [-60,.054,8.21,.021],[-58,2.56,7.94,1.06],[-55,5.91,7.55,3.18],
    [-52,8.24,7.23,5.47],[-49,9.9,6.96,7.76],[-46,10.89,6.78,9.52],
    [-43,11.49,6.7,10.79],[-39,11.86,6.7,11.61],[-32,12,6.7,11.95],
    [34,12,6.7,11.94],[44,12,6.76,11.59],[51,11.96,6.86,10.91],
    [56,11.73,6.93,9.22],[58.7,11.22,6.97,7.88],[59.72,10.47,7,7.28],[60,9.88,7,7.1]
] as const
export function feederHull(){
  const stations=feederStations
  const paint=new T.Color(),p:number[]=[],c:number[]=[],indices:number[]=[]
  const point=(x:number,y:number,z:number,tone:number,light=1)=>{
    p.push(x,y,z)
    paint.setHex(tone).multiplyScalar(light)
    c.push(paint.r,paint.g,paint.b)
  }
  const blue=0x263b46,rust=0x8d4032,undercoat=0x4b3029
  for(const side of [-1,1]){
    const base=p.length/3,stride=14
    for(const [z,w,y,b] of stations){
      const profile=[
        [0,-3.4,undercoat],[.78*b,-3.1,undercoat],[.964*b,-1.59,undercoat],
        [b,.07,rust],[b+.038,.79,rust],[b+.048,.84,rust],
        [b+.053,.861,0x2b3234],[b+.06,.955,0x2b3234],
        [b+.065,1,blue],[b+(w-b)*.58,3.74,blue],[w,y-.21,blue],
        [w,y-.06,0x40525a],[w,y,0x667477],[0,y,0x596365]
      ]
      for(const [x,h,color] of profile)point(x*side,h,z,color,.93+.07*Math.cos(z*.17))
    }
    for(let i=0;i<stations.length-1;i++)for(let j=0;j<stride-1;j++){
      const a=base+i*stride+j,b=a+1,d=a+stride,e=d+1
      if(side===1)indices.push(a,b,d,b,e,d)
      else indices.push(a,d,b,b,d,e)
    }
    for(const end of [0,stations.length-1]){
      const top=p.length/3
      const [z,w]=stations[end]
      point(side*w*.41,2.5,z,blue)
      for(let j=0;j<stride;j++){
        const a=3*(base+end*stride+j)
        point(p[a],p[a+1],z,p[a+1]<.9?rust:blue)
      }
      for(let j=0;j<stride;j++){
        const l=top+1+j,r=top+1+(j+1)%stride
        if((side>0)===(end===0))indices.push(top,r,l)
        else indices.push(top,l,r)
      }
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(p,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(c,3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}

// One atlas for all boxes aboard and ashore. Long sides occupy the first
// three quarters, two hinged doors the final quarter.
export function freightPanels(){
  const box=new T.BoxGeometry()
  const uv=box.getAttribute('uv')
  for(let face=0;face<6;face++)for(let j=0;j<4;j++){
    const k=4*face+j,door=face<2
    uv.setX(k,door?.754+uv.getX(k)*.242:.003+uv.getX(k)*.744)
  }
  const w=512,h=96,bytes=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x%384,door=x>=384
    const seam=door?(u%64<4||u%64>60):(u<6||u>377)
    const rim=y<4||y>=92
    const bar=door&&(u%32>=12&&u%32<=15)
    const grain=Math.sin(x*923+y*717)*6+Math.cos(.162*x)*4
    const corrugation=door?Math.cos(y*.74):Math.sin(x*Math.PI/5)
    const value=bar?178:rim||seam?161:213+22*corrugation+grain
    const q=4*(x+y*w)
    bytes[q]=bytes[q+1]=bytes[q+2]=value
    bytes[q+3]=255
  }
  const map=new T.DataTexture(bytes,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return {box,material:new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.048,
    color:new T.Color().setScalar(1.27),roughness:.64,metalness:.09})}
}
