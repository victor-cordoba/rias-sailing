import * as T from 'three/webgpu'

// Sawn teak underfoot. Draw once in the plank frame, retaining the same
// UVs for the grain, the plugs and the fine relief of the caulking.
export function cockpitSole(boat:T.Group,tiller:T.Group){
  const canvas=document.createElement('canvas'),w=canvas.width=512,h=canvas.height=1024
  const c=canvas.getContext('2d')!
  let seed=12730
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  c.fillStyle='#3a302a'
  c.fillRect(0,0,w,h)
  function plank(x:number,y:number,width:number,length:number){
    c.save()
    c.beginPath()
    c.roundRect(x+1,y+1,width-2,length-2,1.8)
    c.clip()
    const tone=40+random()*11
    c.fillStyle='hsl('+(26+random()*5)+' 34% '+tone+'%)'
    c.fillRect(x,y,width,length)
    const phase=random()*6,warp=1+random()*2
    for(let j=0;j<90;j++){
      const u=x-3+random()*(width+6),v=y+random()*length
      const span=length*(.15+.98*random())
      c.strokeStyle=random()>.47?'#49271224':'#fadaaf26'
      c.lineWidth=.33+random()*1.8
      c.beginPath()
      for(let k=-12;k<=12;k++){
        const py=v+k*span/24
        c.lineTo(u+warp*Math.sin(py*.014+phase)+.57*Math.sin(py*.044+u*.04),py)
      }
      c.stroke()
    }
    c.strokeStyle='#eed5a86b'
    c.lineWidth=1
    c.strokeRect(x+1.5,y+1.5,width-3,length-3)
    for(const v of [y+15,y+length-15]){
      c.beginPath();c.arc(x+width/2,v,2.8,0,2*Math.PI)
      c.fillStyle='#623b2161';c.fill();c.strokeStyle='#5538228a';c.stroke()
    }
    c.restore()
  }
  for(let i=0;i<14;i++){
    const joint=[238,619,846,451,714][i%5]
    if(i%3===0)plank(i*w/14,0,w/14,h)
    else{
      plank(i*w/14,0,w/14,joint)
      plank(i*w/14,joint,w/14,h-joint)
    }
  }
  // Contact under coamings, traveller and companionway.
  for(const [x,y,u,v] of [[0,0,44,0],[w,0,w-44,0],[0,0,0,81],[0,h,0,h-47]]){
    const edge=c.createLinearGradient(x,y,u,v)
    edge.addColorStop(0,'#271e18b2');edge.addColorStop(1,'#271e1800')
    c.fillStyle=edge;c.fillRect(0,0,w,h)
  }
  const track=c.createLinearGradient(0,275,0,355)
  track.addColorStop(0,'#170e0b00');track.addColorStop(.52,'#170e0b92');track.addColorStop(1,'#170e0b00')
  c.fillStyle=track;c.fillRect(0,275,w,80)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const wood=new T.Mesh(new T.PlaneGeometry(1.204,2.42),
    new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0024,roughness:.63}))
  wood.rotation.x=-Math.PI/2
  wood.position.set(0,.741,1.61)
  boat.add(wood)

  // Soft contact beneath the tiller follows its real pivot. This is
  // local ambient darkening, independent of sunlight and wind direction.
  const shade=document.createElement('canvas')
  shade.width=64;shade.height=128
  const ctx=shade.getContext('2d')!
  const falloff=ctx.createLinearGradient(0,0,64,0)
  for(const [t,a] of [[0,0],[.25,.19],[.5,.43],[.75,.19],[1,0]])
    falloff.addColorStop(t,'rgba(27,16,11,'+a+')')
  ctx.fillStyle=falloff;ctx.fillRect(0,0,64,128)
  ctx.globalCompositeOperation='destination-in'
  const tail=ctx.createLinearGradient(0,0,0,128)
  tail.addColorStop(0,'transparent');tail.addColorStop(.16,'#ffffff77')
  tail.addColorStop(.85,'#fff');tail.addColorStop(1,'transparent')
  ctx.fillStyle=tail;ctx.fillRect(0,0,64,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(.22,1.38),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(0,.742-tiller.position.y,-.82)
  tiller.add(shadow)
}
