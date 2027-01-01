import {moonlit} from './daylight.ts'
import * as T from 'three/webgpu'
import {shoulder} from './bow-wave.ts'
import {foamSheet,foamTexture} from './spindrift.ts'
import {deckBatch} from './deck.ts'

type Point=[number,number,number]

const stations=[
  [-13,.02,2.74],[-12.73,.41,2.66],[-12.1,.76,2.56],[-11.3,1.06,2.49],
  [-9.9,1.34,2.39],[-7.86,1.5,2.27],[-5,1.55,2.24],[-1,1.55,2.23],
  [5,1.55,2.23],[9,1.54,2.22],[11.47,1.48,2.21],[11.8,1.39,2.18],[11.84,.01,2.17]
]
// External envelope of the model in passenger-ferry.ts, measured on its
// mesh. The foredeck links the two bows, so the narrow tunnel between them
// is not a channel for a small sailing boat.
export const ferryLines:[number,number,number][]=[
  [-13,3.4,2.5],[-12,3.65,2.6],[-10,3.95,2.45],[-8,4.17,1.9],[-4,4.18,1.9],
  [0,4.18,1.9],[4,4.18,1.9],[8,4.18,1.9],[12,4.15,1.7],[13,4.13,1.2]
]
// Centre of each demi-hull at the waterline, off the centre line.
const spread=3.33

