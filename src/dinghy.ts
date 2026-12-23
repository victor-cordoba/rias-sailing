import * as T from 'three/webgpu'
import {boardRise} from './samil-bank.ts'
import {cord} from './ropework.ts'
import {dinghyFrame} from './sections.ts'
import {batch} from './deck.ts'

type Point = [number,number,number]

// Original singlehander study in metres. The sections and hardware are
// illustrative, not measured class lines. Bow at -Z, bare hull 4.23 x 1.37.
function shell(){
  const pos:number[]=[],rgb:number[]=[],faces:number[]=[]
  const color=new T.Color(),grip:number[]=[]
  const gel=0xf6f4e9,spray=0xdce8e7,teal=0x087b87,deep=0x144156
  const nonslip=0xa7c3c3,inside=0xd3e0db,foot=0x87a7aa
  const end=2.115
  // Additional stations around the ends of the recessed footwell.
  const sections=[...Array.from({length:97},(_,i)=>end*(i/48-1)),
    .199,.205,.22,.24,.262,.29,1.445,1.47,1.49,1.508,1.52,1.535].sort((a,b)=>a-b)
  function section(z:number){
    const {w,edge,bottom,crown}=dinghyFrame(z)
    const deck=(r:number)=>edge+crown*(1-r*r)
    const recess=T.MathUtils.smoothstep(z,.20,.265)*(1-T.MathUtils.smoothstep(z,1.46,1.53))
    const well=Math.min(.53*w,.285+.046*recess)
    const floor=deck(well/w)-(deck(well/w)-.052)*recess
    const side:Point[]=[]
    const at=(x:number,y:number)=>side.push([x,y,z])
    for(let i=0;i<=10;i++){
      const a=i*Math.PI/20
      at(.938*w*Math.sin(a),bottom+(edge-.078-bottom)*(1-Math.cos(a)))
    }
    at(.951*w,edge-.058)
    at(.976*w,edge-.036)
    at(.98*w,edge-.03)
    at(.995*w,edge-.027)
    at(w,edge-.018)
    at(.995*w,edge-.008)
    at(.979*w,edge)
    at(.923*w,deck(.923))
    at(.828*w,deck(.828))
    at(.645*w,deck(.645))
    at(.58*w,deck(.58))
    at(well,deck(well/w))
    at(.964*well,T.MathUtils.lerp(deck(.964*well/w),floor,.12*recess))
    at(.887*well,T.MathUtils.lerp(deck(.887*well/w),floor,.89*recess))
    at(.84*well,floor)
    at(0,floor+.007*(1-recess))
    return side
  }
  const stations=sections.map(section)
  function vertex(p:Point,s:number,tint:number){
    pos.push(s*p[0],p[1],p[2])
    color.setHex(tint)
    grip.push(tint===nonslip||tint===foot?1:0)
    rgb.push(color.r,color.g,color.b)
    return pos.length/3-1
  }
  function face(a:number,b:number,c:number,sign:number){
    if(sign>0)faces.push(a,b,c)
    else faces.push(a,c,b)
  }
  // Shared vertices along each strip keep the curved bilges smooth.
  // Split normals only at the strakes, gunwale and cockpit lip.
  const bands=[
    [0,10,spray],[10,11,teal],[11,12,deep],[12,13,0xf29531],
    [13,17,gel],[17,18,gel],[18,20,nonslip],[20,22,gel],
    [22,25,inside],[25,26,foot]
  ]
  for(const s of [-1,1]){
    for(const [a,b,tint] of bands){
      const stride=b-a+1
      for(let i=0;i<stations.length;i++){
        const row=stations[i]
        for(let j=a;j<=b;j++){
          const paint=j>=22&&(row[0][2]<.20||row[0][2]>1.53)?gel:tint
          const k=vertex(row[j],s,paint)
          if(i>0&&j>a){
            face(k-stride-1,k-stride,k-1,s)
            face(k-1,k-stride,k,s)
          }
        }
      }
    }
    for(const i of [0,stations.length-1]){
      const row=stations[i]
      const hub=vertex([0,(row[0][1]+row[26][1])/2,row[0][2]],s,gel)
      for(let j=0;j<26;j++)face(hub,vertex(row[j],s,gel),vertex(row[j+1],s,gel),i===0?-s:s)
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  shape.setAttribute('deckGrip',new T.Float32BufferAttribute(grip,1))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,roughness:.36}))
}

