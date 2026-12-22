import * as T from 'three/webgpu'
import {batch} from './deck.ts'

type Point=[number,number,number]
type Skin=ReturnType<typeof batch>
const night=0x172331,rubber=0x111926,steel=0xa9bdc5,white=0xefeadd
const orange=0xfb4824,teal=0x00c7ac,glass=0x15425a,brass=0xf4a936

// Sections are ordered from the stem (-Z) to the transom. The three
// chines are separate from the gunwale, so the bow rises out of the water.
function planingHull(shell:Skin,trim:number,jet:boolean){
  const sections=jet?
    [[-4.56,.04,1.34],[-4.38,.76,1.27],[-3.88,1.32,1.15],[-2.7,1.62,.92],
     [-1.1,1.7,.74],[1.8,1.56,.58],[3.25,1.52,.54],[4,1.34,.51],[4.02,.02,.45]]:
    [[-5.57,.032,1.24],[-5.31,.43,1.17],[-4.86,.85,1.08],[-4.14,1.17,.95],
     [-3.22,1.41,.86],[-2.02,1.56,.8],[.5,1.6,.77],[2.65,1.58,.76],[3.94,1.51,.77],[3.96,.02,.68]]
  const hull=sections.map(([z,w,y]):Point[]=>{
    const step=Math.min(1,w*.72),keel=y-1.38*step
    return [[0,y+.04,z],[w*.93,y,z],[w,y-.19*step,z],[w*.86,y-.78*step,z],
      [w*.77,y-.74*step,z],[w*.5,keel+.27*step,z],[0,keel,z],
      [-w*.5,keel+.27*step,z],[-w*.77,y-.74*step,z],[-w*.86,y-.78*step,z],
      [-w,y-.19*step,z],[-w*.93,y,z]]
  })
  shell.loft(hull,night)
  for(const k of [-1,1]){
    const path=sections.map(([z,w,y]):Point=>[k*w*.98,y,z])
    const flared=sections.map(([z,w,y]):Point[]=>Array.from({length:16},(_,j):Point=>{
      const a=j*Math.PI/8,r=Math.min(.34,w*.5)*(jet?.41:1)
      return [k*w*.94+r*Math.cos(a),y+.05-r*Math.sin(a),z]
    }))
    shell.loft(flared,jet?trim:rubber)
    const lip=sections.map(([z,w,y]):Point=>[k*(w*.94+Math.min(.34,w*.5)*(jet?.41:1)),y+.05,z])
    for(let j=1;j<path.length;j++){
      const [x,y,z]=lip[j],[px,py,pz]=lip[j-1]
      shell.rod(lip[j-1],lip[j],jet?.038:.053,trim)
      shell.rod([px,py-.12,pz],[x,y-.12,z],.014,white)
      if(j>1&&j<path.length-1&&!jet){
        const [rx,ry,rz]=path[j],[ax,ay,az]=path[j-1]
        shell.rod([ax,ay+.42,az],[rx,ry+.42,rz],.022,steel)
        shell.rod([rx,ry+.3,rz],[rx,ry+.43,rz],.033,steel)
      }
    }
  }
}

function outboards(shell:Skin,fittings:Skin){
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.522
    const caseRings=[[.52,.145,.23],[.87,.223,.39],[1.48,.24,.43],
      [1.68,.206,.366],[1.76,.134,.28],[1.77,.001,.001]]
    shell.loft(caseRings.map(([y,r,w])=>Array.from({length:18},(_,j):Point=>{
      const a=j*Math.PI/9
      return [x+r*Math.cos(a),y,4.51+w*Math.sin(a)-(y-1.1)*.12]
    })),0x293542)
    shell.box(x,1.37,4.897,.36,.16,.06,rubber)
    shell.box(x,1.32,4.934,.28,.043,.02,orange)
    for(let j=0;j<3;j++)shell.box(x,1.09+.055*j,4.94,.26,.028,.021,rubber)
    fittings.box(x,1.48,4.896,.18,.038,.019,steel)
    fittings.rod([x,.74,3.74],[x,.51,4.58],.093,steel)
    shell.rod([x,.68,4.53],[x,-.43,4.65],.107,night)
    shell.box(x,-.088,4.6,.34,.043,.58,rubber)
    fittings.rod([x,-.34,4.52],[x,-.34,4.89],.081,steel)
    for(let k=0;k<3;k++){
      const a=Math.PI*2*k/3
      fittings.rod([x,-.34,4.78],[x+.16*Math.cos(a),-.34+.16*Math.sin(a),4.87],.043,steel)
    }
    for(const k of [-1,1]){
      shell.rod([x+k*.16,1.12,4.23],[x+k*.142,.99,3.74],.027,rubber)
      shell.rod([x+k*.195,1.56,4.2],[x+k*.24,1.14,4.61],.023,i%2?white:orange)
    }
  }
}

