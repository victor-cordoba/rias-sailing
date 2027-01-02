import {cruiserRig} from './cruiser-shrouds.ts'
import {binnacle,instruments} from './cruiser-instruments.ts'
import {leatherRim} from './cruiser-rim.ts'
import type {State} from './sim.ts'
import {extrusion} from './extrusion.ts'
import {lifebuoy} from './lifebuoy.ts'
import {guards} from './guards.ts'
import {cruiserFrame as frame} from './sections.ts'
import * as T from 'three/webgpu'
import {lines,cord,winch,drumPivot,sheetTurnsKey,type Reach} from './ropework.ts'
import {blockFeet} from './sheet-blocks.ts'
import {sheaves,shells,turnOf} from './sheaves.ts'
import {drum} from './sheet-route.ts'
import {sheetBag} from './j80-cockpit.ts'
import {dryWell} from './dry-well.ts'
import {deckBatch} from './deck.ts'
import {saloon,saloonJoinery} from './cruiser-saloon.ts'

// Original Oceanis 34.1 study. Local metres, bow -Z, waterline Y=0.
// The hull lines, cabin and fittings are illustrative, not builder's plans.
type Point=[number,number,number]
type Section=[number,number,number][]
const ivory=0xf2f0e9,glass=0x101b29,steel=0xb6c5c9,alloy=0x69767e
const caulk=0x49352a,teak=0xab7248,graphite=0x202c33,navy=0x203d50
const pearl=0xc7c4c0,carbon=0x181c22
const oak=0xcfae84,cushion=0xa9adb0
const bulk=saloon.bulk
// Where the coachroof leaves the foredeck, and its height over the deck.
const prow=-3.75
export function roofRise(z:number){
  const t=Math.min(1,Math.max(0,(z-prow)/(saloon.front-prow)))
  return .607*(.02+.98*(1-(1-t)**1.6))
}