// Both foils use the same rounded leading edge and thin trailing edge.
function foil(rows:number[][]){
  return rows.map(([level,lead,chord,thickness])=>Array.from({length:22},(_,i):Point=>{
    const a=i*Math.PI/11,u=(1-Math.cos(a))*.5
    return [-thickness*Math.sin(a)*(1.32-.96*u),level,lead+u*chord]
  }))
}

export function buildDinghy(boat:T.Group,tiller:T.Group,boom:T.Group){
  boat.add(shell())
  tiller.position.set(0,.242,2.15)
  const parts=batch(boat,.05,.57),aluminium=batch(boat,.48,.3)
  const helm=batch(tiller,.15,.36),spar=batch(boom,.36,.34)
  const grey=0x84979d,black=0x1b2e38,steel=0xc5d4d7,white=0xf5f4e9
  const sheet=0xf28a28,red=0xc8362b,blue=0x1c71b1
  // Unstayed two-piece mast, deck collar, gooseneck and vang.
  const mast=-1.22
  aluminium.disc(0,.24,mast,.071,.043,grey)
  parts.disc(0,.28,mast,.054,.022,black)
  aluminium.disc(0,.30,mast,.033,2.57,steel)
  aluminium.disc(0,2.87,mast,.026,3.18,grey)
  aluminium.disc(0,2.845,mast,.036,.043,black)
  parts.disc(0,6.045,mast,.031,.025,black)
  aluminium.disc(0,.855,mast,.042,.069,grey)
  spar.rod([0,0,.023],[0,0,2.72],.031,steel)
  for(const z of [.044,.68,1.51,2.62,2.705])spar.rod([0,0,z-.02],[0,0,z+.02],.035,black)
  spar.rod([0,-.576,0],[0,-.042,.68],.009,black)
  spar.rod([.014,-.565,0],[.014,-.042,.68],.005,red)
  spar.rod([-.014,-.565,0],[-.014,-.042,.68],.005,red)
  spar.rod([0,-.19,.49],[0,-.036,.68],.018,grey)
  spar.rod([0,.037,2.68],[0,.037,1.8],.0045,blue)
  spar.rod([0,.037,1.8],[.029,.006,1.7],.0045,blue)
  parts.disc(0,.302,mast,.037,.05,grey)

  // Low, swept splash guard and paired control lines led aft to cam cleats.
  for(const s of [-1,1]){
    const guard=(i:number):Point=>{
      const t=i/15
      return [s*.475*t,.307-.081*t,-1.014+.49*t*t+.23*t]
    }
    for(let i=0;i<15;i++){
      const a=guard(i),b=guard(i+1)
      parts.rod(a,b,.017,white)
      parts.rod([a[0],a[1]-.029,a[2]],[b[0],b[1]-.029,b[2]],.022,white)
    }
    const line=s>0?red:blue
    aluminium.box(s*.089,.226,-.74,.083,.025,.121,grey)
    for(const offset of [-.019,.019])parts.disc(s*.089+offset,.239,-.74,.015,.025,black)
    parts.rod([s*.024,.363,mast],[s*.089,.254,-.74],.0045,line)
    parts.rod([s*.089,.254,-.74],[s*.184,.216,-.342],.0045,line)
    parts.rod([s*.184,.216,-.342],[s*.206,.211,-.075],.0045,line)
    parts.rod([s*.206,.211,-.075],[s*.209,.208,.056],.0045,line)
    parts.rod([s*.209,.208,.056],[s*.201,.204,.113],.0045,line)
    parts.rod([s*.201,.204,.113],[s*.172,.203,.119],.006,line)
    parts.rod([s*.172,.203,.119],[s*.172,.203,.09],.0055,line)
    parts.rod([s*.172,.203,.09],[s*.22,.215,.12],.0045,line)
    parts.rod([s*.22,.215,.12],[s*.23,.215,.132],.0045,white)
    // Traveler anchors on the stern and inspection ports on the aft deck.
    aluminium.disc(.337*s,.195,1.995,.027,.021,steel)
    parts.disc(.337*s,.216,1.995,.016,.016,black)
    parts.disc(.225*s,.2,1.74,.072,.012,grey)
    parts.disc(.225*s,.212,1.74,.061,.009,white)
    parts.box(.225*s,.221,1.74,.062,.005,.013,grey)
  }
  // Daggerboard and short elastic retainer.
  parts.box(0,.217,-.34,.115,.042,.463,white)
  parts.box(0,.238,-.34,.055,.005,.407,black)
  const board=new T.Group()
  board.name='Orza'
  boat.add(board)
  const blade=batch(board,.04,.39)
  blade.loft(foil([[.358,-.523,.364,.016],[.242,-.523,.364,.016],
    [-.704,-.521,.362,.016],[-.771,-.484,.289,.014],[-.787,-.44,.204,.009],
    [-.787,-.353,.002,.001]]),white)
  blade.box(0,.355,-.34,.075,.027,.373,black)
  for(let i=0;i<4;i++)blade.box(0,.245-.11*i,-.4,.034,.009,.088,i===3?red:blue)
  blade.finish()
  // Padded hiking strap, anti-slip floor and central ratchet base.
  for(let i=0;i<16;i++)parts.box(0,.054,.34+i*.066,.47,.004,.008,0xb4ccca)
  parts.box(0,.072,.568,.065,.034,.543,black)
  // Arched hiking strap. Leave clearance above the instep, not a bar
  // running through the sole of both boots.
  const strap=[[.398,.093],[.491,.155],[.637,.184],[.809,.189],[1.015,.186],[1.236,.151],[1.399,.085]]
  for(let i=1;i<strap.length;i++){
    const [a,lo]=strap[i-1],[b,hi]=strap[i]
    for(let j=-3;j<=3;j++){
      const x=j*.011
      parts.rod([x,lo,a],[x,hi,b],.0085,j===2||j===-2?grey:black)
    }
  }
  for(const z of [.398,1.399]){
    parts.rod([0,.093,z],[0,.061,z],.023,black)
    aluminium.box(0,.063,z,.122,.013,.048,steel)
  }
  // Swivel base, compression spring, flanges and recessed fixing heads.
  parts.disc(0,.055,.29,.053,.012,black)
  aluminium.disc(0,.067,.29,.044,.008,steel)
  parts.disc(0,.075,.29,.019,.083,black)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    aluminium.disc(.034*Math.cos(a),.075,.29+.034*Math.sin(a),.005,.003,grey)
    aluminium.disc(0,.081+.012*i,.29,.024,.004,grey)
    parts.disc(0,.084+.012*i,.29,.022,.004,black)
  }
  aluminium.disc(0,.154,.29,.034,.006,grey)
  aluminium.disc(0,.158,.29,.018,.041,steel)
  const rim=.026+.0055
  function sheave(group:ReturnType<typeof batch>,z:number,y:number){
    group.rod([-.014,y,z],[.014,y,z],.026,black)
    group.rod([-.022,y,z],[.022,y,z],.009,steel)
    for(const side of [-1,1]){
      group.rod([side*.014,y,z],[side*.018,y,z],.033,grey)
      group.rod([side*.019,y,z],[side*.023,y,z],.008,steel)
    }
  }
  const swivel=new T.Group()
  swivel.name='Motón de carraca'
  swivel.position.z=.29
  boat.add(swivel)
  const ratchet=batch(swivel,.36,.28)
  sheave(ratchet,0,.213)
  for(const side of [-1,1]){
    ratchet.rod([side*.015,.211,0],[side*.015,.173,0],.007,grey)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      const cy=.213+.023*Math.cos(a),cz=.023*Math.sin(a)
      ratchet.rod([side*.017,cy,cz],[side*.019,cy,cz],.004,black)
    }
  }
  ratchet.finish()
  for(const z of [1.51,2.62]){
    spar.disc(0,-.062,z,.009,.038,grey)
    sheave(spar,z,-.073)
  }
  spar.rod([0,-.073-rim,1.51],[0,-.073-rim,2.62],.0055,sheet)
  // Transom stock, kick-up rudder cheeks, tiller and hinged extension.
  for(const y of [.031,.145]){
    aluminium.rod([0,y,2.109],[0,y,2.15],.016,grey)
    aluminium.disc(0,y-.014,2.15,.021,.028,steel)
  }
  helm.disc(0,-.235,0,.009,.232,steel)
  const rudder=new T.Group()
  rudder.name='Pala abatible'
  rudder.position.set(0,-.121,.104)
  tiller.add(rudder)
  const foilParts=batch(rudder,.15,.36)
  const rows=foil([[-.062,.055,.155,.014],[-.285,.043,.222,.016],
    [-.657,.106,.185,.015],[-.732,.148,.124,.01],[-.747,.195,.002,.001]])
  for(const row of rows)for(const point of row){
    point[1]-=rudder.position.y
    point[2]-=rudder.position.z
  }
  foilParts.loft(rows,white)
  const eye=new T.Vector3(-.035,-.144,-.036)
  foilParts.rod([-.034,-.144,-.036],[.022,-.144,-.036],.0081,steel)
  foilParts.rod([-.021,-.144,-.036],[-.016,-.144,-.036],.013,grey)
  foilParts.finish()
  // Twin anodised cheeks wrap the bolt. Leave room between them for
  // the head of the moving foil and run the downhaul on the port side.
  for(const s of [-1,1]){
    const cheek=(y:number,front:number,back:number):Point[]=>{
      const l=.026*s-.004,r=.026*s+.004
      return [[r,y,front],[l,y,front],[l,y,back],[r,y,back]]
    }
    helm.loft([cheek(.014,-.024,.013),cheek(.006,-.029,.05),
      cheek(-.035,-.028,.069),cheek(-.084,-.023,.132),
      cheek(-.127,-.017,.142),cheek(-.161,-.014,.116),
      cheek(-.216,-.013,.026),cheek(-.22,-.009,.007)],0x333f42)
    for(const y of [-.019,-.189]){
      helm.rod([.029*s,y,.009],[.034*s,y,.009],.009,steel)
      helm.rod([.034*s,y,.009],[.035*s,y,.009],.0034,black)
    }
    helm.rod([.029*s,-.121,.104],[.035*s,-.121,.104],.025,grey)
    helm.rod([.035*s,-.121,.104],[.039*s,-.121,.104],.022,steel)
    helm.rod([.039*s,-.121,.104],[.045*s,-.121,.104],.014,grey)
    helm.rod([.045*s,-.121,.104],[.047*s,-.121,.104],.008,black)
  }
  helm.rod([-.039,-.121,.104],[.039,-.121,.104],.009,steel)
  const guide=new T.Vector3(-.044,-.161,.009)
  const leader=new T.Vector3(-.043,.014,.037)
  const cleat=new T.Vector3(-.026,.008,-.344)
  helm.rod([-.055,-.161,.009],[-.028,-.161,.009],.013,grey)
  helm.rod([-.056,-.161,.009],[-.055,-.161,.009],.008,steel)
  helm.rod([-.055,.002,.037],[-.024,.002,.037],.012,black)
  helm.rod([-.055,.002,.037],[-.052,.002,.037],.016,grey)
  helm.rod([-.056,.002,.037],[-.055,.002,.037],.005,steel)
  helm.box(-.022,.013,-.354,.021,.016,.074,black)
  for(const dz of [-.372,-.334])helm.rod([-.016,.019,dz],[-.016,.023,dz],.0037,steel)
  helm.rod([-.026,.009,-.383],[-.022,.019,-.57],.0032,red)
  helm.rod([-.024,.018,-.567],[-.021,.02,-.581],.0052,red)
  helm.rod([0,.009,.04],[0,.057,-.985],.016,black)
  helm.rod([0,.055,-.932],[0,.059,-.99],.0185,grey)
  helm.disc(0,.06,-.96,.011,.037,black)
  const extension=new T.Group()
  extension.position.set(0,.096,-.96)
  tiller.add(extension)
  const stick=batch(extension,.15,.54)
  stick.rod([0,0,0],[0,.052,-.965],.01,grey)
  stick.rod([0,.041,-.71],[0,.055,-.981],.014,black)
  stick.rod([0,.05,-.947],[0,.055,-.988],.015,sheet)
  stick.finish()
  helm.finish()
  parts.finish()
  aluminium.finish()
  spar.finish()

  // The traveler runs across the stern above the tiller. Two falls lead
  // to the aft boom block. The sheet then runs forward to the ratchet.
  const car=new T.Group()
  const traveler=batch(car,.19,.33)
  traveler.rod([0,0,-.014],[0,0,.014],.026,black)
  traveler.rod([0,0,-.021],[0,0,.021],.009,steel)
  traveler.disc(0,.018,0,.011,.028,steel)
  sheave(traveler,0,.058)
  traveler.finish()
  boat.add(car)
  const segments=6
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.0055,.0055,1,7,1,true),
    cord(0xffffff,2),16*segments)
  rope.name='ILCA · escota, carro y mandos'
  for(let i=0;i<rope.count;i++)rope.setColorAt(i,new T.Color(i>=9*segments?sheet:i>=6*segments?red:i<2*segments||i>=5*segments?black:sheet))
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rope.frustumCulled=false
  boat.add(rope)
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
  const start=new T.Vector3(),end=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
  function segment(index:number){
    pose.position.lerpVectors(p,q,.5)
    dir.subVectors(q,p)
    const radius=index>=6*segments&&index<9*segments?.57:1
    pose.scale.set(radius,dir.length()+.001,radius)
    pose.quaternion.setFromUnitVectors(up,dir.normalize())
    pose.updateMatrix()
    rope.setMatrixAt(index,pose.matrix)
    p.copy(q)
  }
  function span(id:number,sag:number){
    p.copy(start)
    for(let j=1;j<=segments;j++){
      const t=j/segments
      q.lerpVectors(start,end,t)
      q.y-=4*t*(1-t)*sag
      segment(id*segments+j-1)
    }
  }
  const lead=new T.Vector3()
  return (helm:number,load:number,down=1,lift=0,hand?:Point)=>{
    // Retain some blade below the hull even at the upper stop to clear the boom.
    board.position.y=boardRise(down)
    rudder.rotation.x=-lift
    start.copy(eye).applyQuaternion(rudder.quaternion).add(rudder.position)
      .applyQuaternion(tiller.quaternion).add(tiller.position)
    end.copy(guide).applyQuaternion(tiller.quaternion).add(tiller.position)
    span(6,.002)
    start.copy(end)
    end.copy(leader).applyQuaternion(tiller.quaternion).add(tiller.position)
    span(7,0)
    start.copy(end)
    end.copy(cleat).applyQuaternion(tiller.quaternion).add(tiller.position)
    span(8,.001)
    start.set(0,.304,mast)
    end.set(0,.367+board.position.y,-.491)
    span(5,0)
    extension.rotation.y=.603+helm*.52
    const travel=.267*T.MathUtils.clamp(boom.rotation.y*1.48,-1,1)
    car.position.set(travel,.346,1.995)
    const loose=.059*Math.max(0,1-load*4)**2
    for(let i=0;i<2;i++){
      const side=2*i-1
      start.set(side*.337,.225,1.995)
      end.copy(car.position)
      end.y+=rim
      span(i,0)
      start.copy(car.position)
      start.y+=.058
      start.z+=side*rim
      end.set(0,-.073,2.62+side*rim).applyQuaternion(boom.quaternion).add(boom.position)
      span(i+2,loose)
    }
    // Bisect the change in horizontal direction between the sheet
    // coming down from the boom and the working hand. The half turn
    // underneath the sheave uses that same swivel axis.
    if(hand)lead.set(...hand)
    else lead.set(.169,.094,.43)
    end.set(0,-.073,1.51-rim).applyQuaternion(boom.quaternion).add(boom.position)
    const delta=Math.atan2(lead.x-end.x,lead.z-end.z)
    swivel.rotation.y=delta
    const dx=rim*Math.sin(delta),dz=rim*Math.cos(delta)
    start.set(-dx,.213,.29-dz)
    span(4,loose)
    p.copy(start)
    for(let i=1;i<=segments;i++){
      const a=Math.PI*i/segments
      q.set(-dx*Math.cos(a),.213-rim*Math.sin(a),.29-dz*Math.cos(a))
      segment(9*segments+i-1)
    }
    start.copy(p)
    end.copy(lead)
    span(10,hand?.019*(1-load):.004)
    // Slack drops into the forward footwell. The loose end is illustrative,
    // not yet a simulation of line friction or conserved sheet length.
    start.copy(lead)
    end.set(.141*Math.tanh(lead.x*8),.157,.384)
    span(11,.022)
    start.copy(end)
    end.set(.226,.066,.411)
    span(12,.003)
    p.copy(end)
    for(let i=1;i<=3*segments;i++){
      const a=4*Math.PI*i/(3*segments)
      q.set(.165+.061*Math.cos(a),.066+.00067*i,.411+.068*Math.sin(a))
      segment(13*segments+i-1)
    }
    rope.instanceMatrix.needsUpdate=true
  }
}