// The hull, deck equipment and drive train use two draw calls per craft.
export function expressCraft(g:T.Group,jet:boolean){
  const shell=batch(g,.08,.32),fittings=batch(g,.54,.24)
  const trim=jet?teal:orange
  planingHull(shell,trim,jet)
  if(!jet){
    outboards(shell,fittings)
    shell.box(0,.887,2.56,2.41,.206,2.3,0x39404a)
    for(let i=-7;i<=7;i++)shell.box(i*.155,1,2.56,.146,.025,2.28,night)
    shell.box(0,1.067,-.92,1.82,.67,1.14,white)
    shell.box(0,1.45,-.98,1.86,.12,1.29,night)
    for(const k of [-1,1]){
      shell.box(k*.86,1.185,-1.1,.16,.22,1.67,trim)
      shell.box(k*.72,1.05,.66,.48,.35,.9,night)
      shell.box(k*.72,1.39,.99,.48,.72,.2,0x354354)
      shell.box(k*.72,1.59,1,.49,.069,.21,trim)
      fittings.rod([k*1.15,1.03,1.54],[k*1.15,1.03,3.79],.033,steel)
      for(let j=0;j<3;j++)fittings.disc(k*1.15,.85,1.54+1.125*j,.032,.18,steel)
      for(let j=0;j<3;j++)shell.rod([k*.29,.966,-4.36+j*.15],[k*.79,.963,-4.18+j*.15],.044,trim)
      fittings.rod([k*.8,1.5,-1.54],[k*.74,2.15,-.78],.037,steel)
    }
    fittings.rod([-.74,2.15,-.78],[.74,2.15,-.78],.036,steel)
    shell.loft([[-1.54,1.48,.86],[-.78,2.14,.74]].map(([z,y,x]):Point[]=>
      [[-x,y,z],[x,y,z],[x,y-.06,z],[-x,y-.06,z]]),glass)
    shell.box(0,1.03,.61,.81,.46,1,night)
    shell.box(0,1.44,1.05,.9,.76,.21,night)
    shell.box(0,1.76,1.05,.91,.055,.22,trim)
    fittings.rod([0,1.37,-.91],[0,1.73,-.31],.051,steel)
    for(let i=0;i<24;i++){
      const at=(j:number):Point=>[.328*Math.cos(j*Math.PI/12),1.8+.31*Math.sin(j*Math.PI/12),-.29-.094*Math.sin(j*Math.PI/12)]
      shell.rod(at(i),at(i+1),.032,rubber)
      if(i%8===0)fittings.rod([0,1.8,-.29],at(i),.02,steel)
    }
  }else{
    // Low stepped saddle and jet nozzle, no outboard legs.
    const cowling=[[-4.43,1.34,.15,.02],[-3.71,1.11,1.23,.54],[-2.52,.86,1.29,1.02],
      [-1.67,.78,1.1,1.13],[-.92,.72,.73,.74],[.2,.68,.57,.66],[1.44,.63,.76,.85],
      [2.72,.62,.55,.51],[3,.57,.03,.12]]
    shell.loft(cowling.map(([z,y,r,h])=>Array.from({length:18},(_,i):Point=>{
      const a=i*Math.PI/9
      return [r*Math.cos(a),y+h*(.38-.62*Math.sin(a)),z]
    })),rubber)
    shell.box(0,.75,3,2.36,.39,1.81,night)
    fittings.rod([0,.19,3.45],[0,.19,4.48],.46,steel)
    shell.rod([0,.19,4.19],[0,.19,4.51],.365,rubber)
    fittings.rod([0,1.57,-1.64],[0,2.05,-.52],.102,steel)
    fittings.rod([-.94,2.02,-.45],[.94,2.02,-.45],.056,steel)
    for(const k of [-1,1]){
      shell.rod([k*.48,2.02,-.45],[k*.97,2.02,-.45],.074,rubber)
      shell.box(k*1.17,.72,.43,.55,.15,3.71,night)
      shell.rod([k*1.26,1.15,-3.42],[k*.75,1.69,-1.92],.17,trim)
      shell.rod([k*.65,1.02,1.38],[k*.83,.99,2.84],.12,trim)
      shell.rod([k*.46,1.35,1.37],[k*.31,1.31,2.06],.079,white)
    }
  }
  shell.finish()
  fittings.finish()
}