function surfaces(boat:T.Group){
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[],paint=new T.Color()
  const pad=0xbecac8,grip:number[]=[],acrylic:number[]=[]
  function vertex(x:number,y:number,z:number,color:number,glazed=false){
    xyz.push(x,y,z)
    grip.push(color===pad?1:0)
    acrylic.push(glazed?1:0)
    paint.setHex(color)
    rgb.push(paint.r,paint.g,paint.b)
  }
  // Each cross section proceeds from the centreline outwards and up.
  // The strip across the centreline, from the last point to its mirror, can
  // be left open, and so can the aft end for a bulkhead of its own.
  function skin(a:number,b:number,count:number,section:(z:number)=>Section,open?:(z:number)=>boolean,bulkhead=false){
    const start=xyz.length/3
    let stride=0
    for(let i=0;i<=count;i++){
      const z=a+(b-a)*i/count,half=section(z)
      stride=2*half.length-1
      const gap=!!open&&i>0&&open(z)&&open(z-(b-a)/count)
      for(const [x,y,color] of half)vertex(x,y,z,color)
      for(let j=half.length-1;j>0;j--){
        const [x,y,color]=half[j]
        vertex(-x,y,z,color)
      }
      if(i)for(let j=0;j<stride;j++){
        if(gap&&j===half.length-1)continue
        const p=start+(i-1)*stride+j,q=start+(i-1)*stride+(j+1)%stride
        indices.push(p,q,p+stride,q,q+stride,p+stride)
      }
    }
    for(const end of bulkhead?[0]:[0,count]){
      const offset=xyz.length/3
      for(let j=0;j<stride;j++){
        const i=3*(start+end*stride+j)
        vertex(xyz[i],xyz[i+1],xyz[i+2],xyz[i+1]<.14?navy:ivory)
      }
      vertex(0,(xyz[3*offset+1]+xyz[3*(offset+(stride-1)/2)+1])*.5,end?b:a,ivory)
      for(let j=0;j<stride;j++){
        const p=offset+j,q=offset+(j+1)%stride
        if(end)indices.push(offset+stride,p,q)
        else indices.push(offset+stride,q,p)
      }
    }
  }
  // The moulded step at the waterline leaves the immersed sections intact.
  // Above the chine use the very same slope for the gelcoat and portlights.
  function flank(w:number,y:number,h:number){
    return w*(.97+.027*(h-.49*y)/(.51*y-.116))
  }
  skin(-4.98,4.98,96,z=>{
    const {beam:w,deck:y,bottom:h}=frame(z)
    const shape:Section=[]
    const chine=.77+.157*(z+4.98)/9.96
    // Hard chine along the whole topside: low at the quarters and climbing
    // toward the stem. The slab above it is flat, the panel below turns in.
    const knuckle=.28+.2*(1-(z+4.98)/9.96)**1.5,edge=flank(w,y,knuckle)
    for(let i=0;i<9;i++){
      const a=i*Math.PI/18
      shape.push([w*chine*Math.sin(a),h+(.12-h)*(1-Math.cos(a)),navy])
    }
    const cove=(z> -4.45&&z<3.91)||(z>4.58&&z<4.85)?0x9b2328:pearl
    shape.push([w*chine,.12,navy],[w*(chine+.006),.139,navy],
      [w*(chine+.008),.143,ivory],[w*(chine+.019),.189,ivory],
      [w*(chine+.020),.192,0x9a9896],[w*(chine+.024),.224,0x8e8d8d],
      [edge-.004,knuckle-.006,pearl],[edge,knuckle+.003,pearl],
      [flank(w,y,y-.165),y-.165,pearl],[flank(w,y,y-.161),y-.161,cove],
      [flank(w,y,y-.138),y-.138,cove],[flank(w,y,y-.134),y-.134,pearl],
      [w*.997,y-.116,pearl],[w,y-.065,pearl],[w,y-.03,ivory],
      [w*.997,y-.006,ivory],[w*.981,y,ivory],[w*.939,y,ivory],
      [w*.936,y,pad],[w*.823,y,pad],[w*.819,y,ivory],[Math.min(saloon.half,w*.8),y,ivory])
    return shape
  },z=>z>saloon.front&&z<saloon.aft)

  // The coachroof grows out of the foredeck: a rounded nose in plan and a
  // crown that climbs ever more gently, level from the saloon aft.
  function cabin(z:number){
    const nose=Math.min(1,Math.max(0,(z-prow)/.95))
    const w=(.754+.47*Math.sin((Math.max(z,-3.38)+3.38)*.39))*Math.max(.03,Math.sqrt(1-(1-nose)**2))
    const t=Math.min(1,Math.max(0,(z-prow)/(saloon.front-prow)))
    return {w,y:frame(z).deck,h:.607*(.02+.98*(1-(1-t)**1.6))}
  }
  skin(prow,bulk,96,z=>{
    const {w,y,h}=cabin(z)
    return [[0,y-.055,ivory],[w,y-.055,ivory],[w,y+.042*h,ivory],
      [.965*w,y+.28*h,ivory],[.96*w,y+.31*h,ivory],[.894*w,y+.736*h,ivory],
      [.89*w,y+.765*h,ivory],[.88*w,y+.80*h,ivory],[.863*w,y+.86*h,ivory],
      [.825*w,y+.924*h,ivory],[.78*w,y+.972*h,ivory],[.704*w,y+h,ivory],[Math.min(saloon.door,.6*w),y+h,ivory]]
  },z=>z>saloon.roof,true)
  // Aft bulkhead of the coachroof, moulded round the companionway.
  const {w,y,h}=cabin(bulk),{door,sill,lintel}=saloon
  const rim=[[w,y-.055],[w,y+.042*h],[.965*w,y+.28*h],[.96*w,y+.31*h],[.894*w,y+.736*h],[.88*w,y+.80*h],
    [.863*w,y+.86*h],[.825*w,y+.924*h],[.78*w,y+.972*h],[.704*w,y+h],[door,y+h]]
  for(const side of [-1,1]){
    const first=xyz.length/3
    for(const [x,v] of rim){
      vertex(side*x,v,bulk,ivory)
      vertex(side*door,Math.min(lintel,Math.max(sill,v)),bulk,ivory)
    }
    for(let i=0;i<rim.length-1;i++){
      const p=first+2*i
      if(side>0)indices.push(p,p+2,p+1,p+1,p+2,p+3)
      else indices.push(p,p+1,p+2,p+1,p+3,p+2)
    }
  }
  const foot=xyz.length/3
  for(const [x,v] of [[-w,y-.055],[w,y-.055],[door,sill],[-door,sill]])vertex(x,v,bulk,ivory)
  indices.push(foot,foot+1,foot+2,foot,foot+2,foot+3)

  // Each strip runs aft along the curved surface. The outer lip stands
  // proud of the seal and lens, catching a highlight even from the helm.
  function pane(side:number,front:number,rear:number,roof:boolean){
    const first=xyz.length/3,n=roof?52:22
    const lip=roof?carbon:0xa8a6a2
    const rows=[[0,.002,lip],[.038,.013,lip],[.081,.015,0xe3dfd9],
      [.113,.008,carbon],[.164,.007,glass],[.836,.007,0x243543],
      [.887,.008,carbon],[.919,.015,alloy],[.962,.013,lip],[1,.002,lip]]
    const stride=rows.length
    for(let i=0;i<=n;i++){
      const t=i/n,edge=Math.min(t,1-t),radius=Math.max(0,1-edge*25)**2
      for(let j=0;j<stride;j++){
        const [v,offset,tint]=rows[j]
        const z=front+t*(rear-front)-(roof?v*(.11+.128*t):0)
        const glazed=i>0&&i<n&&j>=4&&j<=5
        const color=!i||i===n?lip:roof&&!glazed?carbon:tint
        if(roof){
          const {w,y,h}=cabin(z)
          const opening=(.12+.88*Math.min(1,t*4))*(1-.21*radius)
          const f=.517+(v-.5)*.412*opening
          vertex(side*(w*(.96-.066*(f-.31)/.426)+offset),y+f*h,z,color,glazed)
        }else{
          const {beam,deck}=frame(z),y=.686+(v-.5)*.248*(1-.27*radius)
          vertex(side*(flank(beam,deck,y)+offset),y,z,color,glazed)
        }
        if(i&&j){
          const p=first+(i-1)*stride+j-1,q=p+stride
          if(side>0)indices.push(p,p+1,q,p+1,q+1,q)
          else indices.push(p,q,p+1,p+1,q,q+1)
        }
      }
    }
  }
  for(const side of [-1,1]){
    pane(side,-3.19,-2.36,false)
    pane(side,-1.11,.04,false)
    pane(side,-1.62,bulk-.08,true)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('deckGrip',new T.Float32BufferAttribute(grip,1))
  geo.setAttribute('acrylic',new T.Float32BufferAttribute(acrylic,1))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const shell=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.045}))
  shell.name='Crucero · carena y cubierta'
  shell.userData.topsides=true
  boat.add(shell)
}

