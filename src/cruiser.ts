import * as T from 'three/webgpu'
import {lines,cord,fairlead,sheetLead,winch} from './ropework.ts'
import {batch} from './deck.ts'

// Original Oceanis 34.1 study. Local metres, bow -Z, waterline Y=0.
// The hull lines, cabin and fittings are illustrative, not builder's plans.
type Point=[number,number,number]
type Section=[number,number,number][]
const ivory=0xf2f0e9,glass=0x142d3a,steel=0xb6c5c9,alloy=0x69767e
const caulk=0x49352a,teak=0xab7248,graphite=0x202c33,navy=0x203d50

// A fine entry with a low chine widening into a broad, nearly upright stern.
function frame(z:number){
  const t=(z+4.98)/9.96
  const beam=1.785-(t<.625?1.758*(1-t/.625)**2.25:.241*((t-.625)/.375)**2)
  const deck=1.04+.217*(Math.max(0,-1.4-z)/3.58)**2
  const bottom=-.51+.55*(Math.abs(z+.6)/(z<-.6?4.38:5.58))**2.4
  return {beam,deck,bottom}
}

function surfaces(boat:T.Group){
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[],paint=new T.Color()
  function vertex(x:number,y:number,z:number,color:number){
    xyz.push(x,y,z)
    paint.setHex(color)
    rgb.push(paint.r,paint.g,paint.b)
  }
  // Each cross section proceeds from the centreline outwards and up.
  function skin(a:number,b:number,count:number,section:(z:number)=>Section){
    const start=xyz.length/3
    let stride=0
    for(let i=0;i<=count;i++){
      const z=a+(b-a)*i/count,half=section(z)
      stride=2*half.length-1
      for(const [x,y,color] of half)vertex(x,y,z,color)
      for(let j=half.length-1;j>0;j--){
        const [x,y,color]=half[j]
        vertex(-x,y,z,color)
      }
      if(i)for(let j=0;j<stride;j++){
        const p=start+(i-1)*stride+j,q=start+(i-1)*stride+(j+1)%stride
        indices.push(p,q,p+stride,q,q+stride,p+stride)
      }
    }
    for(const end of [0,count]){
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
  skin(-4.98,4.98,96,z=>{
    const {beam:w,deck:y,bottom:h}=frame(z)
    const shape:Section=[]
    const chine=.77+.157*(z+4.98)/9.96
    for(let i=0;i<9;i++){
      const a=i*Math.PI/18
      shape.push([w*chine*Math.sin(a),h+(.12-h)*(1-Math.cos(a)),navy])
    }
    shape.push([w*chine,.12,navy],[w*(chine+.006),.139,navy],
      [w*(chine+.012),.15,ivory],[w*(chine+.02),.19,ivory],
      [w*(chine+.025),.195,0x607f88],[w*(chine+.028),.215,0x607f88],
      [w*(chine+.032),.22,0xc9d7d7],[w*.97,y*.49,0xd7e1e1],
      [w*.997,y-.116,0xeaf0ed],[w*.998,y-.107,navy],
      [w,y-.065,navy],[w,y-.056,ivory],[w,y-.024,ivory],
      [w*.997,y-.006,ivory],[w*.981,y,ivory],[w*.939,y,ivory],
      [w*.936,y,0xbecac8],[w*.823,y,0xbecac8],[w*.819,y,ivory])
    return shape
  })

  // The coachroof narrows towards the foredeck. Its glazing is inset between
  // two moulded lips and interrupted by structural mullions.
  skin(-3.38,1.07,76,z=>{
    const w=.754+.47*Math.sin((z+3.38)*.39)
    const rise=Math.min(1,(z+3.38)*1.19+.11)
    const y=frame(z).deck,h=.607*rise
    const port=z> -2.78&&z<.95&&Math.abs(z+1.52)>.048&&Math.abs(z-.12)>.05
    const lower=port?glass:ivory,upper=port?0x2d5361:ivory
    return [[0,y-.055,ivory],[w,y-.055,ivory],[w,y+.042*h,ivory],
      [.965*w,y+.28*h,ivory],[.96*w,y+.31*h,lower],[.894*w,y+.736*h,upper],
      [.89*w,y+.765*h,ivory],[.88*w,y+.80*h,ivory],[.863*w,y+.86*h,ivory],
      [.825*w,y+.924*h,ivory],[.78*w,y+.972*h,ivory],[.704*w,y+h,ivory]]
  })

  // Flush hull windows follow the curvature of the topsides.
  for(const side of [-1,1]){
    for(const [front,rear] of [[-3.07,-2.12],[-1.42,-.09],[.02,.87],[2.02,3.13]]){
      const start=xyz.length/3
      for(let j=0;j<=24;j++){
        const t=j/24,z=front+(rear-front)*t
        const {beam,deck}=frame(z)
        const round=.048*Math.max(0,1-12*Math.min(t,1-t))
        const edge=j===0||j===24
        for(const [v,color] of [[.595+round,graphite],[.622+round,glass],[.753-round,0x345667],[.78-round,graphite]]){
          const w=beam*(.97+.027*(v-.49)/(.51-.116/deck))+.006
          vertex(side*w,v*deck,z,edge?graphite:color)
        }
        if(j)for(let k=0;k<3;k++){
          const p=start+4*(j-1)+k
          if(side>0)indices.push(p,p+1,p+4,p+1,p+5,p+4)
          else indices.push(p,p+4,p+1,p+1,p+4,p+5)
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const shell=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.045}))
  shell.name='Crucero · carena y cubierta'
  boat.add(shell)
}

type Parts=ReturnType<typeof batch>
function foil(parts:Parts,rings:number[][]){
  parts.loft(rings.map(([y,lead,chord,width])=>
    Array.from({length:22},(_,i):Point=>{
      const a=i*Math.PI/11,t=.5-.5*Math.cos(a)
      return [-width*Math.sin(a)*(1.35-t),y,lead+chord*t]
    })),navy)
}

function joinery(deck:Parts,metal:Parts,rig:ReturnType<typeof lines>){
  function boards(x:number,y:number,z:number,w:number,d:number,count:number){
    const step=w/count
    deck.box(x,y-.023,z,w,.037,d,caulk)
    for(let i=0;i<count;i++){
      const shade=[0xae794e,0xb28257,0xa66f49,0xb68359,0xa9764d][(i*3)%5]
      deck.box(x-w/2+step*(i+.5),y,z,step-.005,.012,d-.014,shade)
    }
  }
  // Teak cockpit sole, folding table and a glazed companionway.
  boards(0,1.078,2.91,1.21,3.62,14)
  for(const side of [-1,1])boards(.973*side,1.078,4.081,.716,1.253,8)
  for(const z of [1.76,2.51]){
    metal.disc(0,1.084,z,.093,.02,alloy)
    metal.disc(0,1.1,z,.035,.54,steel)
  }
  boards(0,1.657,2.13,.423,1.27,5)
  deck.box(0,1.632,2.13,.463,.033,1.308,teak)
  deck.box(0,1.356,1.086,.796,.619,.045,graphite)
  deck.box(0,1.36,1.117,.701,.544,.034,glass)
  deck.box(0,1.692,.692,.82,.08,.924,ivory)
  deck.box(0,1.742,.692,.76,.022,.84,glass)
  deck.box(0,1.747,1.12,.789,.042,.057,teak)
  for(const [z,w,d] of [[-2.07,.69,.64],[-.5,.52,.53]]){
    deck.box(0,1.672,z,w,.054,d,alloy)
    deck.box(0,1.706,z,w-.054,.024,d-.054,glass)
  }

  for(const side of [-1,1]){
    const x=side*.96
    deck.box(side*.411,1.372,1.118,.035,.61,.044,teak)
    metal.rod([side*.24,1.757,1.146],[side*.24,1.57,1.146],.013,steel)
    deck.box(side*.22,1.516,2.13,.022,.218,1.215,teak)
    for(let i=0;i<2;i++)deck.box(side*.232,1.47+i*.074,2.13,.005,.004,1.209,caulk)
    // Bench lids, rounded coamings and a pad for the sheet winch.
    deck.box(x,1.255,2.242,.702,.44,2.36,ivory)
    boards(x,1.495,2.242,.635,2.33,8)
    deck.box(side*1.345,1.36,2.235,.225,.642,2.42,ivory)
    deck.rod([side*1.345,1.665,1.11],[side*1.345,1.665,3.32],.115,ivory)
    deck.box(side*1.224,1.62,2.23,.036,.167,2.206,0x4c6370)
    for(const z of [1.35,2.21,3.11])metal.box(side*1.222,1.503,z,.069,.01,.09,steel)
    for(const z of [-1.84,-.84,.17])metal.disc(side*.779,1.604,z,.019,.102,steel)
    metal.rod([side*.779,1.706,-1.84],[side*.779,1.706,.17],.017,steel)
    // Wheel pedestal and recessed instrument display.
    const hx=.99*side
    deck.box(hx,1.41,3.544,.232,.755,.24,ivory)
    metal.box(hx,1.701,3.668,.203,.162,.055,alloy)
    metal.rod([hx,1.7,3.68],[hx,1.7,3.825],.042,steel)
    deck.box(hx,1.813,3.55,.322,.195,.183,graphite)
    deck.box(hx,1.821,3.645,.272,.133,.012,0x377686)
    for(const offset of [-.11,-.07,-.03,.01,.05,.09]){
      deck.box(hx+offset,1.734,3.646,.019,.01,.012,steel)
    }
    metal.disc(hx,1.91,3.55,.079,.019,alloy)
    deck.disc(hx,1.93,3.55,.065,.031,glass)
    // Aft lockers and stainless mooring cleats.
    deck.box(side*1.446,1.243,4.402,.236,.407,.698,ivory)
    boards(side*1.446,1.464,4.402,.21,.679,3)
    for(const z of [-3.82,.26,3.842]){
      const f=frame(z),px=side*(f.beam-.193),y=f.deck
      metal.box(px,y+.015,z,.097,.031,.31,alloy)
      for(const d of [-.063,.063])metal.disc(px,y+.03,z+d,.024,.064,steel)
      metal.rod([px,y+.094,z-.183],[px,y+.094,z+.183],.019,steel)
    }
    // Open cloth bag below the bank of rope clutches.
    deck.box(side*.592,1.386,1.273,.273,.363,.019,0x303f50)
    for(const k of [-1,1])deck.box(side*.592+k*.129,1.386,1.169,.016,.363,.195,0x283846)
    deck.box(side*.592,1.562,1.277,.277,.023,.02,0x627381)
    metal.disc(side*.592,1.21,1.173,.021,.01,steel)
    // Two self-tailing winches each side.
    const line=side<0?0x9b413b:0x2c7690
    for(const [wx,wy,wz] of [[side*1.345,1.747,2.97],[side*.596,1.655,.87]]){
      deck.disc(wx,wy-.012,wz,.121,.052,ivory)
      metal.disc(wx,wy+.04,wz,.112,.04,alloy)
      metal.disc(wx,wy+.08,wz,.073,.122,steel)
      const lead=sheetLead(true,side)
      const feed:Point[]=wz>1?
        [[lead[0],lead[1]-.033,lead[2]],[side*1.463,1.58,1.21],[side*1.488,1.596,1.251],
          [side*1.49,1.637,1.308],[side*1.484,1.821,1.992]]:
        [[side*.646,1.695,.322],[side*.646,1.696,.392]]
      winch(metal,rig,[wx,wy+.08,wz],.073,feed,wz>1?line:0xa24836,4)
    }
    fairlead(metal,sheetLead(true,side),1.648)
    metal.disc(side*1.488,1.04,1.251,.032,.604,alloy)
    metal.box(side*1.463,1.51,1.251,.082,.079,.109,ivory)
    metal.rod([side*1.451,1.631,1.251],[side*1.524,1.631,1.251],.028,graphite)
    metal.rod([side*1.437,1.631,1.251],[side*1.538,1.631,1.251],.008,steel)
  }
  // Stowed swim platform and rubber seal on the transom.
  deck.box(0,.622,4.984,2.526,.783,.014,graphite)
  deck.box(0,.622,4.993,2.488,.742,.012,ivory)
  for(const side of [-1,1])metal.box(side*.893,.262,5,.239,.071,.024,alloy)
  metal.box(0,.899,5,.32,.028,.026,steel)
}

function standingRig(deck:Parts,metal:Parts,boom:T.Group,rig:ReturnType<typeof lines>){
  // Fractional sloop with two pairs of swept spreaders and split backstay.
  metal.disc(0,1.647,-1.1,.14,.076,alloy)
  metal.disc(0,1.723,-1.1,.086,12.192,steel)
  deck.disc(0,13.915,-1.1,.091,.05,graphite)
  metal.disc(0,13.965,-1.1,.008,.277,alloy)
  metal.rod([0,1.32,-4.94],[0,12.82,-1.1],.012,alloy)
  metal.rod([0,3.82,4.05],[0,13.91,-1.1],.008,alloy)
  const spar=batch(boom,.39,.33)
  spar.box(0,0,2.131,.127,.13,4.26,steel)
  spar.rod([0,.056,.059],[0,.056,4.24],.027,alloy)
  spar.rod([0,-.815,0],[0,-.064,1.045],.032,alloy)
  spar.rod([0,-.815,0],[0,-.491,.449],.046,steel)
  spar.box(0,-.101,1.08,.118,.13,.116,graphite)
  spar.box(0,0,4.242,.129,.132,.057,graphite)
  spar.finish()
  // Bowsprit, anchor roller and locker.
  metal.box(0,1.26,-5.19,.164,.115,1.20,alloy)
  metal.rod([0,.69,-4.961],[0,1.205,-5.711],.022,steel)
  metal.rod([-.087,1.266,-5.69],[.087,1.266,-5.69],.045,steel)
  metal.disc(0,1.17,-4.213,.085,.154,alloy)
  for(const side of [-1,1]){
    const lower:Point=[side*1.163,6.05,-.651],upper:Point=[side*.826,9.55,-.761]
    const base:Point=[side*1.543,1.077,-.229]
    metal.box(base[0],1.063,base[2],.064,.044,.241,alloy)
    for(const tip of [lower,upper])metal.rod([0,tip[1],-1.1],tip,.031,steel)
    metal.rod(base,lower,.009,alloy)
    metal.rod(lower,upper,.008,alloy)
    metal.rod(upper,[0,12.82,-1.1],.008,alloy)
    metal.rod(base,[0,6.04,-1.1],.007,alloy)
    metal.rod(lower,[0,9.55,-1.1],.007,alloy)
    metal.rod([side*1.284,1.075,4.74],[0,3.82,4.05],.008,alloy)
    for(let i=0;i<3;i++){
      const x=side*(.49+i*.078),line=[0xc3b36f,0x347c92,0xa24836][i]
      const end:Point[]=[[side*.092,13.7-i*.49,-1.1+i*.017],[side*.125,1.804,-1.1+i*.066],
        [side*.155,1.787,-1.064+i*.066],[x,1.687,-.419],[x,1.695,.322]]
      if(i!==2)end.push([x,1.691,.434],[x,1.659,.475],[x,1.656,.506])
      rig.run(end,line)
      metal.disc(x,1.647,-.419,.028,.064,alloy)
      metal.disc(side*.127,1.647,-1.1+i*.066,.023,.135,alloy)
      deck.box(x,1.697,.302,.052,.08,.204,graphite)
      metal.box(x,1.738,.302,.03,.017,.16,alloy)
    }
    metal.disc(side*.738,1.647,-.02,.055,.065,alloy)
    deck.disc(side*.738,1.712,-.02,.043,.036,graphite)
    // Stanchions and double lifelines laid along the sheer.
    let last:Point|undefined
    for(const z of [-4.87,-4.19,-3.05,-1.605,-.229,1.28,2.743,4.031,4.854]){
      const f=frame(z),x=side*(f.beam-.054)
      const post:Point=[x,f.deck+.62,z]
      metal.disc(x,f.deck,z,.033,.026,alloy)
      metal.disc(x,f.deck+.026,z,.013,.594,steel)
      if(last){
        const radius=(z< -4||z>4.1) ? .014 : .005
        metal.rod(last,post,radius,steel)
        metal.rod([last[0],last[1]-.283,last[2]],[x,post[1]-.283,z],radius,steel)
      }
      if(z>4.8){
        const corner:Point=[side*.643,post[1],z]
        metal.rod(corner,post,.014,steel)
        metal.rod([side*.643,f.deck,z],corner,.013,steel)
      }
      if(z===-4.19)deck.box(x,post[1]-.063,z,.049,.071,.114,side===1?0x17836e:0xb33928)
      last=post
    }
  }
}

function steering(parent:T.Group,side:number){
  const wheel=new T.Group(),blade=new T.Group()
  parent.add(wheel,blade)
  wheel.position.set(side*.99,1.70,3.82)
  blade.position.set(side*.908,0,4.133)
  const helm=batch(wheel,.25,.37),rudder=batch(blade,.08,.42)
  // Closed leather rim, centre reference tape and eight stainless spokes.
  const rim=(a:number,r:number):Point[]=>Array.from({length:10},(_,j):Point=>{
    const t=j*Math.PI/5,rho=.435+r*Math.cos(t)
    return [rho*Math.cos(a),rho*Math.sin(a),r*Math.sin(t)]
  })
  helm.loft(Array.from({length:73},(_,i)=>rim(i*Math.PI/36,.016)),graphite)
  helm.loft([rim(Math.PI/2-.052,.017),rim(Math.PI/2+.052,.017)],0xe0a45b)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    helm.rod([0,0,-.015],[.435*Math.cos(a),.435*Math.sin(a),0],.0085,steel)
  }
  helm.rod([0,0,-.037],[0,0,.028],.068,alloy)
  helm.rod([0,0,.028],[0,0,.033],.054,steel)
  helm.rod([0,0,.033],[0,0,.036],.033,graphite)
  for(let i=0;i<6;i++){
    const x=.043*Math.cos(i*Math.PI/3),y=.043*Math.sin(i*Math.PI/3)
    helm.rod([x,y,.033],[x,y,.036],.004,alloy)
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

// One dynamic draw for the four falls of the mainsheet. Use the local
// boom rotation only, as the boat group already carries heel and pitch.
function sheet(boat:T.Group,boom:T.Group){
  const steps=7
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.007,.007,1,7,1,true),
    cord(0xd8b369,3),4*steps)
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rope.frustumCulled=false
  boat.add(rope)
  const pose=new T.Object3D(),axis=new T.Vector3(0,1,0),delta=new T.Vector3()
  const start=new T.Vector3(),end=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
  return (load:number)=>{
    let index=0
    for(const side of [-1,1])for(const d of [-.025,.025]){
      start.set(side*.738,1.747,-.02+d)
      end.set(side*.039,-.155,1.08+d).applyQuaternion(boom.quaternion).add(boom.position)
      p.copy(start)
      for(let i=1;i<=steps;i++){
        const f=i/steps
        q.lerpVectors(start,end,f)
        q.y-=.27*f*(1-f)*Math.max(0,1-4*load)
        delta.subVectors(q,p)
        pose.position.lerpVectors(p,q,.5)
        pose.scale.set(1,delta.length()+.001,1)
        pose.quaternion.setFromUnitVectors(axis,delta.normalize())
        pose.updateMatrix()
        rope.setMatrixAt(index++,pose.matrix)
        p.copy(q)
      }
    }
    rope.instanceMatrix.needsUpdate=true
  }
}

export function buildCruiser(boat:T.Group,tiller:T.Group,boom:T.Group){
  surfaces(boat)
  const deck=batch(boat,.035,.57),metal=batch(boat,.47,.3)
  foil(deck,[[-.33,-1.09,1.66,.147],[-.57,-1.03,1.59,.121],
    [-1.735,-.513,1.071,.091],[-1.757,-.797,1.612,.165],
    [-1.89,-.826,1.752,.188],[-1.978,-.775,1.664,.13],[-2,-.662,1.477,.018]])
  const running=lines(boat)
  joinery(deck,metal,running)
  running.finish()
  standingRig(deck,metal,boom,running)
  deck.finish()
  metal.finish()
  tiller.position.set(0,0,0)
  tiller.rotation.set(0,0,0)
  const port=steering(tiller,-1),starboard=steering(tiller,1),trim=sheet(boat,boom)
  return (helm:number,load:number)=>{
    port(helm)
    starboard(helm)
    trim(load)
  }
}