// A fictional delivery crew. The roof racks take the actual cargo
// during the scoring animation.
export function landingParty(cars:T.Group){
  const steelwork=batch(cars,.28,.44)
  for(const side of [-1,1]){
    const x=side*4,body=side===1?orange:brass
    steelwork.box(x,.59,0,2.93,.43,4.99,rubber)
    steelwork.box(x,1.06,0,2.87,.72,4.91,body)
    steelwork.box(x,1.87,-.45,2.65,1.01,3.21,glass)
    steelwork.box(x,2.4,-.45,2.79,.14,3.4,body)
    steelwork.box(x,1,2.49,1.6,.48,.12,night)
    steelwork.box(x,.6,2.57,3,.22,.3,steel)
    for(let j=-3;j<=3;j++){
      steelwork.box(x+.19*j,1,2.561,.056,.42,.05,steel)
      steelwork.box(x,2.56,-.4+.39*j,2.68,.08,.063,night)
    }
    for(const k of [-1,1]){
      for(const z of [-1.56,1.56]){
        steelwork.rod([x+k*1.19,.54,z],[x+k*1.69,.54,z],.548,rubber)
        steelwork.rod([x+k*1.67,.54,z],[x+k*1.71,.54,z],.316,steel)
        steelwork.box(x+k*1.49,1.15,z,.39,.16,1.44,body)
      }
      for(const z of [-2,-.32,1.1])steelwork.box(x+k*1.3,1.84,z,.12,1.06,.121,body)
      steelwork.box(x+k*1.28,2.61,-.45,.12,.15,3.34,rubber)
      steelwork.box(x+k*1.51,1.68,.95,.45,.25,.15,night)
      steelwork.rod([x+k*1.032,1.075,2.41],[x+k*1.032,1.075,2.57],.269,white)
      steelwork.rod([x+k*.98,.66,2.59],[x+k*.98,.66,2.84],.109,rubber)
    }
  }
  steelwork.finish()
}

export function deckCrane(parent:T.Group){
  const work=batch(parent,.22,.51)
  for(let i=-18;i<=18;i++){
    const z=i*2
    work.disc(11.39,4.65,z,.044,1,steel)
    work.box(11.39,5.63,z,.088,.088,2.03,steel)
    work.box(11.39,5.18,z,.05,.05,2.03,steel)
    if(i%2===0)work.box(11.55,2.3,z,.236,4.48,.34,night)
  }
  for(let i=0;i<6;i++){
    const z=-33+i*8
    for(let j=0;j<13;j++)work.box(6.01,7.42,z+j*.6-3.6,.116,5.19,.16,0x354654)
    for(const k of [-1,1])work.box(6.05,7.42,z+k*3.8,.174,5.26,.166,steel)
  }
  for(let i=0;i<14;i++){
    const x=8+i
    work.rod([x,16.25,8],[x+1,17.7,8],.066,brass)
    work.rod([x,17.7,8],[x+1,16.25,8],.066,brass)
  }
  work.box(15,17.66,8,14,.15,.25,brass)
  work.rod([8,16,8],[8,21,8],.32,brass)
  work.rod([8,21,8],[21,17.66,8],.054,night)
  work.box(8.32,12,8,2.7,2.78,2.6,brass)
  work.box(9.69,12.34,8,.11,1.32,2.5,glass)
  work.finish()
}