type Parts=ReturnType<typeof deckBatch>
function foil(parts:Parts,rings:number[][]){
  parts.loft(rings.map(([y,lead,chord,width])=>
    Array.from({length:22},(_,i):Point=>{
      const a=i*Math.PI/11,t=.5-.5*Math.cos(a)
      return [-width*Math.sin(a)*(1.35-t),y,lead+chord*t]
    })),navy)
}

function joinery(boat:T.Group,deck:Parts,metal:Parts,rig:ReturnType<typeof lines>,turns:Record<string,Reach>){
  function boards(x:number,y:number,z:number,w:number,d:number,count:number){
    const step=w/count
    deck.box(x,y-.023,z,w,.037,d,caulk)
    for(let i=0;i<count;i++){
      const shade=[0xaa825e,0xb18d67,0xa47a58,0xb78f6b,0xaa805e][(i*3)%5]
      deck.box(x-w/2+step*(i+.5),y,z,step-.005,.012,d-.014,shade,'plank')
    }
  }
  // Teak cockpit sole, folding table and the way below.
  boards(0,1.078,3.27,1.21,2.9,14)
  for(const side of [-1,1])boards(.973*side,1.078,4.081,.716,1.253,8)
  metal.disc(0,1.084,2.14,.093,.02,alloy)
  metal.disc(0,1.1,2.14,.035,.54,steel)
  // Moulded aft support, teak pocket and hand rail of the folding table.
  deck.panel(0,1.081,2.68,.388,.568,.394,.047,ivory)
  deck.panel(0,1.437,2.874,.256,.012,.152,.023,alloy,'aft')
  deck.panel(0,1.437,2.885,.235,.009,.127,.018,ivory,'aft')
  deck.panel(0,1.399,2.893,.227,.024,.049,.01,teak,'aft')
  for(const s of [-1,1])metal.disc(s*.151,1.649,2.874,.012,.068,steel)
  metal.rod([-.151,1.716,2.874],[.151,1.716,2.874],.012,steel)
  // White moulded top with a board let into it, as on the real boat.
  deck.panel(0,1.61,2.45,.463,.05,.95,.021,ivory)
  deck.box(0,1.661,2.45,.3,.006,.66,oak)
  // Hatch slid forward on its runners, as far as the next one lets it.
  const slid=bulk-1.5
  deck.panel(0,1.644,.692+slid,.82,.072,.924,.048,ivory)
  deck.panel(0,1.715,.692+slid,.76,.022,.84,.036,glass,'top',true)
  deck.panel(0,1.732,1.092+slid,.751,.04,.06,.023,graphite)
  metal.panel(0,1.664,1.156+slid,.093,.012,.04,.012,alloy,'aft')
  for(const side of [-1,1])metal.box(side*.392,1.653,bulk-.18,.02,.022,.35,alloy)
  saloonJoinery(deck,metal)
  // The forward hatch lies on the slope of the coachroof, so it is built
  // level in a frame of its own and then laid on the moulding.
  const bed=new T.Group(),step=.3
  bed.position.set(0,1.04+roofRise(-2.07)-.007,-2.07)
  bed.rotation.x=-Math.atan((roofRise(-2.07+step)-roofRise(-2.07-step))/(2*step))
  boat.add(bed)
  const sloped=deckBatch(bed,.035,.57)
  for(const [on,level,z,w,d] of [[sloped,0,0,.69,.64],[deck,1.64,-.5,.52,.53]] as [Parts,number,number,number,number][]){
    on.panel(0,level,z,w,.038,d,.047,alloy)
    on.panel(0,level+.036,z,w-.045,.016,d-.045,.034,glass,'top',true)
    for(const side of [-1,1]){
      const x=side*w*.31
      on.rod([x-.043,level+.04,z-d*.46],[x+.043,level+.04,z-d*.46],.014,steel)
      on.panel(x,level+.051,z+d*.34,.082,.014,.028,.011,graphite)
    }
  }
  sloped.finish()

  for(const side of [-1,1]){
    const x=side*.96
    deck.panel(side*.392,1.18,bulk+.02,.044,.465,.044,.012,ivory)
    // Matching opening ports on the aft face of the coachroof.
    deck.panel(side*.844,1.558,bulk-.003,.307,.019,.126,.033,carbon,'aft')
    deck.panel(side*.844,1.558,bulk+.014,.269,.01,.092,.026,0x1c3046,'aft',true)
    for(const dx of [-.085,.085])metal.box(side*.844+dx,1.596,bulk+.027,.038,.012,.012,steel)
    // Folded leaf of the table, in pale oak.
    deck.box(side*.225,1.475,2.45,.02,.3,.87,oak)
    // Bench lids, rounded coamings and a pad for the sheet winch.
    deck.panel(x,1.032,2.602,.702,.44,1.64,.063,ivory)
    // White moulded bench under a grey cushion, not a teak lid.
    deck.panel(x,1.46,2.602,.6,.041,1.56,.034,cushion)
    deck.panel(side*1.345,1.031,2.573,.234,.706,1.745,.101,ivory)
    const inward=side>0?'port':'starboard'
    for(const z of [2.16,2.95]){
      deck.panel(side*1.231,1.605,z,.193,.043,.78,.041,0xada99f,inward)
      deck.panel(side*1.194,1.605,z,.18,.022,.766,.038,0xcbc7bf,inward)
      metal.panel(side*.61,1.369,z,.075,.007,.072,.028,alloy,inward)
      metal.rod([side*.605,1.369,z],[side*.59,1.369,z],.021,steel)
      metal.box(side*.588,1.368,z,.006,.011,.022,graphite)
    }
    for(const z of [1.98,2.6,3.2])metal.box(side*1.147,1.503,z,.068,.01,.092,steel)
    for(const z of [-1.5,-.3,.89])metal.disc(side*.779,1.604,z,.019,.102,steel)
    metal.rod([side*.779,1.706,-1.5],[side*.779,1.706,.89],.017,steel)
    // Wheel pedestal and recessed instrument display.
    const hx=.99*side
    deck.panel(hx,1.034,3.544,.312,.061,.337,.053,ivory)
    deck.panel(hx,1.089,3.544,.245,.686,.254,.058,ivory)
    metal.panel(hx,1.701,3.67,.203,.026,.162,.035,alloy,'aft')
    metal.rod([hx,1.7,3.68],[hx,1.7,3.825],.042,steel)
    deck.panel(hx,1.745,3.55,.288,.127,.144,.036,ivory)
    binnacle(deck,metal,hx)
    // The fixed stainless binnacle arch sits clear of the rotating rim.
    for(const k of [-1,1])metal.disc(hx+k*.102,1.864,3.531,.012,.107,steel)
    metal.loft(Array.from({length:15},(_,i)=>{
      const a=Math.PI*i/14
      return Array.from({length:10},(_,j):Point=>{
        const t=Math.PI*j/5,r=.102+.012*Math.cos(t)
        return [hx+r*Math.cos(a),1.971+r*Math.sin(a),3.531+.012*Math.sin(t)]
      })
    }),steel)
    // Aft lockers and stainless mooring cleats.
    deck.panel(side*1.446,1.03,4.402,.236,.409,.698,.042,ivory)
    // The seat starts behind the calves of whoever stands at the wheel.
    deck.box(side*1.056,1.423,4.492,.561,.031,.252,ivory)
    deck.panel(side*1.056,1.435,4.492,.561,.021,.252,.025,ivory)
    for(let j=0;j<4;j++){
      deck.panel(side*1.056,1.455,4.408+j*.056,.533,.012,.052,.008,j%2?0xb18d67:0xaa825e)
    }
    metal.disc(side*.826,1.081,4.509,.023,.331,steel)
    metal.disc(side*.826,1.084,4.509,.043,.008,alloy)
    for(const z of [-3.82,.26,3.842]){
      const f=frame(z),px=side*(f.beam-.193),y=f.deck
      metal.box(px,y+.015,z,.097,.031,.31,alloy)
      for(const d of [-.063,.063])metal.disc(px,y+.03,z+d,.024,.064,steel)
      metal.rod([px,y+.094,z-.183],[px,y+.094,z+.183],.019,steel)
    }
    // Open cloth bag below the bank of rope clutches.
    sheetBag(deck,metal,side,side*.528,.55,bulk-.094,.62)
    // Two self-tailing winches each side.
    const line=side<0?0x9b413b:0x2c7690
    for(const [wx,wy,wz] of [[side*1.345,1.747,2.97],[side*.596,1.655,bulk-.2]]){
      deck.disc(wx,wy-.012,wz,.121,.052,ivory)
      metal.disc(wx,wy+.04,wz,.112,.03,0x1c2023)
      metal.disc(wx,wy+.07,wz,.078,.01,0x2a2f33)
      metal.disc(wx,wy+.08,wz,.073,.122,0x1c2023)
      // Red line between the jaws of the self-tailer.
      metal.disc(wx,wy+.186,wz,.083,.014,0xb3261e)
      if(wz>bulk){
        const crown=deckBatch(drumPivot(boat,drum(true,side),side),.47,.3,.013)
        turns[sheetTurnsKey(side)]=winch(metal,rig,drum(true,side),.073,[],line,4,true,crown)
        crown.finish()
      }
      else winch(metal,rig,[wx,wy+.08,wz],.073,[[side*.646,1.695,bulk-.748],[side*.646,1.696,bulk-.678]],0xcdc6b6,4,true)
    }
    blockFeet(metal,true,side)
  }
  lifebuoy(deck,metal,true)
  // Stowed swim platform and rubber seal on the transom.
  deck.panel(0,.622,4.978,2.526,.013,.783,.064,graphite,'aft')
  deck.panel(0,.622,4.99,2.488,.018,.742,.053,ivory,'aft')
  for(const side of [-1,1]){
    const x=side*.893
    metal.panel(x,.267,5.006,.239,.014,.072,.013,alloy,'aft')
    metal.rod([x-.096,.25,5.023],[x+.096,.25,5.023],.018,steel)
    for(const dx of [-.093,.093])metal.rod([x+dx,.284,5.017],[x+dx,.284,5.023],.006,steel)
    metal.rod([side*.16,.899,5.006],[side*.16,.899,5.043],.013,steel)
  }
  metal.rod([-.16,.899,5.042],[.16,.899,5.042],.013,steel)
}

