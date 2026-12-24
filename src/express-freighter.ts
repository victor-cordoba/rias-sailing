import * as T from 'three/webgpu'
import {bumpMap,float,materialColor,materialEmissive,mix,normalWorldGeometry,positionGeometry,positionWorld,smoothstep,texture as sample,vec2,vec3} from 'three/tsl'
import {batch} from './deck.ts'
import {landTile} from './land-cover.ts'
import {cargoLamps,freighterHull} from './express.ts'

type Point=[number,number,number]
type Tile=[number,number,number,number]
const {halfBeam,halfLength}=freighterHull
const edge=halfBeam-.10,deck=4.75
const steel=0x9caeb9,iron=0x394853,tar=0x131d25,warm=0xd69334
const ivory=0xe4e6dd,orange=0xe25828,glass=0x518099
const width=1024,height=512
// Draught marks stand at these frames, on both sides of the hull.
const draughts=[-26,-12,13,25]
const stack:Tile=[5,139,376,121],doors:Tile=[779,139,240,121]
const walkway:Tile=[6,277,500,90],pane:Tile=[520,277,212,90],lamp:Tile=[748,277,80,90]
const house:Tile=[5,382,500,125]

export function weathered(mat:T.MeshStandardNodeMaterial,relief:ReturnType<typeof float>,dent=.006,marks?:T.Texture){
  // The atlas gives plates and ribs a texel every few centimetres. Seen from
  // the wheel it needs a second scale: chalky paint, chips, rust that bleeds
  // from them and plating dished between its frames.
  const p=positionWorld,reach=p.x.add(p.z),upright=smoothstep(.4,.7,normalWorldGeometry.y.abs()).oneMinus()
  const chalk=sample(landTile('roca'),mix(p.xz,vec2(reach,p.y),upright).div(4.3)).b
  const chip=sample(landTile('roca'),mix(p.xz,vec2(reach,p.y.mul(.8)),upright).div(1.13)).b
  const run=sample(landTile('roca'),vec2(reach.div(1.7),p.y.div(19))).b
  const eaten=chip.mul(.55).add(run.mul(.62).mul(upright)).add(chalk.mul(.18))
  const rust=smoothstep(.52,.82,eaten)
  const worn=chalk.mul(.5).add(chip.mul(.28)).add(.58)
  const age=mix(vec3(worn),vec3(.95,.47,.25).mul(chip.mul(.6).add(.45)),rust.mul(.88))
  const dish=reach.mul(2*Math.PI/2.4).cos().mul(p.y.mul(2*Math.PI/2.1).cos()).mul(upright)
  // Letters were outlined in weld bead and painted by hand years ago. The
  // paint has gone where the plate rusts; the bead still shows the shape.
  const letter=marks?stencil(marks):float(0)
  const flake=sample(landTile('roca'),vec2(reach,p.y).div(.47)).b
  const left=smoothstep(.56,.76,eaten.mul(.6).add(flake.mul(.42))).oneMinus().mul(run.mul(.3).add(.7))
  mat.colorNode=mix(materialColor as unknown as ReturnType<typeof vec3>,vec3(.86,.83,.72),letter.mul(left)).mul(age)
  mat.emissiveNode=materialEmissive.mul(age).mul(letter.mul(left).mul(1.5).add(1))
  mat.normalNode=bumpMap(relief.add(dish.mul(dent)).add(chip.mul(.006)).add(letter.mul(.012)),float(1))
}

// Where the painted marks fall on the hull, read from the ship's own metres.
// Both sides read from left to right for whoever looks at them.
const markWide=11,markPx=93,nameFoot=1.86,nameRow=150,scaleFoot=.4
function stencil(marks:T.Texture){
  const p=positionGeometry,hull=p.x.abs().greaterThan(10.9),way=p.x.sign()
  const along=(z:number,w:number)=>p.z.sub(z).mul(way).negate().add(w/2)
  const at=(x:ReturnType<typeof along>,y:ReturnType<typeof along>,row:number)=>
    sample(marks,vec2(x.mul(markPx/1024),y.mul(markPx).add(row).div(512))).r
  const inside=(x:ReturnType<typeof along>,y:ReturnType<typeof along>,w:number,h:number)=>
    float(x.greaterThan(0).and(x.lessThan(w)).and(y.greaterThan(0)).and(y.lessThan(h)))
  const x=along(-4,markWide),y=p.y.sub(nameFoot)
  let mark=at(x,y,0).mul(inside(x,y,markWide,1.5))
  const up=p.y.sub(scaleFoot)
  for(const z of draughts){
    const x=along(z,1)
    mark=mark.add(at(x,up,nameRow).mul(inside(x,up,1,2.9)))
  }
  return mark.mul(float(hull))
}

