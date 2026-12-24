import * as T from 'three/webgpu'
import {color,materialOpacity,mix,positionLocal,pow,sin,smoothstep,texture,vec3} from 'three/tsl'

// The name of each sailor on slanted racing bands that slam in from both sides
// and stand still behind them, so a head or a raised hand passes in front.
const paper='#fff6e8',navy='#0d263e',coral=0xd74b26,amber=0xffb139,dark=0x0d263e
const font='900 200px Kanit',px=640,wide=1.62,long=14
export const signTop=2.5,signWidth=wide

// Short words ride at the start of the next one: O CAPITÁN, DO CARALLO.
export function signRows(name:string){
  const rows:string[]=[]
  let lead=''
  for(const word of name.toUpperCase().split(' ')){
    if(word.length<3){lead=word+' ';continue}
    rows.push(lead+word)
    lead=''
  }
  return rows
}
// Undo what the tone curve of the scene takes from flat paint.
const flat=(c:ReturnType<typeof vec3>)=>pow(c,vec3(1.3)).mul(2)
const spring=(t:number)=>t<=0?0:1-Math.exp(-t*7)*Math.cos(t*6)

// One word stretched to its box, with a solid block of shade below.
function lettering(word:string,h:number,ink:string,edge:string){
  const pad=.05,block=.026,canvas=document.createElement('canvas'),pen=canvas.getContext('2d')!
  canvas.width=Math.round(wide*px)
  canvas.height=Math.round(h*px)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  function paint(){
    pen.setTransform(1,0,0,1,0,0)
    pen.clearRect(0,0,canvas.width,canvas.height)
    pen.font=font
    pen.lineJoin='round'
    const m=pen.measureText(word),cap=pen.measureText('H').actualBoundingBoxAscent
    // An accent needs its own room above.
    const hat=/[ÁÉÍÓÚ]/.test(word)?.16*h:0
    const sx=(wide-2*pad-block)*px/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),sy=(h-2*pad-hat-block)*px/cap
    const write=(d:number,fill:string,line:number)=>{
      pen.setTransform(sx,0,0,sy,(pad+d)*px+m.actualBoundingBoxLeft*sx,(h-pad-block+d)*px)
      pen.fillStyle=pen.strokeStyle=fill
      if(line){pen.lineWidth=line*px/Math.sqrt(sx*sy);pen.strokeText(word,0,0)}
      pen.fillText(word,0,0)
    }
    for(let k=8;k>=0;k--)write(block*k/8,edge,.03)
    write(0,ink,0)
    map.needsUpdate=true
  }
  paint()
  return {map,paint}
}

export function crewSign(name:string){
  const object=new T.Group(),rows=signRows(name),paints:(()=>void)[]=[],maps:T.Texture[]=[]
  const runs:{mesh:T.Mesh,material:T.Material,from:number,late:number}[]=[]
  const add=(w:number,h:number,y:number,z:number,order:number,from:number,late:number)=>{
    const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false})
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.set(0,y,z)
    mesh.renderOrder=order
    object.add(mesh)
    runs.push({mesh,material,from,late})
    return material
  }
  // The stripes are paint on the band: they arrive with it and then rest.
  const band=(y:number,h:number,ink:number,side:number,late:number,z:number,stripe=0)=>{
    const material=add(long,h,y,z,2,side*(long/2+4),late),p=positionLocal
    const rib=smoothstep(.8,.82,sin(p.x.mul(9).add(p.y.mul(9)))).mul(stripe)
    material.colorNode=flat(mix(color(ink),color(0xfff6e8),rib) as unknown as ReturnType<typeof vec3>)
  }
  const word=(text:string,y:number,h:number,ink:string,side:number,late:number)=>{
    const tall=h+(/Á/.test(text)?.17:0),{map,paint}=lettering(text,tall+.06,ink,ink===navy?paper:navy)
    const material=add(wide,tall+.06,y+(tall-h)/2,.03,4,side*4,late),dye=texture(map)
    material.colorNode=flat(dye.rgb as unknown as ReturnType<typeof vec3>)
    material.opacityNode=dye.a.mul(materialOpacity)
    maps.push(map)
    paints.push(paint)
  }
  if(rows.length>1){
    band(.36,.7,coral,-1,0,-.04,.08)
    band(-.3,.7,amber,1,.06,-.05,.14)
    band(-.72,.1,dark,-1,.12,-.03)
    band(.78,.09,dark,1,.12,-.03)
    word(rows[0],.34,.5,paper,-1,.1)
    word(rows[1],-.31,.52,navy,1,.17)
  }else{
    band(0,1,coral,-1,0,-.04,.08)
    band(-.62,.18,amber,1,.06,-.05)
    band(.6,.14,dark,1,.12,-.03)
    word(rows[0],-.01,.74,paper,-1,.1)
  }
  object.rotation.z=.13
  // Measure and paint again once the letters arrive: the stand-in is wider.
  let gone=false
  if(!document.fonts.check(font))void document.fonts.load(font,'CAPITÁN').then(()=>{if(!gone)for(const paint of paints)paint()},()=>{})
  return {
    object,
    height:rows.length>1?1.88:1.92,
    update(t:number,lit:number){
      object.visible=lit>0
      for(const r of runs){
        r.mesh.position.x=r.from*(1-spring((t+.12-r.late)*1.5))
        r.material.opacity=lit
      }
    },
    dispose(){
      gone=true
      for(const r of runs){r.mesh.geometry.dispose();r.material.dispose()}
      for(const m of maps)m.dispose()
    }
  }
}