function standingRig(deck:Parts,metal:Parts,boom:T.Group,rig:ReturnType<typeof lines>){
  // Fractional sloop with two pairs of swept spreaders. As on the real
  // boat there is no backstay, which leaves the helms clear.
  metal.disc(0,1.647,-1.1,.14,.076,alloy)
  metal.loft(extrusion(.071,.105,[1.723,13.915],(u,v,t)=>[u,t,-1.1+v]),steel)
  deck.box(0,13.94,-1.1,.15,.05,.222,graphite)
  metal.disc(0,13.965,-1.1,.008,.277,alloy)
  metal.rod([0,1.32,-4.94],[0,12.82,-1.1],.012,alloy)
  const spar=deckBatch(boom,.39,.33)
  // The boom starts clear of the mast, on a toggle and its pin.
  spar.loft(extrusion(.056,.074,[.19,4.22],(u,v,t)=>[-u,v,t]),steel)
  spar.box(0,0,.193,.10,.13,.014,graphite)
  for(const y of [-.03,.03])spar.box(0,y,.148,.036,.014,.09,alloy)
  spar.rod([0,-.056,.134],[0,.056,.134],.011,alloy)
  spar.rod([0,-.815,0],[0,-.064,1.045],.032,alloy)
  spar.rod([0,-.815,0],[0,-.491,.449],.046,steel)
  spar.box(0,-.101,1.08,.118,.13,.116,graphite)
  // Eyes for the two blocks of the mainsheet, which hang and swivel in `sheet`.
  for(const x of [-.039,.039])spar.rod([x,-.16,1.08],[x,-.178,1.08],.008,alloy)
  spar.box(0,0,4.242,.118,.152,.057,graphite)
  spar.finish()
  // Tapered moulding over the anchor roller. Stations run aft, ending
  // between the pulpit feet. The bobstay keeps its existing stem fitting.
  deck.loft([[-5.79,.001,1.239,1.241],[-5.785,.067,1.19,1.294],
    [-5.762,.078,1.177,1.306],[-5.707,.084,1.168,1.311],
    [-5.14,.132,1.087,1.312],[-4.906,.16,1.066,1.312],
    [-4.685,.117,1.064,1.263],[-4.59,.08,1.062,1.187]].map(([z,w,b,h]):Point[]=>[
      [.86*w,h,z],[w,h-(h-b)*.12,z],[w,b+(h-b)*.14,z],[.75*w,b,z],
      [-.75*w,b,z],[-w,b+(h-b)*.14,z],[-w,h-(h-b)*.12,z],[-.86*w,h,z]
    ]),pearl)
  metal.rod([0,.69,-4.961],[0,1.205,-5.711],.022,steel)
  metal.rod([-.097,1.26,-5.69],[.097,1.26,-5.69],.034,alloy)
  metal.rod([-.103,1.26,-5.69],[.103,1.26,-5.69],.012,steel)
  metal.rod([-.056,1.338,-5.617],[.056,1.338,-5.617],.031,steel)
  for(const side of [-1,1])metal.panel(side*.058,1.305,-5.512,.012,.073,.343,.005,alloy)
  metal.disc(0,1.17,-4.213,.085,.154,alloy)
  for(const side of [-1,1]){
    // The mainsail guard reads the same wires from `cruiserRig`.
    const [lower,upper,base]=[cruiserRig.lower,cruiserRig.upper,cruiserRig.base].map(([x,y,z]):Point=>[side*x,y,z])
    metal.box(base[0],1.063,base[2],.064,.044,.241,alloy)
    for(const tip of [lower,upper])metal.rod([0,tip[1],-1.1],tip,.031,steel)
    metal.rod(base,lower,.009,alloy)
    metal.rod(lower,upper,.008,alloy)
    metal.rod(upper,[0,12.82,-1.1],.008,alloy)
    metal.rod(base,[0,6.04,-1.1],.007,alloy)
    metal.rod(lower,[0,9.55,-1.1],.007,alloy)
    for(let i=0;i<3;i++){
      const x=side*(.49+i*.078),line=[0xc3b36f,0x347c92,0xa24836][i]
      const end:Point[]=[[side*.092,13.7-i*.49,-1.1+i*.017],[side*.125,1.804,-1.1+i*.066],
        [side*.155,1.787,-1.064+i*.066],[x,1.687,-.419],[x,1.695,bulk-.748]]
      if(i!==2)end.push([x,1.691,bulk-.636],[x,1.659,bulk-.595],[x,1.656,bulk-.564])
      rig.run(end,line)
      metal.disc(x,1.647,-.419,.028,.064,alloy)
      metal.disc(side*.127,1.647,-1.1+i*.066,.023,.135,alloy)
      deck.box(x,1.697,bulk-.768,.052,.08,.204,graphite)
      metal.box(x,1.738,bulk-.768,.03,.017,.16,alloy)
    }
    metal.disc(side*.738,1.647,-.02,.055,.065,alloy)
    // Post of the stand-up block. Its wheel and plates are in `sheet`.
    deck.disc(side*.738,1.712,-.02,.017,.05,graphite)
    const [x,y,z]=guards(metal,side,true)
    deck.box(x,y-.063,z,.049,.071,.114,side===1?0x17836e:0xb33928)
  }
}