// Name and draught figures as brush strokes, with a wavering hand.
function paintedMarks(){
  const data=new Uint8Array(1024*512),ring=(cy:number,h:number,from=0,to=2*Math.PI):number[][]=>
    Array.from({length:19},(_,i)=>{const a=from+(to-from)*i/18;return [.5+.42*Math.cos(a),cy+h*Math.sin(a)]})
  const glyphs:Record<string,number[][][]>={
    A:[[[.02,0],[.5,1],[.98,0]],[[.2,.34],[.8,.34]]],
    C:[[[.92,.76],...ring(.5,.5,.25*Math.PI,1.75*Math.PI),[.92,.24]]],
    R:[[[.1,0],[.1,1],[.6,1],[.88,.88],[.9,.68],[.62,.5],[.1,.5]],[[.52,.5],[.95,0]]],
    L:[[[.12,1],[.12,0],[.9,0]]],O:[ring(.5,.5)],I:[[[.5,0],[.5,1]]],
    2:[[[.1,.74],[.25,.95],[.55,1],[.85,.86],[.86,.64],[.1,0],[.92,0]]],
    4:[[[.7,0],[.7,1],[.06,.32],[.96,.32]]],
    6:[[[.82,.92],[.45,.96],[.16,.62],[.1,.3],[.3,.03],[.65,0],[.9,.2],[.82,.48],[.5,.58],[.14,.42]]],
    8:[ring(.26,.26),ring(.76,.23)]
  }
  function stroke(points:number[][],r:number,seed:number){
    for(let k=1;k<points.length;k++){
      const [ax,ay]=points[k-1],[bx,by]=points[k],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1
      for(let y=Math.floor(Math.min(ay,by)-r-2);y<=Math.max(ay,by)+r+2;y++)for(let x=Math.floor(Math.min(ax,bx)-r-2);x<=Math.max(ax,bx)+r+2;x++){
        if(x<0||y<0||x>1023||y>511)continue
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l))
        const wave=.9*Math.sin(x*.23+seed)+.7*Math.sin(y*.31+seed*2)
        const v=Math.max(0,Math.min(1,r+wave-Math.hypot(x-ax-dx*t,y-ay-dy*t)+.5))
        data[y*1024+x]=Math.max(data[y*1024+x],v*255)
      }
    }
  }
  function write(ch:string,x:number,y:number,w:number,h:number,r:number,seed:number){
    const lean=.012*Math.sin(seed*7)*h,rise=.014*Math.sin(seed*5)*h
    for(const line of glyphs[ch]??[])stroke(line.map(([a,b])=>[x+a*w+b*lean,y+rise+b*h]),r,seed)
  }
  let x=24
  for(const [i,ch] of [...'CARALLO II'].entries()){
    const w=ch==='I'?34:ch===' '?44:78
    write(ch,x,18,w,104,8.4,i+1)
    x+=w+(ch===' '?0:23)
  }
  for(let i=0;i<4;i++){
    const y=nameRow+14+i*64
    write('2468'[i],8,y,30,36,4,i+3)
    for(let k=0;k<4;k++)stroke([[k?62:50,y+k*16],[82,y+k*16]],2,i+k)
  }
  const map=new T.DataTexture(data,1024,512,T.RedFormat)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=8
  map.needsUpdate=true
  return map
}

