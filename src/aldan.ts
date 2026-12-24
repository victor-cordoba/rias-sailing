import {noise} from './noise.ts'

// Ría de Aldán, read on the 2023 orthophoto of the Xunta (© Instituto de
// Estudos do Territorio. Xunta de Galicia): the mussel rafts of its two
// polygons, the fishing harbour of Aldán with its jetty, quays and sheds,
// and the small pier with a pontoon at the head of the ría. Outlines and
// positions are measured on the photo; heights, colours, doors and boats
// are scenery, not surveyed.
type Kind='box'|'wall'|'balcony'|'pane'|'rubble'|'hull'|'car'
type Site={
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind)=>void
  solid:(u:number,v:number,w:number,d:number)=>void
  quay:(u:number,v:number,w:number,d:number,top?:number)=>void
  slope:(c:number,u:number,v:number,width:number,thickness:number,run:number,h0:number,h1:number)=>void
  at:(u:number,v:number)=>{x:number,z:number}
}
type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
type Ground=(x:number,z:number)=>number

const white=0xf1efe6,concrete=0xb9b6ab,steel=0x7d8686,timber=0x76604b

// Centre and heading (hundredths of a radian) of each raft found on the
// photo. The layout of that flight only, not an aquaculture register.
const found:[number,number,number][]=[
  [-10509,-7376,140],[-10380,-7354,-111],[-7474,-7191,141],[-7494,-7167,139],[-7441,-7138,134],
  [-7482,-7134,60],[-7473,-7103,59],[-9250,-7040,-117],[-9413,-6939,137],[-9160,-6938,-135],
  [-9303,-6862,-80],[-9522,-6838,-122],[-9074,-6812,-104],[-9215,-6805,-90],[-9428,-6795,-91],
  [-9606,-6786,-132],[-9318,-6724,-141],[-9674,-6720,-101],[-9494,-6704,-90],[-9234,-6678,-112],
  [-9419,-6672,-139],[-8974,-6653,-117],[-9697,-6631,-83],[-10914,-6620,-141],[-9338,-6620,-98],
  [-9497,-6606,-87],[-9132,-6601,-97],[-10884,-6599,55],[-9246,-6564,-114],[-9611,-6554,-112],
  [-9402,-6550,-105],[-9312,-6522,-95],[-9700,-6521,-100],[-9167,-6502,-83],[-9498,-6492,-97],
  [-9038,-6462,-96],[-9426,-6440,-106],[-9238,-6434,-89],[-8904,-6430,-117],[-9115,-6422,-109],
  [-9616,-6418,-88],[-9504,-6392,-89],[-9323,-6390,-89],[-10914,-6384,83],[-9216,-6348,-108],
  [-9036,-6347,-113],[-9402,-6326,-102],[-9600,-6312,-63],[-8920,-6302,-65],[-9128,-6289,-90],
  [-9490,-6269,-103],[-8811,-6250,-126],[-9387,-6233,-60],[-9026,-6231,-91],[-9207,-6208,-105],
  [-8912,-6190,-82],[-9301,-6176,-85],[-9498,-6156,-87],[-9098,-6150,-97],[-9202,-6128,-103],
  [-9013,-6107,-82],[-9369,-6095,-97],[-8808,-6082,-98],[-8916,-6054,-69],[-9093,-6036,-97],
  [-9272,-6026,-137],[-9002,-5992,-105],[-9356,-5990,-98],[-9177,-5985,-106],[-9088,-5942,-90],
  [-9283,-5922,-130],[-8976,-5900,-104],[-9388,-5884,-123],[-8609,-5794,-93],[-8710,-5732,-110],
  [-8550,-5704,-125],[-8796,-5604,-112],[-8650,-5601,-102],[-8497,-5587,-73],[-8756,-5500,-98],
  [-8464,-5498,-139],[-8626,-5472,-80],[-8426,-5380,-125],[-8715,-5371,-127],[-8573,-5368,-78],
  [-8518,-5299,-95],[-8357,-5298,-115],[-8664,-5281,-93],[-8479,-5188,-102],[-8634,-5186,-66],
  [-8343,-5185,-104],[-8592,-5086,113],[-8437,-5086,-72],[-8293,-5076,-105],[-8412,-4994,-84],
  [-8236,-4980,-115],[-8557,-4976,-97],[-8382,-4902,-113],[-8518,-4895,-119],[-8225,-4886,-97],
  [-8186,-4800,-123],[-8338,-4796,-121],[-8475,-4790,-140],[-8288,-4688,-47],[-8095,-4614,-106],
  [-8423,-4588,-117],[-8232,-4586,-106],[-8376,-4492,-130],[-8063,-4382,-145],[-8044,-4202,-84],
  [-8076,-4096,-120],[-7980,-4042,-131],[-8002,-3966,123],[-8024,-3820,-116]
]
export const aldanRafts=found.map(([x,z,a])=>({x,z,angle:a/100}))

