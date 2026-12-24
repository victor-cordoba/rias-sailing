import {course,markGate,pins,separation,signals,type Regatta} from './regatta.ts'
import {rad,type State} from './sim.ts'

type Point={x:number,z:number}
type Pixel={x:number,y:number}

// Project in CSS pixels. The underlying 400 × 296 canvas has a different
// aspect ratio in landscape. A single scale keeps bearings true on screen.
export function regattaFrame(race:Regatta,s:State,w:number,h:number){
  const flag=signals(race,s),done=race.player.leg>=course.length
  // The swept bow can score a mark before the stern finishes rounding.
  const leg=done?course.length-1:race.player.rounding||race.player.leg
  const round=leg===1||leg===2
  const gate=round?[markGate(leg,4),markGate(leg,45)]:pins.slice(0,2)
  const focus=[s,course[leg],flag.target,...gate]
  const xs=focus.map(p=>p.x),zs=focus.map(p=>p.z)
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs)
  // Keep the active gate, approach and skipper in frame. Do not zoom out
  // for a straggler or for crews sailing away after finishing.
  const inset=h<65?10:14
  const fit=Math.min((w-2*inset-10)/Math.max(1,right-left),(h-2*inset)/Math.max(66,bottom-top))
  // In a 54 px card the north-south leg would reduce adjacent skippers
  // to a single dot. Retain a local view and pin distant objectives.
  const scale=Math.max(fit,Math.min(.72,(h-2*inset)/76))
  const pull=fit/scale*(.63+.37*fit/scale)
  const cx=(w+10)/2,cy=h/2
  const x0=s.x+((left+right)/2-s.x)*pull,z0=s.z+((top+bottom)/2-s.z)*pull
  const at=(p:Point)=>({x:cx+(p.x-x0)*scale,y:cy+(p.z-z0)*scale})
  const boat=at(s)
  function rim(p:Point,pad=8,fromBoat=false){
    const a=at(p),origin=fromBoat?boat:{x:cx,y:cy}
    const dx=a.x-origin.x,dy=a.y-origin.y
    const limit=Math.max(1,dx/Math.max(1,w-pad-origin.x),-dx/Math.max(1,origin.x-pad-14),
      dy/Math.max(1,h-pad-origin.y),-dy/Math.max(1,origin.y-pad))
    return {x:origin.x+dx/limit,y:origin.y+dy/limit,out:limit>1}
  }
  return {leg,gate,scale,at,rim,x0,z0,cx,cy,flag,done,boat,aim:rim(flag.target,12,true)}
}

/** What the enlarged chart shows: the skipper, the active mark and the crews near either. */
export function regattaFocus(race:Regatta,s:State):Point[]{
  const {leg,gate,done}=regattaFrame(race,s,150,105)
  if(done)return [s,...pins]
  const mark=course[leg]
  const crews=race.rivals.map(r=>r.s).filter(r=>separation(r,s)<90||separation(r,mark)<60)
  return [s,mark,...gate,...crews]
}