function steering(parent:T.Group,side:number,grip:T.Mesh){
  const wheel=new T.Group(),blade=new T.Group()
  parent.add(wheel,blade)
  wheel.add(grip)
  wheel.position.set(side*.99,1.70,3.82)
  blade.position.set(side*.908,0,4.133)
  const helm=deckBatch(wheel,.16,.31),rudder=deckBatch(blade,.08,.42)
  // Three swept Y spokes and a black rim. The fork section flattens
  // toward the hub and each stem overlaps its two outer blades.
  const rim=(a:number,r:number):Point[]=>Array.from({length:10},(_,j):Point=>{
    const t=j*Math.PI/5,rho=.435+r*Math.cos(t)
    return [rho*Math.cos(a),rho*Math.sin(a),r*Math.sin(t)]
  })
  helm.loft(Array.from({length:5},(_,i)=>rim(Math.PI/2+(i-2)*.0185,.015)),0xc6b396)
  for(const k of [-1,1])
    helm.loft([rim(Math.PI/2+.04*k-.002,.0151),rim(Math.PI/2+.04*k+.002,.0151)],0x693b24)
  function spoke(a:number,b:number,r0:number,r1:number,w0:number,w1:number){
    const x=r0*Math.cos(a),y=r0*Math.sin(a)
    const dx=r1*Math.cos(b)-x,dy=r1*Math.sin(b)-y,length=Math.hypot(dx,dy)
    // The outer fork flattens into a 2.7 mm tongue. Bring it into the
    // aft side of the leather, between the thumb and curled fingertips.
    const fork=r1>.4,stations=fork?[0,.32,.73,1]:[0,.14,.8,1]
    helm.loft(stations.map(t=>Array.from({length:8},(_,j):Point=>{
      const angle=j*Math.PI/4,d=(w0+t*(w1-w0))*Math.cos(angle)/length
      const tip=fork&&t>=.73
      const z=tip?.00775:-.018*(1-(r0+(r1-r0)*t)/.435)
      return [x+dx*t-d*dy,y+dy*t+d*dx,z-(tip?.00135:.01)*Math.sin(angle)]
    })),carbon)
  }
  for(let i=0;i<3;i++){
    const a=Math.PI/2+i*2*Math.PI/3
    spoke(a,a,.041,.259,.023,.012)
    for(const k of [-1,1])spoke(a,a+k*.345,.246,.435,.013,.009)
  }
  helm.rod([0,0,-.037],[0,0,.028],.068,alloy)
  helm.rod([0,0,.028],[0,0,.033],.054,steel)
  helm.rod([0,0,.033],[0,0,.036],.033,graphite)
  for(let i=0;i<6;i++){
    const x=.043*Math.cos(i*Math.PI/3),y=.043*Math.sin(i*Math.PI/3)
    helm.rod([x,y,.033],[x,y,.036],.006,carbon)
    helm.box(x,y,.036,.007,.002,.0015,steel)
  }
  helm.finish()
  rudder.disc(0,-.313,0,.046,.45,alloy)
  foil(rudder,[[-.13,-.09,.51,.047],[-.39,-.04,.492,.045],
    [-1.27,.176,.33,.028],[-1.39,.235,.265,.023],[-1.43,.326,.085,.013]])
  rudder.finish()
  blade.rotation.order='ZXY'
  blade.rotation.z=side*.173
  return (helm:number)=>{
    wheel.rotation.z=helm*2.36
    blade.rotation.y=-helm*.58
  }
}