// Original passenger ferry, 26 × 8.5 m, drawn until the model arrives. The
// three collision discs and the route are in ferry.ts. Local -Z is the bow.
export function catamaran(){
  const boat=new T.Group()
  boat.name='Vigo–Cangas · tráfico simulado'
  const {box,rod,disc,loft,finish}=deckBatch(boat,.045,.43)
  const paint=0xf4f3eb,ink=0x10263b,glazing=0x153849,trim=0x859299
  const rail=0xc4c8c6,rubber=0x1c242a,orange=0xd74d14
  // Stations include the sheer. Each demi-hull flares at the shoulder,
  // with an aft transom, a fine entry and a tunnel between the bows.
  for(const centre of [-2.66,2.66]){
    loft(stations.map(([z,w,h]):Point[]=>{
      const k=Math.min(1,(13+z)*.53+.07)
      return [[centre-w*.97,h,z],[centre+w*.97,h,z],[centre+w,h-.15,z],
        [centre+w*.98,h-.55,z],[centre+w*.91,h-1.93*k,z+.07],
        [centre+w*.56,h-3.07*k,z+.12],[centre,h-3.48*k,z+.17],
        [centre-w*.56,h-3.07*k,z+.12],[centre-w*.91,h-1.93*k,z+.07],
        [centre-w,h-.55,z],[centre-w,h-.15,z]]
    }),paint)
    const side=Math.sign(centre)
    const rub=(width:number,along:number)=>side*Math.max(2.66+width,along< -12.1?0:along< -11?4.11:4.15)
    for(let i=1;i<stations.length-1;i++){
      const [z,w,h]=stations[i-1],[v,b,y]=stations[i]
      rod([rub(w,z),h-.6,z],[rub(b,v),y-.6,v],.066,rubber)
      if(i>=5)rod([centre+.96*side*w,.16,z],[centre+.96*side*b,.16,v],.049,ink)
      if(i<=4)rod([centre+side*w*.93,h+.44,z],[centre+side*b*.93,y+.44,v],.026,rail)
    }
    rod([centre,2.51,-12.75],[centre,3.16,-12.75],.034,rail)
    rod([centre+side,2.45,-11.3],[centre+side,2.93,-11.3],.027,rail)
  }
  // Chamfered, raked profiles of the saloon, wheelhouse and sun deck.
  // Duplicate the corners of each section to keep the window reveals crisp.
  function band(z0:number,z1:number,y:number,h:number,w:number,lean:number,colour:number){
    const front=Math.min(1.02,(z1-z0)*.31)
    const profile=[[z0,.001],[z0+.02,.76],[z0+front*.37,.92],[z0+front,1],
      [z1-.38,1],[z1-.035,.95],[z1,.001]]
    loft(profile.map(([z,m]):Point[]=>{
      const a=m*w,b=a*.983,d=z+lean*(1-T.MathUtils.smoothstep(z,z0+front,z1))
      return [[-b,y+h,d],[0,y+h,d],[b,y+h,d],[b,y+h-.008,d],[a,y+.008,z],
        [a,y,z],[0,y,z],[-a,y,z],[-a,y+.008,z],[-b,y+h-.008,d]]
    }),colour)
  }
  band(-12.03,11.71,1.36,.9,4.12,.05,paint)
  band(-11.46,10.67,2.24,.59,4.02,.79,paint)
  band(-10.68,10.56,2.81,1.24,3.93,1.61,glazing)
  band(-9.28,10.81,4.03,.43,4.12,.26,paint)
  band(-8.36,-2.45,4.45,.84,3.27,.06,paint)
  band(-8.31,-2.45,5.27,1.19,3.25,-.51,glazing)
  band(-9.1,-2.17,6.43,.19,3.55,.04,paint)
  for(let j=-2;j<=2;j++){
    const x=j*1.21
    rod([x,5.18,-8.32],[x*.985,6.51,-8.87],.06,paint)
    rod([x*1.19,2.81,-10.69],[x*1.17,4.09,-9.09],.054,paint)
  }
  for(const side of [-1,1]){
    const x=side*3.96
    for(let j=0;j<13;j++){
      const z=-9.52+j*1.59
      rod([x,2.79,z],[x*.981,4.15,z+.17],.049,j===0||j===12?paint:ink)
    }
    for(let z=-7.2;z< -2.5;z+=1.47)
      rod([side*3.27,5.27,z],[side*3.22,6.5,z+.33],.071,paint)
    box(side*4.01,2.71,.63,.082,.099,18.75,trim)
    box(x,2.86,-6.22,.21,1.69,1.26,paint)
    box(side*4.08,3.31,-6.22,.055,.68,.86,glazing)
    box(side*3.79,4.83,2.94,.22,.83,13.69,paint)
    // Windbreak sweeps up amidships, with a continuous handrail aft.
    rod([side*3.93,4.62,-3.81],[side*3.93,5.49,2.87],.133,ink)
    for(let j=0;j<3;j++){
      const y=4.79+j*.36
      box(side*3.93,y,3.66,.049,.056,13.71,rail)
      box(side*4.08,y-2.24,10.97,.048,.045,1.36,rail)
    }
    for(let j=0;j<10;j++)box(side*3.93,4.98,-3.16+j*1.52,.065,1.08,.074,rail)
    for(let j=0;j<3;j++){
      const z=5.57+j*1.48
      rod([3.71*side,5.31,z-.6],[3.71*side,5.31,z+.6],.36,paint)
      for(const a of [-.37,.37])
        rod([3.71*side,5.31,z+a-.03],[3.71*side,5.31,z+a+.03],.37,trim)
      box(side*3.66,4.77,z,.43,.56,.17,trim)
    }
    // Boarding gates, rub strakes, navigation lights and ring buoys.
    box(side*4.08,2.72,11.59,.065,1.14,.07,rail)
    box(side*4.08,2.72,10.37,.065,1.14,.07,rail)
    box(side*3.24,3.29,10.58,1.38,2.07,.18,paint)
    box(side*3.24,3.42,10.69,.77,.68,.08,glazing)
    box(side*3.25,1.47,11.91,1.9,.18,.18,rubber)
    box(side*3.38,6.67,-5.65,.24,.27,.38,side<0?0xbd3a27:0x087252)
    for(let j=0;j<12;j++){
      const u=j*Math.PI/6,v=(j+1)*Math.PI/6
      const rim=(a:number):Point=>[side*4.06,4.83+.27*Math.cos(a),9.51+.27*Math.sin(a)]
      rod(rim(u),rim(v),.061,j%3?orange:paint)
    }
  }
  box(0,2.17,11.95,2.26,.16,1.42,paint)
  for(let j=0;j<8;j++)box(0,2.48+j*.28,12.43-j*.21,1.67,.14,.26,trim)
  for(const side of [-1,1]){
    rod([side*.83,2.25,12.48],[side*.83,4.46,10.77],.083,paint)
    rod([side*.83,3.32,12.48],[side*.83,5.53,10.77],.041,rail)
    for(const z of [10.77,11.56,12.48]){
      const y=2.25+(12.48-z)*1.29
      rod([side*.83,y,z],[side*.83,y+1.07,z],.035,rail)
    }
  }
  // Radar pedestal, raked antennae and the upper passenger deck.
  rod([0,6.52,-4.65],[0,8.84,-3.16],.124,paint)
  box(0,7.94,-3.68,2.11,.12,.53,paint)
  disc(0,8.04,-3.68,.43,.28,rail)
  disc(0,8.61,-3.22,.37,.34,paint)
  for(const side of [-1,1])rod([side*.84,7.96,-3.62],[side*.84,9.58,-3.24],.027,ink)
  rod([0,8.91,-3.22],[0,10.08,-3.08],.031,rail)
  for(let j=0;j<4;j++)for(const side of [-1,1]){
    const z=-1.31+1.43*j
    box(1.86*side,4.71,z,2.44,.31,.49,ink)
    box(1.86*side,4.96,z+.26,2.44,.69,.16,ink)
    for(let k=0;k<3;k++){
      if((j*3+k+(side+1))%5===1)continue
      const x=(1.06+.77*k)*side,h=5.63+.087*Math.sin(k+7*j+side)
      const jacket=[0x7e4330,ink,0x49585a,0xcaaf92,0x315066][(j*3+k+side+1)%5]
      const round=(profile:number[][],colour:number)=>loft(profile.map(([y,r,d])=>
        Array.from({length:9},(_,i):Point=>{
          const a=i*Math.PI*2/9
          return [x+r*Math.cos(a),h+y,z-.13+d*Math.sin(a)]
        })),colour)
      round([[-.7,.19,.21],[-.24,.242,.16],[-.075,.211,.146],[0,.09,.101]],jacket)
      round([[-.05,.052,.06],[.061,.111,.139],[.17,.118,.125],[.214,.075,.083]],0xb78669)
      round([[.135,.128,.15],[.209,.118,.139],[.257,.061,.076],[.26,.001,.001]],0x352f27)
    }
  }
  finish()
  return boat
}