// Two original arcade silhouettes. The cabin, roof and aerials share
// one static draw. Only the signals, turret and bow wash move independently.
export function patrolCraft(parent:T.Group,green:boolean){
  const mesh=batch(parent,.15,.38)
  const stripe=green?0x168765:0x204b97,belt=green?rubber:night
  const stations=[[-6.65,.021,2.3],[-6.21,.83,2.19],[-5.44,1.39,1.91],
    [-4.38,1.83,1.72],[-2.5,2.04,1.53],[-.43,2.11,1.46],[2.5,2.08,1.34],
    [5.25,1.9,1.26],[5.43,1.84,1.25],[5.46,.023,.87]]
  mesh.loft(stations.map(([z,w,y]):Point[]=>[
    [-w*.96,y,z],[0,y+.07,z],[w*.96,y,z],[w,y-.31,z],
    [w*.86,.03,z+.09],[w*.62,-.32,z+.19],[0,-.86,z+.32],
    [-w*.62,-.32,z+.19],[-w*.86,.03,z+.09],[-w,y-.31,z]
  ]),white)
  for(const side of [-1,1]){
    for(let i=1;i<stations.length-1;i++){
      const [z,w,y]=stations[i-1],[v,b,h]=stations[i]
      const edge=(k:number,d:number,r:number,c:number)=>
        mesh.rod([side*w*k,y-d,z],[side*b*k,h-d,v],r,c)
      edge(.99,.38,.129,belt)
      edge(.955,.71,.126,stripe)
      edge(.932,-.55,.03,steel)
      mesh.rod([side*b*.932,h,v],[side*b*.932,h+.55,v],.035,steel)
    }
    mesh.box(1.57*side,2.16,.86,.096,1.02,5.22,stripe)
    mesh.box(1.34*side,2.88,.78,.095,.92,3.87,glass)
    for(let j=0;j<4;j++)mesh.box(1.39*side,2.89,-.94+1.14*j,.09,1,.089,white)
    mesh.rod([1.25*side,3.53,1.39],[1.08*side,5.52,2.14],.046,steel)
    mesh.rod([.89*side,5.19,1.93],[.89*side,6.43,2.24],.023,night)
    if(green){
      mesh.rod([side*1.51,2.46,2.41],[side*1.55,1.32,3.32],.11,orange)
      mesh.rod([side*1.51,2.46,2.08],[side*1.55,1.32,2.99],.11,orange)
    }else{
      mesh.box(side*1.34,1.98,-2.18,.15,.83,1.18,glass)
      mesh.box(side*1.91,1.39,3.44,.51,1.07,1.47,rubber)
    }
  }
  mesh.box(0,1.99,.6,3.02,1.26,green?4.65:5.51,white)
  mesh.box(0,2.91,1.01,2.67,1.04,3.89,glass)
  mesh.box(0,3.49,.73,3.21,.18,4.51,white)
  mesh.box(0,3.62,.72,3.13,.084,4.41,stripe)
  for(let j=-2;j<=2;j++)mesh.rod([j*.677,2.48,-1.96],[j*.63,3.49,-1.09],.056,steel)
  mesh.loft([[-1.98,2.42,1.35],[-1.075,3.46,1.29]].map(([z,y,x]):Point[]=>
    [[-x,y,z],[x,y,z],[x,y-.11,z],[-x,y-.11,z]]),glass)
  mesh.box(0,5.38,2.04,2.36,.154,.32,white)
  mesh.disc(0,5.43,2.04,.41,.23,white)
  for(let i=0;i<(green?2:3);i++){
    const x=(i-(green?.5:1))*.87
    mesh.box(x,1.09,5.71,.73,1.29,.96,belt)
    mesh.box(x,1.23,5.71,.76,.14,.99,stripe)
    mesh.box(x,.19,5.84,.32,.86,.49,steel)
  }
  mesh.disc(0,1.61,-3.02,.48,.39,white)
  mesh.finish()
}
