import * as T from 'three/webgpu'
import {sheaves,turnOf} from './sheaves.ts'
import {boardRise} from './samil-bank.ts'
import {cord,lines} from './ropework.ts'
import {dinghyBilge,dinghyFrame} from './sections.ts'
import {deckBatch} from './deck.ts'
import {turned,gripRows,jointRows} from './turned.ts'

type Point = [number,number,number]

function deckHeight(x:number,z:number){
  const {w,edge,crown}=dinghyFrame(z)
  return edge+crown*(1-(x/w)**2)
}

// Original singlehander study in metres. The sections and hardware are
// illustrative, not measured class lines. Bow at -Z, bare hull 4.23 x 1.37.
function shell(){
  const pos:number[]=[],rgb:number[]=[],faces:number[]=[]
  const color=new T.Color(),grip:number[]=[]
  const gel=0xf1f1eb,sidewall=0xe9edec,seam=0x8c979a
  const nonslip=0xdedfd9,inside=0xe4e6e3,foot=0xc6c9c5
  const end=2.115
  // Additional stations around the ends of the recessed footwell.
  const sections=[...Array.from({length:97},(_,i)=>end*(i/48-1)),
    .192,.196,.199,.202,.205,.208,.212,.22,.24,.262,.29,1.445,1.47,1.49,1.508,1.52,1.535].sort((a,b)=>a-b)
  function section(z:number){
    const {w,edge,bottom,crown}=dinghyFrame(z)
    const deck=(r:number)=>edge+crown*(1-r*r)
    const recess=T.MathUtils.smoothstep(z,.208,.265)*(1-T.MathUtils.smoothstep(z,1.46,1.53))
    const well=Math.min(.53*w,.285+.046*recess-.208*(1-T.MathUtils.smoothstep(z,.188,.212)))
    const floor=deck(well/w)-(deck(well/w)-.052)*recess
    const side:Point[]=[],power=2/dinghyBilge(z)
    const at=(x:number,y:number)=>side.push([x,y,z])
    for(let i=0;i<=10;i++){
      const a=i*Math.PI/20
      at(.938*w*Math.sin(a)**power,bottom+(edge-.078-bottom)*(1-Math.cos(a)**power))
    }
    at(.951*w,edge-.058)
    at(.963*w,edge-.036)
    at(.962*w,edge-.032)
    at(.995*w,edge-.027)
    at(w,edge-.018)
    at(.995*w,edge-.008)
    at(.979*w,edge)
    at(.923*w,deck(.923))
    at(.828*w,deck(.828))
    const border=Math.min(.69*w,well+.029)
    at(border,deck(border/w))
    at((border+well)/2,deck((border+well)/(2*w)))
    at(well,deck(well/w))
    at(.964*well,T.MathUtils.lerp(deck(.964*well/w),floor,.12*recess))
    at(.887*well,T.MathUtils.lerp(deck(.887*well/w),floor,.89*recess))
    at(.84*well,T.MathUtils.lerp(deck(.84*well/w),.052,recess))
    at(0,T.MathUtils.lerp(deck(0),.052,recess))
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
    [0,12,sidewall],[12,13,seam],
    [13,17,gel],[17,18,gel],[18,20,nonslip],[20,22,gel],
    [22,25,inside],[25,26,foot]
  ]
  for(const s of [-1,1]){
    for(const [a,b,tint] of bands){
      const stride=b-a+1
      for(let i=0;i<stations.length;i++){
        const row=stations[i]
        for(let j=a;j<=b;j++){
          const z=row[0][2]
          const paint=Math.abs(z)>2.045&&j>=18?gel:
            j>=20&&(z<.186||z>1.56)?(j===26?gel:nonslip):
            // The upright forward wall of the footwell is smooth gelcoat.
            tint===foot&&z<.27?inside:tint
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
  const hull=new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,roughness:.31}))
  hull.userData.topsides=true
  return hull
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
  const parts=deckBatch(boat,.03,.44),aluminium=deckBatch(boat,.57,.28,.012)
  const helm=deckBatch(tiller,.15,.36),spar=deckBatch(boom,.36,.34)
  const grey=0x7b8488,black=0x202325,steel=0xc6ccce,white=0xf1f1eb
  const sheet=0xf28a28,red=0xc8362b,blue=0x1c71b1
  // Unstayed two-piece mast, deck collar, gooseneck and vang.
  const mast=-1.22
  // The ratchet stands on the deck at the front lip of the footwell, with
  // the forward boom block plumb above it when the sail is sheeted home.
  const ratchetZ=.1,seat=deckHeight(0,ratchetZ)-.052,boomBlock=ratchetZ-mast
  aluminium.disc(0,.24,mast,.071,.043,grey)
  parts.disc(0,.28,mast,.054,.022,black)
  aluminium.disc(0,.30,mast,.033,2.57,steel)
  aluminium.disc(0,2.87,mast,.026,3.18,grey)
  aluminium.disc(0,2.845,mast,.036,.043,black)
  parts.disc(0,6.045,mast,.031,.025,black)
  aluminium.disc(0,.855,mast,.042,.069,grey)
  spar.rod([0,0,.023],[0,0,2.72],.031,steel)
  for(const z of [.044,.68,boomBlock,2.62,2.705])spar.rod([0,0,z-.02],[0,0,z+.02],.035,black)
  spar.rod([0,-.576,0],[0,-.042,.68],.009,black)
  spar.rod([.014,-.565,0],[.014,-.042,.68],.005,red)
  spar.rod([-.014,-.565,0],[-.014,-.042,.68],.005,red)
  spar.rod([0,-.19,.49],[0,-.036,.68],.018,grey)
  spar.rod([0,.037,2.68],[0,.037,1.8],.0045,blue)
  spar.rod([0,.037,1.8],[.029,.006,1.7],.0045,blue)
  parts.disc(0,.302,mast,.037,.05,grey)
  parts.disc(0,.35,mast,.036,.022,black)

  // One swept moulding seated on the camber of the foredeck. The lip
  // blends into the deck at both ends and clears the centreboard elastic.
  const ridge=Array.from({length:33},(_,i)=>{
    const u=(i-16)/16,t=Math.abs(u),x=.468*u,z=-1.012+.675*t*t
    const height=.056*(1-t*t),width=.034+.032*t
    const at=(dz:number,h:number):Point=>{
      const p=z+dz*width
      return [x,deckHeight(x,p)+height*h-.004,p]
    }
    return [at(-1,0),at(1,0),at(.76,.19),at(.51,.88),at(.34,.99),
      at(.1,1),at(-.08,.94),at(-.73,.13)]
  })
  parts.loft(ridge,white)

  // The black bridge fittings at the bow and stern have two feet and
  // an open throat for the painter and traveller respectively.
  function fairlead(x:number,z:number,aft:boolean){
    const rise=aft?.03:.024
    const point=(d:number,h:number):Point=>{
      const u=x+(aft?0:d),v=z+(aft?d:0)
      return [u,deckHeight(u,v)+h,v]
    }
    for(const sign of [-1,1]){
      const [u,y,v]=point(.028*sign,0)
      parts.panel(u,y-.009,v,.018,.015,.019,.007,black)
      aluminium.screw(u,y+.006,v,.0038)
      parts.rod(point(.022*sign,.003),point(.01*sign,rise),.006,black)
    }
    parts.rod(point(-.012,rise),point(.012,rise),.007,black)
  }
  fairlead(0,-1.898,false)
  parts.rod([0,deckHeight(0,-1.898)+.012,-1.898],[0,.312,mast-.034],.0037,black)
  for(const s of [-1,1]){
    fairlead(.337*s,1.995,true)
    // Cunningham and outhaul. Low black cams sit on backing plates,
    // with the line passing through the wire eye between the jaws.
    const x=.089*s,line=s>0?red:blue
    parts.panel(x,.225,-.74,.078,.019,.096,.018,black)
    aluminium.panel(x,.243,-.74,.073,.004,.087,.014,steel)
    for(const side of [-1,1]){
      const jaw=x+.019*side
      parts.disc(jaw,.247,-.74,.0145,.021,black)
      aluminium.screw(jaw,.268,-.74,.005)
      aluminium.rod([jaw,.247,-.767],[x+.01*side,.28,-.767],.0023,steel)
      aluminium.screw(jaw,.247,-.712,.0042)
    }
    aluminium.rod([x-.011,.28,-.767],[x+.011,.28,-.767],.0023,steel)
    parts.rod([s*.024,.364,mast],[x,.258,-.74],.0045,line)
    parts.rod([x,.258,-.74],[s*.184,.217,-.342],.0045,line)
    parts.rod([s*.184,.217,-.342],[s*.206,.209,-.075],.0045,line)
    parts.rod([s*.206,.209,-.075],[s*.209,.208,.056],.0045,line)
    parts.rod([s*.209,.208,.056],[s*.201,.209,.113],.0045,line)
    parts.rod([s*.201,.209,.113],[s*.172,.21,.119],.006,line)
    parts.rod([s*.172,.21,.119],[s*.172,.21,.09],.0055,line)
    parts.rod([s*.172,.21,.09],[s*.22,.219,.12],.0045,line)
    parts.rod([s*.22,.219,.12],[s*.23,.215,.132],.0045,white)
  }
  // Centreline traveller cleat. Keep the flat aft deck clear of the tiller.
  parts.rod([.337,.219,1.995],[.175,.221,1.83],.0035,black)
  parts.rod([.175,.221,1.83],[0,.23,1.614],.0035,black)
  parts.rod([0,.23,1.614],[0,.228,1.573],.0035,black)
  parts.panel(0,.209,1.602,.026,.015,.102,.011,black)
  for(const s of [-1,1]){
    parts.panel(s*.007,.224,1.598,.008,.012,.058,.003,black)
    aluminium.screw(0,.224,1.602+s*.04,.0042)
  }
  // Daggerboard and short elastic retainer.
  parts.panel(0,.201,-.34,.111,.036,.462,.023,white)
  parts.panel(0,.236,-.34,.052,.003,.406,.011,black)
  for(const s of [-1,1]){
    parts.panel(s*.033,.236,-.34,.014,.006,.418,.006,grey)
    for(const z of [-.53,-.15])aluminium.screw(s*.033,.242,z,.004)
  }
  const board=new T.Group()
  board.name='Orza'
  boat.add(board)
  const blade=deckBatch(board,.04,.39)
  blade.loft(foil([[.358,-.523,.364,.016],[.242,-.523,.364,.016],
    [-.704,-.521,.362,.016],[-.771,-.484,.289,.014],[-.787,-.44,.204,.009],
    [-.787,-.353,.002,.001]]),white)
  blade.panel(0,.341,-.34,.075,.027,.373,.014,black)
  blade.box(0,.343,-.34,.071,.004,.351,black)
  for(const z of [-.483,-.197])blade.screw(0,.368,z,.005)
  for(let i=0;i<4;i++)blade.box(0,.245-.11*i,-.4,.034,.009,.088,i===3?red:blue)
  blade.finish()
  // One padded hiking strap with rolled edges, stitching and an adjustable
  // shock cord. Keep the arch clear of both boots as the sailor changes tack.
  const strap=[[.245,.15,.012],[.275,.158,.028],[.34,.168,.04],[.637,.184,.041],
    [.809,.189,.041],[1.015,.186,.041],[1.19,.157,.04],[1.226,.153,.025],[1.24,.151,.014]]
  parts.loft(strap.map(([z,y,w]):Point[]=>[
    [-w+.005,y+.008,z],[0,y+.009,z],[w-.005,y+.008,z],[w,y+.004,z],
    [w,y-.004,z],[w-.005,y-.008,z],[-w+.005,y-.008,z],[-w,y-.004,z],[-w,y+.004,z]
  ]),black)
  // The forward end is shackled to an eye on the front wall of the footwell.
  parts.panel(0,.15,.236,.074,.034,.012,.005,grey)
  parts.rod([-.016,.15,.245],[.016,.15,.245],.005,steel)
  parts.rod([-.016,.151,1.24],[.016,.151,1.24],.006,black)
  for(const s of [-1,1]){
    aluminium.rod([.027*s,.15,.236],[.027*s,.15,.244],.005,steel)
    for(let i=1;i<strap.length;i++){
      const [z,y,w]=strap[i-1],[v,h,b]=strap[i]
      parts.rod([s*(w-.008),y+.008,z],[s*(b-.008),h+.008,v],.00125,0x8d908a)
    }
    const cord:Point=[s*.044,.143,1.505]
    parts.rod([s*.014,.151,1.24],cord,.0034,0xfb5938)
    parts.rod(cord,[s*.029,.068,1.437],.0034,0xfb5938)
    parts.rod([s*.029,.054,1.437],[s*.029,.069,1.437],.009,black)
    // Long black grab rails on the inboard face, below the glossy lip.
    const rail=(z:number):Point=>[s*.937*Math.min(.331,.53*dinghyFrame(z).w),.149,z]
    for(const [a,b] of [[.474,1.14],[1.14,1.255],[1.255,1.397]]){
      parts.rod(rail(a),rail(b),.013,black)
    }
    for(const z of [.482,1.389]){
      const [x,y]=rail(z)
      parts.rod([x,y,z],[x+s*.019,y,z],.012,black)
    }
  }
  // Swivel base, compression spring, flanges and recessed fixing heads.
  parts.disc(0,seat+.055,ratchetZ,.053,.012,black)
  aluminium.disc(0,seat+.067,ratchetZ,.044,.008,steel)
  parts.disc(0,seat+.075,ratchetZ,.019,.083,black)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    aluminium.disc(.034*Math.cos(a),seat+.075,ratchetZ+.034*Math.sin(a),.005,.003,grey)
    aluminium.disc(0,seat+.081+.012*i,ratchetZ,.024,.004,grey)
    parts.disc(0,seat+.084+.012*i,ratchetZ,.022,.004,black)
  }
  aluminium.disc(0,seat+.154,ratchetZ,.034,.006,grey)
  aluminium.disc(0,seat+.158,ratchetZ,.018,.041,steel)
  const rim=.026+.0055
  function sheave(group:ReturnType<typeof deckBatch>,z:number,y:number){
    // Axle and hub caps. The wheel is one of `wheels`, so that it can turn.
    group.rod([-.022,y,z],[.022,y,z],.009,steel)
    for(const side of [-1,1]){
      group.rod([side*.015,y,z],[side*.018,y,z],.012,grey)
      group.rod([side*.019,y,z],[side*.023,y,z],.008,steel)
    }
  }
  const swivel=new T.Group()
  swivel.name='Motón de carraca'
  swivel.position.set(0,seat,ratchetZ)
  boat.add(swivel)
  const ratchet=deckBatch(swivel,.36,.28)
  sheave(ratchet,0,.213)
  for(const side of [-1,1]){
    ratchet.rod([side*.015,.211,0],[side*.015,.173,0],.007,grey)
  }
  ratchet.finish()
  for(const z of [boomBlock,2.62]){
    spar.disc(0,-.062,z,.009,.038,grey)
    sheave(spar,z,-.073)
  }
  // The sheet lies over both wheels and along the underside of the boom.
  spar.rod([0,-.073+rim,boomBlock],[0,-.073+rim,2.62],.0055,sheet)
  for(const [z,way] of [[boomBlock,-1],[2.62,1]]){
    const arc=(i:number):Point=>[0,-.073+rim*Math.cos(i*Math.PI/10),z+way*rim*Math.sin(i*Math.PI/10)]
    for(let i=0;i<5;i++)spar.rod(arc(i),arc(i+1),.0055,sheet)
  }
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
  const foilParts=deckBatch(rudder,.15,.36)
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
  // Anodised tube with plugged ends, the wear sleeve and the rubber joint.
  helm.loft(turned([0,.009,.04],[0,.059,-.99],[[0,.002],[.003,.011],[.008,.0148],[.016,.016],
    [1.014,.016],[1.022,.0148],[1.028,.011],[1.0312,.002]]),black)
  helm.loft(turned([0,.055,-.932],[0,.059,-.99],[[0,.0162],[.003,.0178],[.007,.0186],
    [.05,.0186],[.054,.0178],[.057,.0162]]),grey)
  helm.loft(turned([0,.066,-.96],[0,.112,-.96],[[0,.002],[.002,.0105],...jointRows(.004,.0105),[.05,.002]]),0x15191c)
  const extension=new T.Group()
  extension.position.set(0,.096,-.96)
  tiller.add(extension)
  const stick=deckBatch(extension,.15,.54)
  // 22 mm carbon tube and a 30 mm foam grip, as on the class extensions.
  const cap:[number,number,number]=[0,.0555,-.9884]
  stick.loft(turned([0,0,0],cap,[[0,.002],[.004,.0085],[.03,.0085],[.034,.0124],[.058,.0124],
    [.063,.011],[.672,.011]]),0x1b1f22)
  stick.loft(turned([0,0,0],cap,gripRows(.664,.99,.015,.0112)),0x353e42)
  stick.finish()
  helm.finish()
  parts.finish()
  aluminium.finish()
  spar.finish()

  // The traveler runs across the stern above the tiller. Two falls lead
  // to the aft boom block. The sheet then runs forward to the ratchet.
  const car=new T.Group()
  const traveler=deckBatch(car,.19,.33)
  traveler.rod([0,0,-.014],[0,0,.014],.026,black)
  traveler.rod([0,0,-.021],[0,0,.021],.009,steel)
  traveler.disc(0,.018,0,.011,.028,steel)
  sheave(traveler,0,.058)
  // Half a turn under the wheel joins the two falls. The car only slides,
  // so the turn is part of it.
  for(let i=0;i<8;i++){
    const arc=(j:number):Point=>[0,.058-rim*Math.sin(j*Math.PI/8),-rim*Math.cos(j*Math.PI/8)]
    traveler.rod(arc(i),arc(i+1),.0055,sheet)
  }
  traveler.finish()
  boat.add(car)
  // The loaded spans end just above the floor. Two and a quarter
  // stationary turns taper inwards instead of stacking on a circle.
  const coil=lines(boat),laid:Point[]=[]
  for(let i=0;i<=90;i++){
    const a=i*Math.PI/20,t=i/90
    const x=.157+(.068-.035*t)*Math.cos(a)+.006*Math.sin(2*a)
    const z=.474+(.103-.039*t)*Math.sin(a)-.024*Math.cos(a)
    const y=.058+.016*Math.max(0,1-i/10)**2+.0006*Math.sin(3*a)
    laid.push([x,y,z])
  }
  coil.run(laid,sheet,.0055)
  coil.finish()
  const segments=6
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.0055,.0055,1,7,1,true),
    cord(0xffffff,2),13*segments)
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
  // Ratchet, the two boom blocks and the traveller block, in one draw.
  const wheels=sheaves(boat,4,'Roldanas de la escota ILCA'),hub=new T.Vector3(),pin=new T.Vector3(),aft=new T.Vector3()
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
    // Each wheel turns by the rope that has run over it since the boom
    // was amidships: one gap at the car, two on the boom and all of it
    // at the ratchet.
    hub.set(car.position.x,car.position.y+.058,car.position.z)
    aft.set(0,-.073,2.62).applyQuaternion(boom.quaternion).add(boom.position)
    const stern=hub.distanceTo(aft)
    wheels.set(0,hub,pin.set(1,0,0),.026,turnOf(stern,.026),.028)
    pin.set(1,0,0).applyQuaternion(boom.quaternion)
    wheels.set(1,aft,pin,.026,-turnOf(2*stern,.026),.028)
    hub.set(0,-.073,boomBlock).applyQuaternion(boom.quaternion).add(boom.position)
    wheels.set(2,hub,pin,.026,-turnOf(2*stern,.026),.028)
    const fore=hub.distanceTo(aft.set(0,seat+.213,ratchetZ))
    // Bisect the change in horizontal direction between the sheet
    // coming down from the boom and the working hand. The half turn
    // underneath the sheave uses that same swivel axis.
    if(hand)lead.set(...hand)
    else lead.set(.128,.069,.366)
    end.set(0,-.073,boomBlock-rim).applyQuaternion(boom.quaternion).add(boom.position)
    const delta=Math.atan2(lead.x-end.x,lead.z-end.z)
    swivel.rotation.y=delta
    wheels.set(3,aft,pin.set(Math.cos(delta),0,-Math.sin(delta)),.026,turnOf(2*stern+fore,.026),.028)
    const dx=rim*Math.sin(delta),dz=rim*Math.cos(delta)
    start.set(-dx,seat+.213,ratchetZ-dz)
    span(4,loose)
    p.copy(start)
    for(let i=1;i<=segments;i++){
      const a=Math.PI*i/segments
      q.set(-dx*Math.cos(a),seat+.213-rim*Math.sin(a),ratchetZ-dz*Math.cos(a))
      segment(9*segments+i-1)
    }
    start.copy(p)
    end.copy(lead)
    span(10,hand?.019*(1-load):.004)
    // Slack drops into the forward footwell. The loose end is illustrative,
    // not yet a simulation of line friction or conserved sheet length.
    start.copy(lead)
    if(hand)end.set(.141*Math.tanh(lead.x*8),.157,.384)
    else end.set(.19,.059,.403)
    span(11,hand?.022:.001)
    start.copy(end)
    end.set(...laid[0])
    span(12,hand?.006:.001)
    rope.instanceMatrix.needsUpdate=true
  }
}