// One dynamic draw for the mainsheet. On each side the rope leaves the
// becket of the deck block, turns over the wheel under the boom, comes
// back down, turns under the deck wheel and leads aft to the roof winch.
// Use the local boom rotation only: the boat group carries heel and pitch.
const groove=.027,lay=groove+.007
function sheet(boat:T.Group,boom:T.Group){
  const steps=7,over=6,under=5,each=2*steps+over+under+1
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.007,.007,1,7,1,true),
    cord(0xd8b369,3),2*each)
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rope.frustumCulled=false
  boat.add(rope)
  const wheels=sheaves(boat,4,'Roldanas de la mayor Oceanis'),cases=shells(boat,4,'Motones de la mayor Oceanis')
  const braid=rope.material as T.MeshStandardMaterial
  const pose=new T.Object3D(),axis=new T.Vector3(0,1,0),delta=new T.Vector3()
  const p=new T.Vector3(),q=new T.Vector3(),low=new T.Vector3(),high=new T.Vector3()
  const u=new T.Vector3(),e=new T.Vector3(),pin=new T.Vector3(),lead=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  let index=0
  function segment(flip=false){
    if(flip)delta.subVectors(p,q)
    else delta.subVectors(q,p)
    pose.position.lerpVectors(p,q,.5)
    pose.scale.set(1,delta.length()+.001,1)
    pose.quaternion.setFromUnitVectors(axis,delta.normalize())
    pose.updateMatrix()
    rope.setMatrixAt(index++,pose.matrix)
    p.copy(q)
  }
  function fall(from:T.Vector3,to:T.Vector3,sag:number,flip:boolean){
    p.copy(from)
    for(let i=1;i<=steps;i++){
      const f=i/steps
      q.lerpVectors(from,to,f)
      q.y-=sag*f*(1-f)
      segment(flip)
    }
  }
  return (load:number)=>{
    index=0
    const sag=.27*Math.max(0,1-4*load)
    let run=0
    for(const side of [-1,1]){
      low.set(side*.738,1.8,-.02)
      high.set(side*.039,-.215,1.08).applyQuaternion(boom.quaternion).add(boom.position)
      const gap=high.distanceTo(low)
      u.subVectors(high,low).divideScalar(gap)
      // Both wheels lie in the plane of the falls, one fall ahead of the other.
      e.set(0,0,1).addScaledVector(u,-u.z).normalize()
      pin.crossVectors(u,e)
      a.copy(low).addScaledVector(u,1.62*groove)
      b.copy(high).addScaledVector(e,lay)
      fall(a,b,sag,false)
      for(let i=1;i<=over;i++){
        const t=Math.PI*i/over
        q.copy(high).addScaledVector(e,lay*Math.cos(t)).addScaledVector(u,lay*Math.sin(t))
        segment()
      }
      a.copy(low).addScaledVector(e,-lay)
      b.copy(p)
      fall(b,a,sag,true)
      // Leave the deck wheel where the rope already points at the winch.
      lead.set(side*.678,1.775,.87).sub(low)
      const turn=Math.atan2(lead.dot(e),-lead.dot(u))
      for(let i=1;i<=under;i++){
        const t=turn*i/under
        q.copy(low).addScaledVector(e,-lay*Math.cos(t)).addScaledVector(u,-lay*Math.sin(t))
        segment(true)
      }
      q.set(side*.678,1.775,.87)
      segment(true)
      const k=side<0?0:2
      wheels.set(k,high,pin,groove,turnOf(gap,groove),.02)
      wheels.set(k+1,low,pin,groove,-turnOf(2*gap,groove),.02)
      cases.set(k,high,pin,u,groove,.02)
      cases.set(k+1,low,pin,u,groove,.02)
      run+=gap
    }
    // The rope runs through as the boom swings: one texture offset, with
    // the falls that come down laid the other way round.
    braid.map!.offset.y=braid.bumpMap!.offset.y=(run/.1)%1
    rope.instanceMatrix.needsUpdate=true
  }
}