// Each stretch of quay: the corner where it starts, the heading of its
// seaward edge, its length along the edge and its depth inland.
export const aldanQuays=[
  {x:-7767,z:-4303,angle:.679,length:106.7,depth:26,top:3.2},
  {x:-7700,z:-4220,angle:.444,length:70,depth:22,top:3.2},
  {x:-7700,z:-4160,angle:0,length:40,depth:33,top:3.2},
  {x:-7705,z:-4073,angle:0,length:48,depth:65,top:3},
  {x:-7694,z:-4025,angle:0,length:16,depth:44,top:3}
]
// North apron, with the sea on its north-west edge.
const apron={x:-7790,z:-4320,angle:2.09,length:80.6,depth:36,top:3.2}
// The jetty leaves the corner of the quay towards the south-west.
export const aldanJetty={x:-7760,z:-4310,angle:-1.056,length:61,width:10,top:3.4}
// Pier and floating pontoon on the west side of the head of the ría.
export const aldanPier={x:-7974,z:-3560,angle:2.703,length:71,width:8,top:2.6}
export const aldanPontoon={x:-7958,z:-3578,angle:2.003,length:112,width:2.6}
const sheds=[
  // Long store on the north apron, hall on the platform, large shed on
  // the south esplanade: x, z, heading of the ridge, length, span, eaves.
  {x:-7733,z:-4338,angle:2.09,length:35,span:10,eaves:4.2,wall:0xd9cdb8,roof:0x9a6a52},
  {x:-7684,z:-4142,angle:Math.PI/2,length:24,span:14,eaves:5,wall:white,roof:0xb9c2c6},
  {x:-7641,z:-4050,angle:-.52,length:31,span:24,eaves:6.2,wall:0xdfe3e2,roof:0xaab3b8}
]
/** No house of the 2009 flight stands inside a shed or on the working quays. */
export const aldanPads=[
  ...sheds.map(s=>({x:s.x,z:s.z,r:.6*Math.hypot(s.length,s.span)})),
  {x:-7745,z:-4285,r:22},{x:-7715,z:-4240,r:16},{x:-7690,z:-4190,r:14},{x:-7676,z:-4050,r:24},{x:-7752,z:-4336,r:20}
]

const local=(o:{x:number,z:number,angle:number},x:number,z:number)=>{
  const sin=Math.sin(o.angle),cos=Math.cos(o.angle)
  return {u:(x-o.x)*cos-(z-o.z)*sin,v:(x-o.x)*sin+(z-o.z)*cos}
}
/** Footprint of the stone and of the pontoon, for the fleet and the sea floor. */
export function onAldanWorks(x:number,z:number,margin=0){
  for(const q of [...aldanQuays,apron]){
    const {u,v}=local(q,x,z),side=q===apron?-u:u
    if(v>=-margin&&v<=q.length+margin&&side>=-margin&&side<=q.depth+margin)return true
  }
  for(const p of [aldanJetty,aldanPier,aldanPontoon]){
    const {u,v}=local(p,x,z)
    // The armour stone lies on the seaward side of the jetty only.
    if(v>=-2-margin&&v<=p.length+2+margin&&u<=p.width/2+margin&&u>=-p.width/2-(p===aldanJetty?8:0)-margin)return true
  }
  return false
}

/** Small craft at their buoys off the quay: x, z, heading, length and
 * index. A fixed sequence, because each one is also a contact. */
export function aldanFleet(height:Ground){
  const list:[number,number,number,number,number][]=[]
  for(let i=0;i<64;i++){
    const r=noise(i*4.71+7,5.3),s=noise(i*1.93,2.8+i),t=noise(i*7.3,i*2.1+4)
    const x=-7880+170*((i*.7549+.3*r)%1),z=-4215+250*((i*.5698+.35*s)%1)
    const size=4.6+3.2*t
    if([[0,0],[0,size],[0,-size],[size,0],[-size,0]].some(([u,v])=>height(x+u,z+v)!==0))continue
    if(onAldanWorks(x,z,size+4))continue
    list.push([x,z,-.5+.5*(r-.5),size,i])
  }
  return list
}

export function buildAldan(area:Area,height:Ground){
  rafts(area,height)
  harbour(area,height)
  moorings(area,height)
  pier(area,height)
}

