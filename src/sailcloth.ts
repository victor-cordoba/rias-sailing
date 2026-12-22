import * as T from 'three/webgpu'

// UVs run along the chord, so vertical seams converge towards the head.
// Draw the panel layout once. Camber, seams and corner patches then move
// with the same mesh and share a single draw call per sail.
export function sailcloth(jib:boolean){
  const canvas=document.createElement('canvas')
  const w=canvas.width=512,h=canvas.height=1024,c=canvas.getContext('2d')!
  const shade=c.createLinearGradient(0,0,w,0)
  shade.addColorStop(0,'#dad8cb')
  shade.addColorStop(.12,'#f6f5ee')
  shade.addColorStop(.46,'#fffef8')
  shade.addColorStop(.95,'#efeee6')
  shade.addColorStop(1,'#d4d2c7')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  function seam(x:number,y:number,u:number,v:number,color:string,width:number){
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  // Broad seam allowances, then narrow double rows of stitching.
  for(let row=1;row<11;row++){
    const y=h*row/11,d=(jib?18:-9)*row/11
    seam(0,y,w,y+d,'#a69e822e',6)
    for(const edge of [-2,2])seam(0,y+edge,w,y+d+edge,'#7e7f724a',1)
  }
  for(const i of [1,2,3]){
    const x=w*i/4
    seam(x,0,x,h,'#8d90871e',1.5)
  }
  // Reinforcing layers around tack, clew and head.
  for(const x of [0,w]){
    for(const r of [108,77,48]){
      c.beginPath()
      c.ellipse(x,h,r,.5*r,0,0,Math.PI*2)
      c.fillStyle='#afb4ab52'
      c.fill()
      c.strokeStyle='#a2a49d'
      c.lineWidth=1.3
      c.stroke()
    }
    for(let j=1;j<5;j++){
      const a=j*Math.PI/10
      seam(x,h,x+(x?-1:1)*111*Math.cos(a),h-62*Math.sin(a),'#fffefa',2)
    }
  }
  c.fillStyle='#cdcfc6'
  c.fillRect(0,0,w,37)
  c.fillRect(0,0,8,h)
  c.fillRect(w-9,0,9,h)
  c.fillRect(0,h-6,w,6)
  // Draft stripes and batten pockets. Dark leech tabs break up the edge.
  for(const v of [.23,.48,.73]){
    const y=(1-v)*h
    seam(3,y,w-5,y,'#41555b',4.8)
    if(!jib){
      const reach=v>.6?4:w*.56
      seam(reach,y-9,w,y-9,'#c4c3b6',8)
      seam(reach,y-10,w,y-10,'#f9f8f2',4)
      seam(w-23,y-9,w,y-9,'#456373',9)
    }
    seam(46,y-22,85,y-19,'#9d4637',3)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