export function buildCruiser(boat:T.Group,tiller:T.Group,boom:T.Group){
  surfaces(boat)
  const deck=deckBatch(boat,.035,.57),metal=deckBatch(boat,.47,.3,.013)
  foil(deck,[[-.33,-1.09,1.66,.147],[-.57,-1.03,1.59,.121],
    [-1.735,-.513,1.071,.091],[-1.757,-.797,1.612,.165],
    [-1.89,-.826,1.752,.188],[-1.978,-.775,1.664,.13],[-2,-.662,1.477,.018]])
  const running=lines(boat),turns:Record<string,Reach>={}
  joinery(boat,deck,metal,running,turns)
  standingRig(deck,metal,boom,running)
  Object.assign(running.finish().userData,turns)
  const {door,sill,lintel,roof}=saloon
  dryWell(boat,[deck.finish(),metal.finish()],{door,sill,top:lintel+.02,face:bulk-.02,roof:roof-.02})
  tiller.position.set(0,0,0)
  tiller.rotation.set(0,0,0)
  const rim=leatherRim()
  const port=steering(tiller,-1,rim),starboard=steering(tiller,1,rim.clone()),trim=sheet(boat,boom)
  const read=instruments(boat)
  return (helm:number,load:number,_board?:number,_lift?:number,_hand?:Point,state?:Pick<State,'heading'|'speed'>)=>{
    port(helm)
    starboard(helm)
    trim(load)
    if(state)read(state)
  }
}