export function drawRegattaMap(ctx:CanvasRenderingContext2D,race:Regatta,s:State,
  night:boolean,height:(x:number,z:number)=>number){
  const canvas=ctx.canvas,w=canvas.clientWidth||150,h=canvas.clientHeight||105
  const {at,rim,boat,aim,leg,gate,scale,x0,z0,cx,cy,flag,done}=regattaFrame(race,s,w,h)
  const compact=h<65,ink='#092e44',white='#fffcf2',guide=night?'#76f4cf':'#007160'
  ctx.save()
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  ctx.fillStyle=night?'#163447':'#bde4f5'
  ctx.fillRect(0,0,w,h)
  // Match the game's actual land mask if the skipper strays from the course.
  ctx.fillStyle=night?'#53635b':'#e8ebd4'
  for(let y=1;y<=h;y+=2)for(let x=1;x<=w;x+=2){
    if(height(x0+(x-cx)/scale,z0+(y-cy)/scale)>0)ctx.fillRect(x-1,y-1,2,2)
  }
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  function line(a:Pixel,b:Pixel,color:string,width:number){
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function dot(p:Pixel,r:number,color:string){
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2)
    ctx.fillStyle=color;ctx.fill()
  }
  function needle(p:Pixel,angle:number,color:string,size:number,self=false){
    ctx.save()
    ctx.translate(p.x,p.y)
    ctx.rotate(angle*rad)
    ctx.beginPath();ctx.moveTo(0,-size)
    ctx.lineTo(.62*size,.76*size);ctx.lineTo(0,.43*size)
    ctx.lineTo(-.62*size,.76*size);ctx.closePath()
    ctx.strokeStyle=self||night?white:ink;ctx.lineWidth=self?3:1.8;ctx.stroke()
    ctx.fillStyle=color;ctx.fill()
    ctx.restore()
  }
  function badge(p:Pixel,letter:string,active:boolean){
    if(active)dot(p,8.5,guide)
    dot(p,active?6.9:5.2,active?'#ffd451':white)
    ctx.font='800 '+(active?10:8)+'px Outfit,system-ui'
    ctx.fillStyle=ink
    if(letter)ctx.fillText(letter,p.x,p.y+.5)
    else for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
      if((i+j)%2===0)ctx.fillRect(p.x+2*i,p.y+2*j,2,2)
    }
  }
  const near=(p:Pixel,q:Pixel,d:number)=>Math.hypot(p.x-q.x,p.y-q.y)<d
  const fixed=course.map(at)
  ctx.setLineDash([3,4])
  for(let i=1;i<fixed.length;i++)line(fixed[i-1],fixed[i],night?'#bbdae57a':'#154e706e',1.2)
  ctx.setLineDash([])
  line(at(pins[0]),at(pins[1]),'#ad4135',1.5)
  if(!done){
    line(at(gate[0]),at(gate[1]),white,4.5)
    line(at(gate[0]),at(gate[1]),guide,2.3)
    ctx.setLineDash([4,3]);line(boat,aim,guide,2.25);ctx.setLineDash([])
    if(!aim.out){dot(aim,3.4,white);dot(aim,2,guide)}
  }
  for(const p of pins.slice(0,2)){
    const a=rim(p,5)
    if(a.out&&near(a,aim,14))continue
    dot(a,a.out?2.6:4,white)
    dot(a,a.out?1.6:3,'#de4026')
  }
  const fleet=race.rivals.map(r=>({p:rim(r.s,5),heading:r.s.heading,
    color:'#'+r.color.toString(16).padStart(6,'0')}))
  const round=leg===1||leg===2,mark=rim(course[leg],6)
  const arrow=aim.out||round&&mark.out
  let label:Pixel=aim
  if(round&&!arrow){
    // Keep the amber letter off the physical float. In particular, leave
    // the port rounding gate and the player's bow visible at close range.
    const options=[[14,0],[-14,0],[0,14],[0,-14],[10,10],[-10,-10]]
      .map(([u,v])=>({x:mark.x+u,y:mark.y+v}))
      .filter(p=>p.x>=22&&p.x<w-10&&p.y>9&&p.y<h-9)
    label=options.find(p=>!near(p,boat,17)&&!near(p,aim,12)&&!fleet.some(r=>near(r.p,p,12)))
      ??options.find(p=>!near(p,boat,17))??options[0]??mark
    line(mark,label,guide,1.3)
    badge(label,leg===1?'A':'B',true)
    dot(mark,4,ink);dot(mark,3,'#ffd451')
  }
  if(!done&&arrow){
    // On a beat the arrow gives the course to steer, not the way to A.
    if(!flag.beating)badge(aim,leg===1?'A':leg===2?'B':'',true)
    else if(!near(mark,boat,15))badge(mark,'A',true)
    ctx.save();ctx.translate(aim.x,aim.y)
    ctx.rotate(Math.atan2(aim.y-boat.y,aim.x-boat.x))
    ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(7,-4);ctx.lineTo(7,4)
    ctx.fillStyle=guide;ctx.fill();ctx.restore()
  }
  for(const i of [1,2]){
    if(i===leg)continue
    const p=rim(course[i])
    if(near(p,boat,15)||near(p,aim,15)||near(p,label,16)||round&&near(p,mark,10))continue
    badge(p,i===1?'A':'B',false)
  }
  for(const rival of fleet){
    if(rival.p.out)dot(rival.p,2,rival.color)
    else needle(rival.p,rival.heading,rival.color,compact?3.4:4.25)
  }
  needle(boat,s.heading,'#1461df',compact?6.4:8.6,true)
  line({x:11,y:9},{x:11,y:21},night?'#163447ed':'#e6f7ffe8',13)
  const north=night?white:ink
  ctx.fillStyle=north
  ctx.font='800 9px Outfit,system-ui'
  ctx.fillText('N',11,21)
  ctx.beginPath();ctx.moveTo(11,6);ctx.lineTo(14.5,15)
  ctx.lineTo(11,13);ctx.lineTo(7.5,15);ctx.fill()
  ctx.restore()
  const back=race.player.missed||race.player.recall
  const tip=done?'Meta alcanzada':back?flag.hint:flag.card+' · '+Math.round(separation(s,course[leg]))+' m'
  return 'Abrir carta de regata · '+tip+' · Norte arriba'
}