type Sample=(t:number,p:T.Vector3)=>T.Vector3
type Water=(x:number,z:number,t:number,chop:number)=>number

// Two propeller streams. Replay the actual curved path at each emission
// time so the stern wash stays behind the boat through the turnaround.
export function propellerWash(scene:T.Scene,sample:Sample){
  const trail=new T.BufferGeometry(),last=48
  const foam=new T.BufferAttribute(new Float32Array((last+1)*4*3),3)
  const uv=new T.BufferAttribute(new Float32Array((last+1)*4*2),2)
  const tint=new T.BufferAttribute(new Float32Array((last+1)*4*4),4)
  trail.setAttribute('position',foam)
  trail.setAttribute('uv',uv)
  trail.setAttribute('color',tint)
  const indices:number[]=[]
  for(let i=0;i<last;i++)for(const j of [0,2]){
    const k=4*i+j
    indices.push(k,k+1,k+4,k+4,k+1,k+5)
  }
  trail.setIndex(indices)
  foamSheet(trail)
  const map=foamTexture()
  const wake=new T.Mesh(trail,moonlit(new T.MeshBasicMaterial({
    map,transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  })))
  wake.name='Estela · Vigo–Cangas'
  wake.frustumCulled=false
  wake.visible=false
  scene.add(wake)
  const bow=shoulder(wake,map,true)
  // The wet beam broadens rapidly aft of the stem and opens into a diverging wave.
  const shoulderWidth=(q:number)=>spread+.2+.55*(1-Math.exp(-q*19))+.84*q
  const centre=new T.Vector3(),forward=new T.Vector3(),previous=new T.Vector3()
  function update(time:number,chop:number,surface:Water,lag=0){
    // The texture fades at both edges. Keep the bow out of the strip.
    for(let i=0;i<=last;i++){
      const t=time+lag-i*.18
      sample(t,centre)
      sample(t+.5,forward).sub(sample(t-.5,previous))
      const wash=Math.min(1,.12*forward.length())
      const speed=forward.length()
      forward.normalize()
      if(i===0)bow(centre.x,centre.z,forward.x,forward.z,time,speed,26,0,
        (x,z)=>surface(x,z,time,chop),shoulderWidth)
      const tailX=centre.x-forward.x*11.35,tailZ=centre.z-forward.z*11.35
      const age=i/last,power=(1-age)**1.62*(.48+.52*wash)
      for(let j=0;j<4;j++){
        const sign=j<2?-1:1,k=4*i+j
        const width=(1.18+age*3.95)*(.82+.18*Math.sin(t*6+sign))
        const offset=sign*(spread+age*(1.71+wash*3.26))+(j%2?width:-width)
        const x=tailX-forward.z*offset,z=tailZ+forward.x*offset
        foam.setXYZ(k,x,surface(x,z,time,chop)+.055,z)
        uv.setXY(k,j%2,t*.38+sign*.26)
        tint.setXYZW(k,.81,.94,.92,power)
      }
    }
    uv.needsUpdate=tint.needsUpdate=foam.needsUpdate=true
  }
  return {wake,update}
}