// Floats, lashings and the timber grid, as on the rafts of Rande.
function rafts(area:Area,height:Ground){
  for(const {x,z,angle} of aldanRafts){
    if(height(x,z)!==0)continue
    const bed=area(x,z,angle,true)
    bed.solid(0,0,20,27)
    for(const u of [-7.6,0,7.6]){
      bed.put(0x3b3832,u,.06,0,2.3,1.44,19)
      bed.put(0x4a372a,u,.98,0,.7,.34,27)
    }
    for(let n=-6;n<=6;n++)bed.put(n%2?0x95816b:timber,0,1.24,n*2.1,20,.23,.42)
    for(const u of [-9.6,9.6])bed.put(0x605040,u,1.46,0,.38,.32,27)
  }
}

function shed(area:Area,height:Ground,s:typeof sheds[number],floor:number){
  const site=area(s.x,s.z,s.angle),y=Math.max(floor,height(s.x,s.z)),ridge=s.eaves+s.span*.17
  // The ridge runs along the local v axis.
  site.put(s.wall,0,y+s.eaves/2-.4,0,s.span,s.eaves+.8,s.length)
  const across=area(s.x,s.z,s.angle+Math.PI/2)
  for(const side of [-1,1])across.slope(s.roof,0,side*s.span/4,s.length+.8,.18,s.span/2+.3,
    y+(side<0?s.eaves+.1:ridge),y+(side<0?ridge:s.eaves+.1))
  for(const end of [-1,1]){
    for(let j=0;j<4;j++)site.put(s.wall,0,y+s.eaves+(ridge-s.eaves)*(j+.5)/4,end*(s.length/2-.1),s.span*(1-(j+.5)/4),(ridge-s.eaves)/4+.05,.2)
    site.put(0x2f5f86,0,y+2,end*(s.length/2+.04),Math.min(5,s.span*.4),4,.12,'balcony')
  }
  for(let v=-s.length/2+4;v<s.length/2-2;v+=6)for(const side of [-1,1])
    site.put(0x33454c,side*(s.span/2+.03),y+s.eaves-1.3,v,.08,.9,2.2,'pane')
}

function harbour(area:Area,height:Ground){
  for(const q of aldanQuays){
    const site=area(q.x,q.z,q.angle)
    site.quay(q.depth/2,q.length/2,q.depth,q.length,q.top)
    for(let v=6;v<q.length;v+=14)site.put(0x30363a,.9,q.top+.4,v,.4,.5,.4,'balcony')
  }
  const north=area(apron.x,apron.z,apron.angle)
  north.quay(-apron.depth/2,apron.length/2,apron.depth,apron.length,apron.top)
  // Low wave wall along the north-west edge of the apron.
  north.put(concrete,-.5,apron.top+.6,apron.length/2,.8,1.2,apron.length,'wall')

  const {width,length,top}=aldanJetty,arm=area(aldanJetty.x,aldanJetty.z,aldanJetty.angle)
  arm.quay(0,length/2-3,width,length+6,top)
  // Parapet on the seaward side and the armour stone against it.
  arm.put(concrete,-width/2+.5,top+.8,length/2,1,1.6,length,'wall')
  arm.solid(-width/2-4,length/2,8,length)
  arm.solid(0,length+5,26,14)
  for(let j=0;j<6;j++)for(let i=0;i<86;i++){
    const r=noise(i*5.3+3,j*7.9),s=noise(i*2.9,j*4.3+2),t=noise(i*8.1+6,j*1.7)
    const reach=.5+1.05*j+.6*r
    // The last sixteen stones of each row wrap around the head.
    const bend=i>69?(i-69.5)/16*Math.PI:0
    const along=i>69?length+2.5+(width/2+reach)*Math.sin(bend):8+i*(length-5)/69+.8*s
    const out=i>69?-(width/2+reach)*Math.cos(bend):-width/2-reach
    const p=arm.at(out,along)
    area(p.x,p.z,6.28*t).put(r<.4?0x9a9285:s<.5?0xa89f8f:0x857e72,0,top-.9-.62*j+.3*t,0,1.5+.8*r,.9+.5*s,1.4+.8*t,'rubble')
  }
  for(let v=8;v<length;v+=13)arm.put(0x30363a,width/2-.8,top+.4,v,.4,.5,.4,'balcony')
  // Light post on the head. Its real colour and character are not known.
  arm.put(concrete,0,top+.4,length-1.5,1.6,.8,1.6)
  arm.put(steel,0,top+2.9,length-1.5,.3,4.2,.3,'balcony')
  arm.put(0xe9ecea,0,top+5.2,length-1.5,.5,.5,.5,'balcony')

  sheds.forEach((s,i)=>shed(area,height,s,[apron.top,aldanQuays[2].top,aldanQuays[3].top][i]+.08))

  // Fishing boats alongside: one inside the jetty, two on the main quay.
  const tints=[0x2d5a7c,0xb5463a,0x3f7f6a]
  const berths:[number,number,number,number][]=[[-7786,-4286.5,-1.056,13],[-7741,-4255,.679,11],[-7707,-4208,.444,9]]
  berths.forEach(([x,z,angle,size],i)=>{
    if(height(x,z)!==0)return
    const boat=area(x,z,angle,true)
    boat.solid(0,0,3.4,size)
    boat.put(tints[i],0,.5,0,3.4,1.7,size,'hull')
    boat.put(white,0,1.9,-.2*size,2.3,1.7,.3*size)
    boat.put(0x23424a,0,2.2,-.2*size,2.26,.5,.2*size,'pane')
    boat.put(steel,0,3.6,-.2*size,.12,2.2,.12,'balcony')
  })
  // Cars, fish boxes and nets on the quays.
  const main=area(aldanQuays[0].x,aldanQuays[0].z,aldanQuays[0].angle)
  for(let i=0;i<7;i++)main.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0xd9dbda,0x2f4d6b][i],19,3.26,18+11.5*i+3*noise(i,4.4),1,1,1,'car')
  for(let i=0;i<8;i++)main.put(i%2?0x2f6f9c:0xd98b2b,5+1.3*(i%4),3.5+.5*Math.floor(i/4),64,1.1,.5,.8,'balcony')
  for(let i=0;i<5;i++)main.put([0x2f7a5a,0xc9a23a,0x2f7a5a,0x8a3b32,0x2f7a5a][i],4+.6*noise(i,2),3.55,30+2.2*i,2,.7,1.8,'balcony')
  const south=area(aldanQuays[3].x,aldanQuays[3].z,0)
  for(let i=0;i<6;i++){
    const r=noise(i*3.7,6.1)
    area(-7692+5*i,-4034+4*r,.4+r,false).put([white,0x2d5a7c,0xdfe6e4,0xb5463a,white,0x3f7f6a][i],0,3.5,0,1.9,.9,4.8+r,'hull')
  }
  for(let i=0;i<5;i++)south.put([0xc9c5ba,0x25292d,0xd9dbda,0x8e9497,0xd9dbda][i],12+3*i,3.06,8,1,1,1,'car')
}