// Paint and packed surface relief (height, roughness, metalness). The
// local pools of light are baked into a smaller emissive layer so the
// existing seven work lights need no new per-pixel lights or shadow maps.
function shipyard(){
  const paint=new Uint8ClampedArray(width*height*4)
  const detail=new Uint8ClampedArray(width*height*4)
  const glow=new Uint8ClampedArray(width*height)
  let seed=3461
  function grit(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return (seed>>>8)/16777216-.5
  }
  function texel(x:number,y:number,r:number,g:number,b:number,h:number,rough:number,metal:number,light=0){
    const i=(x+width*y)*4
    paint[i]=r;paint[i+1]=g;paint[i+2]=b;paint[i+3]=255
    detail[i]=h;detail[i+1]=rough;detail[i+2]=metal;detail[i+3]=255
    if(light>0){
      const k=((x>>1)+(width>>1)*(y>>1))*4
      glow[k]=light;glow[k+1]=light*.53;glow[k+2]=light*.183;glow[k+3]=255
    }
  }
  // Combine narrow run-off streaks with broad stains from the scuppers.
  const wet=Array.from({length:width},()=>grit()+.5)
  const along=(n:number)=>wet[n&1023]
  const hair=(n:number)=>Math.max(0,1-Math.abs(n))
  for(let x=0;x<width;x++){
    const z=halfLength*(1-2*(x-2)/1019)
    const mark=Math.round((z-cargoLamps[0])/10)
    const reach=Math.abs(z-(cargoLamps[mark]??-100))
    const drain=Math.abs(z+26-Math.round((z+26)/3.9)*3.9)
    const streak=Math.max(0,1-drain*1.27)*(.34+.66*along(x))
    const film=along(x)*.51+along(x>>2)*.32+along(x>>4)*.17
    for(let y=0;y<132;y++){
      const h=(y-18)/18,noise=grit()
      const band=Math.floor((y-5)/30)
      const join=(x+(band%2)*29)%64
      const joint=(y-5)%30
      const seam=join===0||!joint?1:join===1||joint===1?-1:0
      const bevel=6*Math.abs(join/32-1)**4+5*Math.abs(joint/15-1)**4
      const tide=.59+.06*(film-.5)+noise*.027
      const oxide=Math.max(0,streak*.98+film*.58-.32)*Math.max(0,1-Math.abs(4.07-h)*.29)
      const plate=8*along(Math.floor(x/64)+band*21)
      const salt=noise*12+14*(film-.5)-bevel+plate+seam*9
      const water=1-Math.min(1,Math.abs(h-.22)*2.1)
      const red=h<tide,lip=h>4.46
      const ao=Math.min(1,Math.max(.41,(4.65-h)*2.45))
      const beam=h<4.2?Math.max(0,1-(4.2-h)*.22)/(1+(reach/(.66+(4.2-h)*.28))**2):0
      texel(x,y,((red?152:lip?148:55)+salt+oxide*110)*ao,
        ((red?52:lip?152:79)+salt-oxide*13)*ao,
        ((red?35:lip?147:95)+salt-oxide*62)*ao,
        122+noise*6+seam*27+oxide*15,214+oxide*36-52*water+noise*24,12,beam*87)
    }
  }
  // Two steel box side panels with pressed ribs and rusted sill plates.
  // The 240 px door tile carries the hinges, stays and painted placards.
  for(let j=0;j<133;j++)for(let x=0;x<width;x++){
    const end=x>=770,u=end?(x-779)/240:((x%386)-5)/376,v=(j-4)/121
    const fold=(u*(end?2:26)+8)%1
    const rib=end?0:Math.max(-1,Math.min(1,(Math.abs(fold-.5)-.21)*14))
    const edge=Math.min(v,1-v,u*2,2-u*2)
    const bar=end&&(Math.abs(fold-.5)>.467||Math.abs(v-.5)>.429)
    const chip=along(x+37)*Math.max(0,1-edge*7)
    const salt=grit()*11+along(x)*10+7*along(x>>3)-68*chip
    const value=(bar?97:222)+17*rib+salt-64*hair(edge*25)
    const lock=end&&u>.54&&u<.72&&v>.74&&v<.88
    const sign=!end&&x>390&&u>.05&&u<.21&&v>.68&&v<.85
    const paper=lock||sign
    const ink=paper&&(j%5===1||j%5===2)&&x%11<8&&u>(end?.56:.065)&&u<(end?.7:.196)
    const label=ink?68:250
    texel(x,135+j,paper?label:value+chip*38,paper?label*.95:value,paper?label*.75:value-chip*42,
      128+rib*84+grit()*6-(bar?22:0),212+grit()*20,8)
  }
  for(let y=272;y<height;y++)for(let x=0;x<width;x++){
    const gritLine=along(x)*.5+along(y*3)*.5
    const noise=grit()*14+gritLine*12-6
    let value=217+noise,light=0,rough=159,bump=125+noise*.4
    if(x<514&&y<375){
      const d=Math.abs(y-321)
      const line=d>27&&d<31
      const tread=(x+y)%8===1||(x-y)%8===1
      const weld=x%64===3
      const shade=1-.35*Math.min(1,(d/42)**6)
      const steel=(74+noise+(tread?13:0)-(weld?24:0))*shade
      texel(x,y,line?231:steel*.83,line?184:steel,line?82:steel*1.03,tread?160:weld?86:128,205,16)
      continue
    }
    if(x<514){
      const join=(x+Math.floor(y/64)*57)%113
      const rust=(86+grit()*29)*Math.max(0,1-join/10)*along(x)
      value+=15-47*hair((y-506)/21)-29*hair((y-383)/8)
      texel(x,y,value-rust*.16,value-rust*.75,value-rust,join===0?149:bump,rough,14)
      continue
    }
    if(x>=852&&x<958)value=64+noise
    else if(x<739&&y<375){
      const u=(x-520)/212,v=(y-277)/90
      const shade=Math.max(0,Math.min(1,v+.14*Math.sin(u*17)))
      const line=hair((u-.28*v-.45)*9)
      value=59+117*shade+53*line
      rough=46
    }else if(x<846&&y<375){
      const border=Math.min(x-748,828-x,y-277,367-y)
      light=border<5?28:164+grit()*7
      value=light+56
    }
    texel(x,y,value,value,value,bump,rough,18,light)
  }
  function texture(data:typeof paint,size:number,srgb=false){
    const map=new T.DataTexture(new Uint8Array(data.buffer),width/size,height/size)
    if(srgb)map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const map=texture(paint,1,true),surface=texture(detail,1),emissiveMap=texture(glow,2)
  const mat=new T.MeshStandardNodeMaterial({
    map,vertexColors:true,side:T.DoubleSide,bumpMap:surface,bumpScale:.021,
    roughnessMap:surface,roughness:1,metalnessMap:surface,metalness:1,
    emissiveMap,emissive:0xffffff
  })
  const marks=paintedMarks()
  weathered(mat,sample(surface).r.mul(.021),.011,marks)
  mat.addEventListener('dispose',()=>{map.dispose();surface.dispose();emissiveMap.dispose();marks.dispose()})
  return mat
}

// The skin and fittings each occupy one indexed mesh. Everything uses
// ship-local metres, with -Z forward and +X towards the control boat.
export function deckCrane(parent:T.Group){
  const work=batch(parent,.18,.49)
  const {box,disc,rod}=work
  const positions:number[]=[],colours:number[]=[],uv:number[]=[],faces:number[]=[]
  const tint=new T.Color()
  function panel(a:Point,b:Point,c:Point,d:Point,tile:Tile,colour=0xffffff){
    const [x,y,w,h]=tile,i=positions.length/3
    positions.push(...a,...b,...c,...d)
    tint.setHex(colour)
    for(let k=0;k<4;k++){
      colours.push(tint.r,tint.g,tint.b)
      uv.push((x+(k===1||k===2?w:0))/width,(y+(k>=2?h:0))/height)
    }
    faces.push(i,i+1,i+2,i,i+2,i+3)
  }
  function side(x:number,y:number,z:number,h:number,d:number,tile:Tile,colour=0xffffff){
    const a=z+d*.5,b=z-d*.5
    panel([x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],tile,colour)
  }
  function end(x:number,y:number,z:number,w:number,h:number,tile:Tile,colour=0xffffff){
    const a=x-w*.5,b=x+w*.5
    panel([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],tile,colour)
  }
  function ring(x:number,y:number,z:number,r:number,wire:number,tone:number,n=12){
    const p=(i:number):Point=>[x,y+r*Math.sin(i*2*Math.PI/n),z+r*Math.cos(i*2*Math.PI/n)]
    for(let j=1;j<=n;j++)rod(p(j-1),p(j),wire,tone)
  }
  const frames=[
    [-halfLength,.03,1.29],[-43.4,1.38,1.17],[-42,3.82,.93],[-40,6.27,.64],
    [-37,8.77,.27],[-34,10.31,.12],[-31,11.27,.04],[-28,edge,0],
    ...Array.from({length:12},(_,j)=>[-23+j*4.5,edge,0]),[31,edge,0],[36,11.35,.09],[40,10.72,.19],[42.6,9.08,.27],
    [43.9,6.23,.29],[halfLength,.01,.29]
  ]
  // One UV chart runs from transom to bow, so no weld jumps at a frame.
  const u=(z:number)=>2+1019*(.5-z/(2*halfLength))
  const v=(y:number)=>18+y*18
  const skin=(w:number,y:number)=>w*Math.min(1,.97+.03*(y-.52)/3.19)
  for(let j=1;j<frames.length;j++){
    const [a,p,da]=frames[j-1],[b,q,db]=frames[j]
    const h=deck+da,k=deck+db
    panel([-p,h,a],[-q,k,b],[q,k,b],[p,h,a],walkway,0x969696)
    for(const s of [-1,1]){
      for(const [lo,hi] of [[-.85,.59],[.59,3.71],[3.71,deck]]){
        const atBow=hi===deck?h:hi,atStern=hi===deck?k:hi
        panel([s*skin(q,lo),lo,b],[s*skin(p,lo),lo,a],[s*skin(p,atBow),atBow,a],
          [s*skin(q,atStern),atStern,b],[u(b),v(lo),u(a)-u(b),v((atBow+atStern)*.5)-v(lo)])
      }
      panel([s*q*.61,-3.4,b],[s*p*.61,-3.4,a],[s*skin(p,-.85),-.85,a],
        [s*skin(q,-.85),-.85,b],[18,3,224,6])
      rod([s*p,h-.046,a],[s*q,k-.046,b],.087,steel)
      if(a>=-28&&b<=31)continue
      for(const y of [.51,1.01])rod([s*p*.99,h+y,a],[s*q*.99,k+y,b],.039,steel)
      rod([s*p*.99,h,a],[s*p*.99,h+1.03,a],.042,iron)
    }
  }
  // Hawse pipes and two stocked anchors in the flare of the bow.
  for(const s of [-1,1]){
    const pos=(y:number,d:number):Point=>[s*(10.385+.314*d),y,-34+d]
    const centre=pos(3.36,0)
    rod([s*9.61,3.36,-33.77],centre,.58,tar)
    const lip=(i:number)=>pos(3.36+.54*Math.cos(i*.523599),.56*Math.sin(i*.523599))
    for(let i=0;i<12;i++)rod(lip(i),lip(i+1),.075,steel)
    rod(centre,pos(1.37,.12),.121,iron)
    for(const d of [-1,1]){
      rod(pos(1.39,.12),pos(1.74,.12+d*.88),.106,tar)
      rod(pos(1.74,.12+d*.88),pos(2.14,.12+d*.71),.144,iron)
    }
    // Keep the post clear of both deckhands and the z=8 loading gate.
    const stops=Array.from({length:30},(_,i)=>-28+i*2).concat(31)
    if(s>0)stops.splice(16,4,4.75,6.78,9.22,10.9)
    for(let i=0;i<stops.length;i++){
      const z=stops[i],next=stops[i+1]
      rod([s*11.387,deck,z],[s*11.387,5.78,z],.033,steel)
      if(i===stops.length-1||s>0&&z<8&&next>8)continue
      for(const y of [5.2,5.76])box(s*11.387,y,(next+z)/2,.061,.056,next-z+.01,steel)
    }
    for(let j=0;j<15;j++){
      const z=-26+j*3.9
      box(s*11.517,4.074,z,.039,.232,1.09,tar)
      box(s*11.548,4.196,z,.088,.038,1.18,steel)
    }
    for(const z of [-23,-15,15,29]){
      box(s*10.39,4.82,z,1.22,.14,.68,tar)
      for(const d of [-.32,.32]){
        disc(s*10.39+d,4.88,z,.166,.341,iron)
        disc(s*10.39+d,5.216,z,.201,.055,steel)
      }
    }
  }
  // Recessed rub strakes and tyre fenders suspended by their own chains.
  for(const z of [-23,-17,-10,2,10,18,28]){
    rod([11.109,.04,z],[11.47,4.58,z],.164,tar)
    box(11.515,4.49,z,.135,.29,.4,iron)
  }
  for(const z of [-15,3.19,11.77]){
    for(const s of [-1,1])rod([11.49,4.68,z+s*.67],[11.55,2.74,z+s*.37],.025,iron)
    ring(11.51,2.41,z,.515,.141,tar)
  }
  // Pilot ladder with long spreader treads and twin rails led to the deck.
  for(const z of [4.86,5.38]){
    rod([11.57,.45,z],[11.61,4.82,z],.026,0xb39469)
    rod([11.61,4.82,z],[11.39,5.23,z],.026,ivory)
  }
  for(let j=0;j<13;j++){
    const y=.59+j*.338
    box(11.575+.003*j,y,5.12,.16,.046,j%6===0?1.44:.66,j<3?tar:0xae7945)
  }
  ring(11.51,2.92,.56,.238,.018,ivory)
  box(11.51,2.92,.56,.032,.044,.78,ivory)
  for(const z of cargoLamps){
    box(11.49,4.21,z,.114,.443,1.14,iron)
    box(11.57,4.43,z,.28,.06,1.18,tar)
  }
  for(let j=0;j<6;j++){
    const z=-32+j*8
    const sill=j===0?.12:0
    box(-1.08,4.84+sill*.5,z,14.61,.18+sill,7.96,iron)
    if(j>0)panel([6.33,4.769,z+3.99],[10.85,4.769,z+3.99],[10.85,4.769,z-3.99],[6.33,4.769,z-3.99],walkway)
    // Boxes sit on the hatch covers. Leave the two cut-outs in the
    // second tier open, including their edges and their corrugated roofs.
    const colours=[0xc35337,0x36899a,0xd9ad55,0x487f79,0x99432f,0x8495a3]
    for(let row=0;row<2;row++)for(let lane=0;lane<5;lane++){
      if(row&&lane<2&&j%3===0)continue
      const x=4.735-lane*2.61,y=4.94+sill+row*2.63
      const colour=colours[(j*5+row*2+lane*3)%colours.length]
      const tile:Tile=[stack[0]+((lane+j+row)%2)*386,stack[1],stack[2],stack[3]]
      const left=x-1.28,right=x+1.28,a=z-3.94,b=z+3.94,h=y+2.56
      side(right,y,z,2.56,7.88,tile,colour)
      side(left,y,z,2.56,7.88,tile,colour)
      panel([left,h,b],[left,h,a],[right,h,a],[right,h,b],tile,colour)
      end(x,y,b,2.56,2.56,doors,colour)
      end(x,y,a,2.56,2.56,doors,colour)
      if(lane===0||row&&lane===2){
        for(const z0 of [a,b])box(right,y+1.28,z0,.11,2.6,.106,iron)
        for(const h0 of [y+.03,h-.03])box(right,h0,z,.086,.084,7.89,steel)
      }
      if(j===5||j===2&&row&&lane<2){
        for(const k of [-.93,-.28,.28,.93]){
          box(x+k,y+1.28,b+.038,.051,2.46,.068,steel)
          box(x+k,y+.76,b+.082,.17,.086,.074,iron)
        }
      }
    }
  }
  // Tiers of accommodation, observation wings and angled bridge windows.
  // The inboard face of the crane is clear of the sling at (10.22, 8).
  box(0,8.62,26,17.18,7.74,12,0xcbd6d1)
  for(const s of [-1,1]){
    side(s*8.61,deck,26,7.56,12,house)
    for(let floor=0;floor<3;floor++){
      const y=deck+2.5*floor
      box(s*8.92,y+2.39,26,1.22,.16,12.99,ivory)
      for(let i=0;i<7;i++){
        const z=21.14+i*1.58
        const lit=(i*5+floor*3)%7<2
        box(s*8.647,y+1.44,z,.11,.81,1.03,iron)
        side(s*8.714,y+1.14,z,.61,.84,lit?lamp:pane,lit?0xbb752e:0x487e90)
        box(s*8.78,y+1.85,z,.29,.05,1.07,steel)
        if(floor>0)box(s*9.42,y+.39,z,.053,.98,.053,steel)
      }
      if(floor>0)for(const d of [.31,.86])box(s*9.42,y+d,26,.044,.051,12.77,steel)
    }
    // Liferaft canisters and an enclosed rescue boat on twin davits.
    for(let j=0;j<3;j++)rod([s*10.26,5.39,20.68+j*1.16],[s*9.12,5.39,20.68+j*1.16],.405,ivory)
    for(const z of [25,29.5]){
      box(s*9.69,6.63,z,.21,3.75,.29,iron)
      rod([s*9.69,8.39,z],[s*10.55,8.86,z],.137,steel)
      box(s*10.55,7.65,z,.052,2.42,.052,tar)
    }
    const tender:Point[][]=[]
    for(const [dz,r] of [[-3,.07],[-2,.79],[-1,1],[1.3,1],[2.34,.74],[2.96,.12]]){
      tender.push(Array.from({length:10},(_,i):Point=>[s*10.28+.79*r*Math.cos(i*.628319),
        6.37-.86*r*Math.sin(i*.628319),27.3+dz]))
    }
    work.loft(tender,orange)
    for(let j=0;j<4;j++)box(s*11,6.61,26+j*.78,.08,.37,.62,glass)
  }
  box(0,12.39,23,21.49,.26,7.37,steel)
  box(0,13.52,23,15.31,2.18,5.96,ivory)
  box(0,14.77,23,16.04,.24,6.81,ivory)
  for(let j=-5;j<=5;j++){
    const x=j*1.37
    panel([x-.641,13.33,19.94],[x+.641,13.33,19.94],[x+.641,14.48,19.71],
      [x-.641,14.48,19.71],j===3?lamp:pane,glass)
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)side(s*7.68,13.25,20.88+j*1.4,1.22,1.26,pane,glass)
    box(s*9.7,12.97,19.46,1.92,.93,.19,ivory)
    for(const z of [19.55,26.51])rod([s*8.51,10.41,z],[s*10.61,12.32,z],.073,steel)
  }
  box(0,14.39,30,4.51,4.22,3.84,orange)
  box(0,16.72,30,4.61,.85,3.95,tar)
  for(const s of [-1,1])disc(s*.87,16.82,30,.64,1.17,iron)
  disc(0,14.85,23,.15,6.81,ivory)
  for(const y of [16,18.71,20.2])box(0,y,23,5,.16,.27,steel)
  for(const s of [-1,1]){
    rod([0,20.2,23],[s*4,14.85,25],.026,steel)
    disc(s*2,18.7,23,.039,1.93,iron)
    disc(s*3.8,14.85,21,.27,.92,steel)
    box(s*3.8,15.82,21,2.61,.186,.34,ivory)
  }
  // Floodlight housings, watch platforms, safety ladders and winches.
  const flood=(x:number,y:number,z:number)=>{
    box(x,y,z,.39,.52,1.08,tar)
    side(x+.203,y-.182,z,.364,.89,lamp)
    box(x+.04,y+.273,z,.57,.083,1.18,steel)
  }
  for(const z of [-26,-13,16]){
    disc(8.4,deck,z,.122,6,iron)
    rod([8.4,10.7,z],[9.64,10.44,z],.084,steel)
    flood(9.58,10.4,z)
    box(8.39,5.1,z,.75,.7,.76,iron)
  }
  for(const z of [-20,-6,13]){
    box(9.19,4.91,z,1.78,.31,1.79,iron)
    disc(9.19,5.06,z,.542,.58,steel)
    for(let j=0;j<6;j++)disc(9.19,5.11+j*.075,z,.554,.061,0x75523c)
    disc(9.19,5.62,z,.646,.11,iron)
  }
  // The trolley in express-haul.ts travels on the underside of this
  // bridge at local y=16, z=8. Keep the work deck clear during the lift.
  disc(8,deck,8,1.057,.32,iron)
  disc(8,5.06,8,.864,10.83,warm)
  for(const y of [5.23,5.49,8.97,9.21,10.58,13.75,15.18])disc(8,y,8,.89,.104,iron)
  for(const z of [7.68,8.32])box(8.966,7.93,z,.066,5.71,.064,steel)
  for(let j=0;j<18;j++)box(8.96,5.33+j*.298,8,.07,.044,.69,steel)
  box(8.31,10.57,8,3.38,.3,3.34,iron)
  box(8.4,12,8,2.82,2.65,2.76,warm)
  box(8.4,13.41,8,3.11,.22,3.11,warm)
  for(let j=0;j<3;j++){
    side(9.821,11.58,7.18+j*.82,1.43,.746,pane,glass)
    end(7.58+j*.82,11.58,9.394,.746,1.43,pane,glass)
  }
  for(const z of [6.635,9.365]){
    rod([8.34,9.31,8],[9.82,10.55,z],.106,iron)
    rod([8.34,9.31,8],[6.96,10.55,z],.096,iron)
    box(8.4,11.46,z,.1,.11,.1,steel)
  }
  // Slatted machinery hatch, warning paint and the operator's window seals.
  for(let j=0;j<7;j++)box(9.824,10.88+j*.069,8,.05,.027,1.36,iron)
  for(let j=0;j<8;j++)box(10.007,10.575,6.62+j*.39,.013,.212,.188,j%2?tar:warm)
  for(const y of [11.49,13.04])box(9.84,y,8,.103,.069,2.61,tar)
  for(const z of [7.59,8.41])box(9.84,12.25,z,.07,1.51,.06,tar)
  for(let j=0;j<3;j++){
    const z=7.18+j*.82
    rod([9.87,11.61,z+.12],[9.87,12.61,z-.152],.016,iron)
  }
  flood(9.89,13.18,8)
  for(const z of [7.52,8.48]){
    box(14.76,16.49,z,16.52,.31,.177,warm)
    box(14.76,16.34,z,16.54,.082,.241,iron)
    box(14.76,17.72,z,16.52,.19,.17,warm)
    for(let i=0;i<16;i++){
      const x=6.77+i
      rod([x,i%2?17.72:16.48,z],[x+1,i%2?16.48:17.72,z],.074,warm)
      if(i%2===0)box(x,17.73,8,.116,.112,1.1,steel)
    }
    rod([8,15.9,z],[8,20.99,z],.169,warm)
    for(const x of [15,21.93])rod([8,20.93,z],[x,17.71,z],.045,iron)
  }
  box(8,21,8,.54,.33,1.31,iron)
  for(const z of [7.47,8.53]){
    disc(21.92,17.82,z,.06,.69,steel)
    rod([9.08,18.48,z],[21.92,18.48,z],.023,steel)
    for(let i=0;i<7;i++)box(9.08+2*i,18.13,z,.042,.71,.042,steel)
  }
  box(6.78,16,8,1.49,1.49,1.51,iron)
  for(let j=0;j<6;j++)box(22.81,16.57+j*.19,8,.376,.19,1.27,j%2?tar:warm)
  work.finish()
  // Crane, rails and hatches rust with the rest of the ship.
  const fittings=parent.children.at(-1) as T.Mesh,old=fittings.material as T.Material
  const coat=new T.MeshStandardNodeMaterial({vertexColors:true,metalness:.05,roughness:.84})
  weathered(coat,float(0),0)
  old.dispose()
  fittings.material=coat
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  const shell=new T.Mesh(shape,shipyard())
  shell.name='Augacero · casco, carga y puente'
  parent.add(shell)
}