function moorings(area:Area,height:Ground){
  const tints=[white,white,0xe4e9e6,0x2d5a7c,0xb5463a,0x3f7f6a,0xe8dcc0,white]
  for(const [x,z,turn,size,i] of aldanFleet(height)){
    const boat=area(x,z,turn,true)
    boat.solid(0,0,2,size)
    boat.put(tints[i%tints.length],0,.26,0,2,.92,size,'hull')
    if(i%3===0){
      boat.put(white,0,.92,.1*size,1.3,.8,.3*size)
      boat.put(0x23424a,0,1.02,.1*size,1.34,.34,.24*size,'pane')
    }else boat.put(0x8a6a4a,0,.66,0,1.5,.06,.5*size)
    boat.put(0xe8662d,0,.22,-size/2-1.6,.45,.45,.45,'balcony')
  }
}

function pier(area:Area,height:Ground){
  const {width,length,top}=aldanPier,arm=area(aldanPier.x,aldanPier.z,aldanPier.angle)
  arm.quay(0,length/2,width,length,top)
  for(let v=10;v<length;v+=15)arm.put(0x30363a,width/2-.7,top+.4,v,.4,.5,.4,'balcony')
  const float=area(aldanPontoon.x,aldanPontoon.z,aldanPontoon.angle,true),run=aldanPontoon.length
  // One contour for the pontoon and the boats made fast to it.
  float.solid(0,6,aldanPontoon.width,12)
  float.solid(0,run/2+6,15,run-12)
  float.put(0x8f9692,0,.3,run/2,aldanPontoon.width,.5,run)
  float.put(0xb9a27c,0,.57,run/2,aldanPontoon.width-.5,.06,run-.4)
  for(let v=12;v<run;v+=24)float.put(0x2c3336,aldanPontoon.width/2+.25,1.3,v,.3,3,.3,'balcony')
  // Small boats bow to the pontoon on both sides.
  const tints=[white,0xe4e9e6,white,0x2d5a7c,white,0xe8dcc0,0xb5463a,white]
  for(let i=0;i<34;i++){
    const r=noise(i*3.3,7.7),side=i%2?1:-1,size=4.6+1.6*r
    if(noise(i*1.7,3.1)<.22)continue
    const p=float.at(side*(aldanPontoon.width/2+.4+size/2),14+2.8*i)
    if(height(p.x,p.z)!==0)continue
    const boat=area(p.x,p.z,aldanPontoon.angle+Math.PI/2,true)
    boat.put(tints[i%tints.length],0,.24,0,1.9,.86,size,'hull')
    if(i%4===1)boat.put(white,0,.86,-.1*size*side,1.2,.7,.28*size)
  }
}
