import * as T from 'three/webgpu'
import {batch} from './deck.ts'

type Point=[number,number,number]
type Tile=[number,number,number,number]
const navy=0x223448,tar=0x121e2b,steel=0xbacbd0,white=0xf3f1e6
const orange=0xff6029,mint=0x0ad8bd,trim=0xe0b358
const paint:Tile=[5,5,502,88],tube:Tile=[5,106,502,78]
const motor:Tile=[5,196,247,100],quilt:Tile=[265,196,242,100]
const tread:Tile=[5,309,247,88],glass:Tile=[265,309,242,88]
const alloy:Tile=[5,412,156,94],vent:Tile=[174,412,139,94],dash:Tile=[326,412,181,94]

// One procedural atlas for all four boats. R is relief, G is roughness
// and B is metalness. Only instrument glass has its own light.
function coatings(){
  const albedo=new Uint8ClampedArray(512*512*4),surface=new Uint8ClampedArray(albedo.length)
  const lights=new Uint8ClampedArray(128*128*4)
  let seed=178
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216-.5
  const grain=Array.from({length:512},noise)
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=4*(y*512+x),n=noise(),line=grain[y]
    let value=235+n*5,h=128+n*3,r=84,b=17
    let red=1,green=1,blue=1
    if(y<100){
      const u=(x-5)/502,v=(y-5)/88
      const streak=Math.max(0,1-v*2.2)
      const fading=1-.35*Math.max(0,1-(1-v)*6)-.17*streak
      const water=streak*(7+grain[x]*21+9*Math.sin(u*70+v*8))
      value=(231+line*4+water+n*9)*fading
      r=73+n*12-31*streak
      h+=water*.13
    }else if(y<190){
      const u=(x-5)/502,v=(y-106)/78
      const seam=Math.abs(u*6-Math.round(u*6))
      const edge=seam<.033,thread=(x+y)%3===0
      value=(edge?160:223)+n*12+(thread?4:0)+line*5
      if(Math.abs(v-.5)<.069)value=95+11*line
      if(Math.abs(v-.618)<.017)value=255
      h=(edge?152:128)+n*8+(thread?8:0)
      r=158+n*22
    }else if(y<303&&x<258){
      // Wrapped engine cover. The rear lamp itself remains animated.
      const u=Math.abs((x-128.5)/247),v=(y-196)/100
      const slash=v-u*.79
      const intake=u>.183&&u<.328&&slash>.35&&slash<.54
      const band=Math.abs(v-.254)<.017||Math.abs(v-.79)<.014
      const shine=Math.max(0,1-Math.abs(u-.108+.038*v)*33)
      value=(v<.25?62:89)+45*shine+13*v+n*4
      red=.77;green=.88
      r=49+8*v;b=38
      if(band){value=36;h=92}
      if(intake){value=(x+y*2)%6<2?17:59;h=value+48;r=141}
      if(u>.075&&u<.392&&slash>.175&&slash<.244){
        value=248;red=1;green=.32;blue=.117
      }else if(u>.075&&u<.44&&slash>.25&&slash<.268)value=245
      if(v>.89){value=67+line*6;r=86}
    }else if(y<303){
      const u=(x-265)/242,v=(y-196)/100
      const crease=Math.min(u,1-u,v,1-v)
      const seam=Math.min(Math.abs((u+v*.51)*6%1-.5),Math.abs((u-v*.51+1)*6%1-.5))
      value=(seam<.047?153:223)+n*18-55*Math.max(0,1-crease*11)
      if(Math.abs(crease-.045)<.01&&((x+y)%6)>1)value=250
      h=(seam<.047?96:142)+n*12;r=153+n*19
    }else if(y<405&&x<258){
      const slot=(x+3)%22<3,tick=(x+y)%7===0||(x-y)%7===0
      value=(slot?75:175)+(tick?24:0)+line*7+n*13
      h=slot?78:tick?154:119;r=182+n*27
    }else if(y<405){
      const u=(x-265)/242,v=(y-309)/88
      const glint=Math.max(0,1-Math.abs(u-v*.233-.46)*8)
      const border=Math.min(u,1-u,v,1-v)
      value=64+89*v+62*glint+16*Math.cos(u*7)
      if(border<.038)value=39
      red=.43;green=.77;r=33;b=38
    }else if(x<169){
      value=213+n*14+line*26;r=67+line*29;b=137
    }else if(x<319){
      const hole=(x+y*2)%8<5&&y%4!==0
      value=hole?21:71;h=hole?76:148;r=153
    }else{
      const u=(x-326)/181,v=(y-412)/94
      const d=Math.hypot((Math.abs(u-.5)-.23)*2,v-.5)
      const glow=Math.abs(d-.317)<.027||Math.abs(u-.5)<.021&&Math.abs(v-.5)<.17
      value=glow?201:52+n*4;r=38
      if(glow){
        const j=4*((x>>2)+(y>>2)*128)
        lights[j]=28;lights[j+1]=124;lights[j+2]=193;lights[j+3]=255
      }
    }
    albedo[i]=value*red;albedo[i+1]=value*green;albedo[i+2]=value*blue;albedo[i+3]=255
    surface[i]=h;surface[i+1]=r;surface[i+2]=b;surface[i+3]=255
  }
  // The fictitious 450 series is legible from the chase camera.
  const series=[9,9,9,15,1,1,1,0,15,8,8,14,1,1,14,0,6,9,9,9,9,9,6]
  for(let j=0;j<3;j++)for(let y=0;y<7;y++)for(let x=0;x<4;x++){
    if(!(series[j*8+y]&(8>>x)))continue
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
      const i=4*(112+j*11+x*2+dx+(233-y*2+dy)*512)
      albedo[i]=229;albedo[i+1]=233;albedo[i+2]=224;surface[i]=144
    }
  }
  function layer(data:typeof albedo,n:number){
    const texture=new T.DataTexture(new Uint8Array(data.buffer),n,n)
    texture.magFilter=T.LinearFilter
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.generateMipmaps=true
    texture.anisotropy=4
    texture.needsUpdate=true
    return texture
  }
  const map=layer(albedo,512)
  map.colorSpace=T.SRGBColorSpace
  return {map,relief:layer(surface,512),emissiveMap:layer(lights,128),users:0}
}

let shared:ReturnType<typeof coatings>|undefined
function material(){
  const atlas=shared??=coatings()
  atlas.users++
  const mat=new T.MeshStandardMaterial({
    side:T.DoubleSide,vertexColors:true,map:atlas.map,
    bumpMap:atlas.relief,bumpScale:.006,roughnessMap:atlas.relief,roughness:1,
    metalnessMap:atlas.relief,metalness:1,emissiveMap:atlas.emissiveMap,emissive:0xffffff
  })
  function release(){
    mat.removeEventListener('dispose',release)
    if(--atlas.users)return
    atlas.map.dispose()
    atlas.relief.dispose()
    atlas.emissiveMap.dispose()
    shared=undefined
  }
  mat.addEventListener('dispose',release)
  return mat
}

// Smooth surfaces share vertices across neighbouring stations. Keep
// corners at spray rails and deck edges sharp by starting a new patch.
function mould(g:T.Group){
  const parts=batch(g,.21,.34)
  const positions:number[]=[],uv:number[]=[],colour:number[]=[],indices:number[]=[]
  const tint=new T.Color()
  function patch(rows:Point[][],tile:Tile,tone=0xffffff){
    const start=positions.length/3,n=rows[0].length
    tint.setHex(tone)
    for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
      positions.push(...rows[i][j])
      colour.push(tint.r,tint.g,tint.b)
      uv.push((tile[0]+j*tile[2]/(n-1))/512,(tile[1]+i*tile[3]/(rows.length-1))/512)
      if(!i||!j)continue
      const p=start+i*n+j
      indices.push(p-n-1,p-n,p,p-n-1,p,p-1)
    }
  }
  function panel(a:Point,b:Point,c:Point,d:Point,tile:Tile,tone=0xffffff){
    patch([[a,b],[d,c]],tile,tone)
  }
  function pad(x:number,y:number,z:number,w:number,d:number,tile:Tile,tone=0xffffff){
    panel([x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d],tile,tone)
  }
  function finish(name:string){
    parts.finish()
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colour,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material())
    mesh.name=name
    g.add(mesh)
  }
  return {...parts,patch,panel,pad,finish}
}
type Hull=ReturnType<typeof mould>
const eased=(n:number,p=.66)=>Math.sign(n)*Math.abs(n)**p
function arc(n:number,point:(a:number)=>Point){
  return Array.from({length:n+1},(_,j)=>point((2*j/n-1)*Math.PI))
}

// The six stern lamps installed by express-view stay clear of the rear
// moulding. Twin and triple installations use a different mounting pitch.
function outboard(h:Hull,x:number,patrol:boolean,stripe:number){
  const {box,rod,patch,panel}=h
  const z=patrol?5.73:4.51,scale=patrol?1.34:1
  const p=(u:number,y:number,v:number):Point=>[x+u*scale,y,z+v]
  const cowl=[
    [.52,.126,.205,.078],[.65,.17,.31,.062],[.86,.217,.374,.041],
    [1.086,.236,.424,.004],[1.318,.238,.445,-.047],[1.479,.231,.443,-.062],
    [1.618,.213,.412,-.079],[1.697,.185,.37,-.092],[1.738,.148,.295,-.11],
    [1.756,.059,.118,-.11],[1.76,.008,.017,-.11]
  ]
  patch(cowl.map(([y,w,d,lead])=>arc(20,a=>
    p(w*eased(Math.sin(a)),y,lead+d*eased(Math.cos(a))))),motor)
  box(x,1.322,z+.401,.384*scale,.113,.031,tar)
  box(x,1.379,z+.422,.352*scale,.013,.011,steel)
  box(x,1.315,z+.424,.304*scale,.043,.013,stripe)
  // A recessed service hatch closes the top of the engine cover.
  h.pad(x,1.761,z-.094,.108*scale,.205,vent)
  for(const s of [-1,1])box(x+s*.111*scale,1.755,z-.095,.014,.023,.428,navy)
  // Rear cooling slots and twin intake brows on the shoulders.
  for(let j=0;j<3;j++)box(x,1.462+j*.04,z+.379-j*.011,.274*scale,.021,.025,tar)
  for(const s of [-1,1]){
    rod(p(s*.229,1.52,-.236),p(s*.239,1.475,.182),.021,tar)
    rod(p(s*.24,1.47,-.222),p(s*.246,1.424,.129),.012,steel)
    rod(p(s*.157,.95,-.275),p(s*.147,.84,-.613),.032,tar)
    rod(p(s*.154,.485,-.482),p(s*.134,.775,-.27),.024,steel)
  }
  // The bracket, lower leg and skeg are distinct from the powerhead.
  box(x,.598,z-.505,.318*scale,.335,.197,navy)
  rod(p(0,.582,-.475),p(0,.619,.012),.091,steel)
  patch([[.66,.114,.205,.042],[.51,.107,.172,.059],[.04,.078,.153,.096],
    [-.31,.063,.169,.136],[-.44,.043,.096,.153],[-.61,.015,.024,.261]]
    .map(([y,w,d,a])=>arc(12,t=>p(w*Math.sin(t),y,a+d*Math.cos(t)))),paint,navy)
  box(x,-.08,z+.112,.342*scale,.029,.536,tar)
  rod(p(0,-.338,-.094),p(0,-.338,.382),.078,steel)
  for(let j=0;j<3;j++){
    const at=(r:number,turn:number,d:number):Point=>{
      const a=j*Math.PI*2/3+turn
      return p(r*Math.sin(a),-.338+r*Math.cos(a),d)
    }
    panel(at(.055,-.55,.274),at(.058,.45,.352),at(.183,.64,.303),at(.206,-.14,.251),alloy)
  }
}

// Keep the waterline, transom and chines in the same local coordinates
// as planing(), the canal clearance and the two existing spray emitters.
function planingHull(h:Hull,jet:boolean){
  const stations=jet?
    [[-4.56,.04,1.34],[-4.38,.76,1.27],[-3.88,1.32,1.15],[-2.7,1.62,.92],
      [-1.1,1.7,.74],[1.8,1.56,.58],[3.25,1.52,.54],[4,1.34,.51],[4.02,.02,.45]]:
    [[-5.57,.032,1.24],[-5.31,.43,1.17],[-4.86,.85,1.08],[-4.14,1.17,.95],
      [-3.22,1.41,.86],[-2.02,1.56,.8],[.5,1.6,.77],[2.65,1.58,.76],[3.94,1.44,.77],[3.96,.02,.68]]
  const {patch,rod,box}=h,accent=jet?mint:orange
  for(const s of [-1,1]){
    const row=(fraction:number,lift:number)=>stations.map(([z,w,y]):Point=>
      [s*w*fraction,y+lift*Math.min(1,w*.72),z])
    patch([row(0,-1.38),row(.51,-1.11),row(.77,-.74)],paint,navy)
    patch([row(.77,-.74),row(.865,-.78)],alloy,0x648486)
    patch([row(.865,-.78),row(.994,-.19),row(.93,0)],paint,jet?0x245064:0x415768)
    patch([row(.93,0),row(0,.047)],paint,jet?navy:0x4b5c6a)
    const tubeRow=(angle:number,extra=0)=>stations.map(([z,w,y]):Point=>{
      const r=Math.min(.34,w*.5)*(jet?.41:1)+extra
      return [s*(w*.94+r*Math.cos(angle)),y+.05+r*Math.sin(angle),z]
    })
    patch(Array.from({length:17},(_,j)=>tubeRow((j-8)*Math.PI/8)),tube,jet?mint:0x46535c)
    const trimline=tubeRow(0,.023),bead=tubeRow(-.43,.017),railing=tubeRow(1.37,.059)
    for(let j=1;j<stations.length;j++){
      rod(trimline[j-1],trimline[j],jet?.029:.048,accent)
      rod(bead[j-1],bead[j],.013,white)
      if(j===1||j===stations.length-1||jet)continue
      const a=railing[j-1],b=railing[j]
      const mid:Point=[(a[0]+b[0])*.5,(a[1]+b[1])*.5-.047,(a[2]+b[2])*.5]
      rod(a,mid,.017,0x96866a);rod(mid,b,.017,0x96866a)
      box(b[0],b[1]-.038,b[2],.167,.127,.231,tar)
      box(b[0],b[1]+.023,b[2],.046,.037,.211,steel)
    }
    // Anchor the existing deck navigation lamps to their sockets.
    box(s*1.32,1.114,-.65,.192,.084,.321,tar)
    if(jet)rod([s*1.38,.79,-.68],[s*1.32,1.09,-.65],.052,steel)
    box(s*(jet?.64:.78),jet?1.351:1.06,jet?-3.295:-3.895,.53,.207,.16,tar)
  }
}

function cockpit(h:Hull){
  const {rod,box,panel,pad,patch}=h
  for(let i=0;i<6;i++)outboard(h,(i-2.5)*.522,false,orange)
  // The load occupies two columns of three boxes, directly on the pad.
  box(0,.886,2.628,2.48,.238,2.38,0x37424c)
  pad(0,1.013,2.628,1.227,1.184,tread,0x68717d)
  box(0,.75,3.892,2.98,.323,.216,tar)
  rod([-1.479,.814,3.958],[1.479,.814,3.958],.058,steel)
  for(const s of [-1,1]){
    rod([s*1.239,1.045,1.46],[s*1.239,1.045,3.799],.029,steel)
    for(const z of [1.51,2.61,3.76])h.disc(s*1.239,.88,z,.022,.177,steel)
    for(let j=0;j<3;j++){
      const z=-4.36+j*.15
      rod([s*.29,1.068,z],[s*.79,1.031,z+.18],.037,orange)
    }
    box(s*.68,1.137,-1.24,.31,.339,1.47,navy)
    box(s*.673,1.17,-1.622,.309,.367,.174,tar)
    rod([s*.824,1.53,-1.55],[s*.74,2.15,-.78],.036,steel)
    rod([s*.74,2.15,-.78],[s*.883,1.47,-.18],.025,steel)
    panel([s*.872,1.46,-.201],[s*.833,1.49,-1.537],[s*.743,2.133,-.775],[s*.783,1.947,-.594],glass)
    panel([s*.931,1.04,-.32],[s*.931,1.04,-1.54],[s*.931,1.371,-1.54],[s*.931,1.371,-.32],vent)
    box(s*.926,1.399,-.94,.077,.079,1.237,orange)
  }
  // A recessed bow locker, rubber seal, hinges and offset latch.
  patch([[-3.812,1.005,.618],[-3.227,.958,.867],[-2.011,.889,.934],[-1.661,.884,.939]]
    .map(([z,y,r]):Point[]=>[[-r,y,z],[r,y,z]]),tread,0x788d94)
  box(0,.938,-2.922,1.052,.108,1.097,navy)
  panel([-.619,.972,-2.345],[.619,.972,-2.345],[.473,1.046,-3.499],[-.473,1.046,-3.499],quilt,0x445566)
  for(const s of [-1,1]){
    box(s*.334,1.038,-3.433,.138,.052,.112,steel)
    rod([s*.564,.958,-2.345],[s*.619,.963,-2.392],.015,steel)
    box(s*.986,.949,-2.801,.087,.067,.519,steel)
  }
  box(0,.997,-2.419,.207,.044,.144,steel)
  box(0,1.022,-2.423,.129,.017,.067,tar)
  rod([-.227,1.253,-4.975],[.227,1.253,-4.975],.049,steel)
  for(const x of [-.129,.129])h.disc(x,1.118,-4.975,.047,.129,steel)
  box(0,1.122,-.942,1.838,.665,1.199,white)
  box(0,1.471,-.935,1.866,.118,1.284,navy)
  rod([-.74,2.15,-.78],[.74,2.15,-.78],.033,steel)
  panel([-.821,1.517,-1.54],[.821,1.517,-1.54],[.74,2.145,-.78],[-.74,2.145,-.78],glass)
  box(0,1.513,-.285,1.295,.072,.149,tar)
  panel([-.628,1.516,-.319],[.628,1.516,-.319],[.628,1.831,-.622],[-.628,1.831,-.622],dash)
  rod([0,1.37,-.91],[0,1.73,-.31],.051,steel)
  rod([0,1.769,-.358],[0,1.82,-.211],.094,navy)
  const at=(a:number):Point=>[.328*Math.cos(a),1.8+.31*Math.sin(a),-.29-.094*Math.sin(a)]
  patch(Array.from({length:9},(_,j)=>{
    const theta=j*Math.PI/4,r=.031*Math.cos(theta)
    return arc(24,a=>{
      const [x,y,z]=at(a)
      return [x+r*Math.cos(a),y+r*Math.sin(a),z+.031*Math.sin(theta)]
    })
  }),tube,tar)
  for(let j=0;j<3;j++)rod([0,1.8,-.29],at(j*Math.PI*2/3),.018,steel)
  for(const x of [-.709,0,.709]){
    const w=x===0?.383:.296
    box(x,1.029,.659,2*w,.37,.832,navy)
    pad(x,1.22,.659,w,.404,quilt,0x475361)
    const ribs=[[1.008,.823,w],[1.331,.93,w],[1.632,1.024,w*.92],[1.79,1.077,w*.72]]
    patch(ribs.map(([y,z,r])=>arc(16,a=>[x+r*eased(Math.sin(a)),y,z+.114*eased(Math.cos(a))])),quilt,0x415163)
    pad(x,1.79,1.077,w*.717,.113,quilt,0x465667)
    box(x,1.418,1.051,.159,.176,.043,navy)
    box(x,1.442,1.078,.107,.033,.017,steel)
    rod([x-w*.835,1.626,1.13],[x+w*.835,1.626,1.13],.024,orange)
  }
}

function waterjet(h:Hull){
  const {box,rod,patch,panel,pad}=h
  const hood=[[-4.43,1.353,.15,.02],[-3.75,1.089,.983,.224],[-3.35,1.001,1.078,.385],
    [-2.846,.925,1.132,.84],[-2.23,.819,1.153,1.071],[-1.67,.78,.95,1.13],[-.92,.72,.657,.753],[-.776,.76,.504,.469]]
  const cover=[[-1.074,.81,.593,.495],[-.667,.756,.582,.511],[-.04,.695,.549,.527],
    [.694,.684,.698,.619],[1.217,.666,.714,.75],[1.659,.639,.662,.642],[2.064,.636,.394,.332],[2.091,.681,.029,.081]]
  function fair(rows:number[][],tile:Tile,tone:number){
    patch(rows.map(([z,y,r,d])=>arc(20,a=>[r*eased(Math.sin(a),.77),
      y+d*(.396+.604*eased(Math.cos(a),.71)),z])),tile,tone)
  }
  fair(hood,paint,0x687f8b)
  fair(cover,quilt,0x465361)
  for(const s of [-1,1]){
    patch([1.044,1.275].map(a=>hood.map(([z,y,r,d]):Point=>
      [s*r*eased(Math.sin(a),.77)*1.021,y+d*(.404+.611*eased(Math.cos(a),.71)),z])),paint,mint)
    // Longitudinal intake trim follows the actual camber of the fairing.
    patch([.426,.884].map(a=>hood.slice(2,6).map(([z,y,r,d]):Point=>
      [s*r*eased(Math.sin(a),.77)*1.018,y+d*(.428+.613*eased(Math.cos(a),.71)),z])),vent)
    patch([.27,.354].map(a=>hood.slice(1,6).map(([z,y,r,d]):Point=>
      [s*r*eased(Math.sin(a),.77)*1.018,y+d*(.433+.608*eased(Math.cos(a),.71)),z])),paint,mint)
    rod([s*.621,1.097,.352],[s*.704,1.244,1.439],.053,mint)
    rod([s*.704,1.244,1.439],[s*.417,1.017,2.018],.053,mint)
    box(s*1.09,.715,.348,.731,.134,3.469,navy)
    pad(s*1.09,.786,.348,.338,1.719,tread,0x5c7f86)
    rod([s*.485,2.016,-.451],[s*.967,2.016,-.451],.074,tar)
    for(let j=0;j<4;j++){
      const x=s*(.552+j*.11)
      patch([x,x+s*.029].map(k=>arc(12,a=>[k,2.016+.078*Math.cos(a),-.451+.078*Math.sin(a)])),paint,j===3?mint:navy)
    }
    rod([s*.567,2.061,-.52],[s*.86,1.917,-.587],.023,steel)
    rod([s*.786,1.965,-1.737],[s*1.173,2.091,-1.51],.042,navy)
    box(s*1.173,2.09,-1.49,.381,.189,.144,navy)
    panel([s*1.012,2.033,-1.413],[s*1.331,2.033,-1.413],
      [s*1.331,2.163,-1.446],[s*1.012,2.163,-1.446],alloy)
  }
  rod([0,1.57,-1.64],[0,2.05,-.52],.102,steel)
  rod([-.94,2.016,-.451],[.94,2.016,-.451],.057,steel)
  panel([-.413,1.791,-1.281],[.413,1.791,-1.281],[.413,2.143,-1.541],[-.413,2.143,-1.541],dash)
  box(0,.745,3,2.36,.382,1.81,navy)
  pad(0,.945,3,1.154,.895,tread,0x6a8994)
  for(const s of [-1,1]){
    box(s*.948,.644,3.939,.176,.176,.117,steel)
    rod([s*.948,.617,3.937],[s*.948,.617,4.18],.04,steel)
    box(s*.762,.783,3.918,.357,.102,.082,tar)
    box(s*.762,.79,3.96,.19,.04,.018,mint)
    rod([s*.948,.617,4.18],[s*.507,.617,4.18],.042,mint)
  }
  box(0,.903,3.933,.953,.182,.079,tar)
  box(0,.684,3.928,.6,.066,.05,steel)
  // An open annular steering nozzle, stator blades and a recessed hub.
  const ring=(z:number,r:number)=>arc(24,a=>[r*Math.sin(a),.19+r*Math.cos(a),z])
  patch([ring(3.87,.378),ring(4.24,.461),ring(4.46,.422),ring(4.516,.393)],alloy,0x91a9b8)
  patch([ring(4.516,.393),ring(4.516,.328),ring(4.392,.329),ring(4.052,.313)],paint,tar)
  rod([0,.19,3.916],[0,.19,4.089],.319,tar)
  rod([0,.19,4.073],[0,.19,4.387],.091,steel)
  for(let j=0;j<7;j++){
    const a=j*Math.PI*2/7
    rod([0,.19,4.27],[.332*Math.cos(a),.19+.332*Math.sin(a),4.161],.022,steel)
  }
  rod([-.503,.665,4.184],[.503,.665,4.184],.05,tar)
}

export function expressCraft(g:T.Group,jet:boolean){
  const h=mould(g)
  planingHull(h,jet)
  if(jet)waterjet(h)
  else cockpit(h)
  h.finish(jet?'Ardora · turbina':'Ronsel · seis motores')
}

// Two fictional coastal services. Beacon, crew, spray and rotating mount
// remain children of the animated parent, independent of this static batch.
export function patrolCraft(g:T.Group,green:boolean){
  const h=mould(g),{box,rod,disc,panel,patch,pad}=h
  const band=green?0x149467:0x2165ad
  const stations=[[-6.65,.021,2.3],[-6.21,.83,2.19],[-5.44,1.39,1.91],
    [-4.38,1.83,1.72],[-2.5,2.04,1.53],[-.43,2.11,1.46],[2.5,2.08,1.34],
    [5.25,1.9,1.26],[5.43,1.84,1.25],[5.46,.023,.87]]
  for(const s of [-1,1]){
    const row=(p:number,d:number)=>stations.map(([z,w,y]):Point=>[s*w*p,y-d,z])
    const base=(p:number,y:number,d:number)=>stations.map(([z,w]):Point=>[s*w*p,y,z+d])
    patch([base(0,-.86,.32),base(.62,-.32,.19),base(.86,.03,.09)],paint,0x4e6175)
    patch([base(.86,.03,.09),row(.954,.796)],paint,white)
    patch([row(.954,.796),row(.978,.552)],paint,band)
    patch([row(.978,.552),row(1,.31),row(.96,0)],paint,white)
    patch([row(.96,0),row(0,-.07)],tread,0xc7ceca)
    const rub=row(.993,.38),rail=row(.932,-.55),deck=row(.932,0)
    for(let i=1;i<stations.length-1;i++){
      rod(rub[i-1],rub[i],.109,tar)
      rod(rail[i-1],rail[i],.028,steel)
      rod(deck[i],rail[i],.031,steel)
    }
    // Rail base, forward bollard and aft boarding ladder.
    box(s*1.587,1.802,-3.34,.312,.067,.444,navy)
    disc(s*1.587,1.805,-3.34,.078,.189,steel)
    disc(s*1.587,1.995,-3.34,.118,.052,steel)
    rod([s*1.734,1.297,4.738],[s*1.734,1.913,4.738],.029,steel)
    rod([s*1.734,1.913,4.738],[s*1.734,1.913,5.62],.029,steel)
    rod([s*1.734,1.913,5.62],[s*1.734,.214,5.62],.029,steel)
    rod([s*1.314,1.287,5.62],[s*1.314,.214,5.62],.029,steel)
    for(let j=0;j<4;j++)box(s*1.524,.315+j*.292,5.62,.475,.038,.126,steel)
  }
  const aft=green?2.773:3.265
  box(0,1.895,(aft-1.856)/2,3.049,1.318,aft+1.856,white)
  box(0,2.946,1.047,2.49,.957,3.704,navy)
  box(0,3.494,.746,3.182,.168,4.474,white)
  box(0,3.616,.746,3.139,.097,4.409,band)
  // Aft sliding door, cabin windows and the rail by the rescue ring.
  box(0,1.971,aft+.04,.851,1.206,.076,navy)
  box(0,1.976,aft+.083,.736,1.065,.026,white)
  box(.258,1.95,aft+.121,.138,.039,.039,steel)
  for(let j=0;j<3;j++){
    const x=(j-1)*.789
    panel([x-.352,2.582,2.909],[x+.352,2.582,2.909],[x+.352,3.387,2.909],[x-.352,3.387,2.909],glass)
    box(x-.391,2.989,2.948,.061,.889,.081,white)
  }
  box(1.175,2.989,2.948,.061,.889,.081,white)
  for(let j=0;j<16;j++){
    patch([j,j+1].map(k=>arc(8,a=>[
      -.931+(.361+.068*Math.cos(a))*Math.cos(k*Math.PI/8),
      2.012+(.361+.068*Math.cos(a))*Math.sin(k*Math.PI/8),
      aft+.129+.068*Math.sin(a)
    ])),paint,j%4?orange:white)
  }
  for(const s of [-1,1]){
    rod([s*.513,1.457,aft+.12],[s*.513,2.52,aft+.12],.027,steel)
    box(s*1.54,1.916,.429,.064,.624,4.586,band)
    for(let j=0;j<4;j++){
      const a=-.925+j*.946,b=a+.87
      panel([s*1.393,2.527,a],[s*1.393,2.527,b],[s*1.275,3.407,b+.018],[s*1.275,3.407,a+.018],glass)
      rod([s*1.399,2.517,a-.018],[s*1.28,3.424,a],.044,white)
    }
    for(const d of [0,.313])rod([s*1.595,2.372,-1.303+d],[s*1.595,1.488,-.659+d],.093,green?orange:trim)
    if(green){
      for(const z of [3.325,3.926])rod([s*1.011,1.725,z],[s*1.55,1.725,z],.261,white)
      box(s*1.301,1.451,3.59,.82,.168,1.507,navy)
    }else{
      box(s*1.79,1.616,3.42,.585,.675,1.376,navy)
      for(const z of [3,3.839])rod([s*2.052,1.962,z],[s*2.096,.997,z],.082,tar)
    }
    rod([s*1.247,3.562,1.382],[s*1.066,5.522,2.14],.047,steel)
    rod([s*.99,5.25,1.939],[s*.934,6.43,green?2.243:2.556],.02,navy)
    rod([s*1.085,3.748,2.793],[s*1.068,5.032,2.046],.033,steel)
    // Keep the external bow lamps clear of their recessed bezels.
    box(s*1.32,2.188,-1.889,.544,.256,.076,navy)
    box(s*1.32,3.624,-.96,.365,.077,.373,navy)
    rod([s*1.32,3.679,-.953],[s*1.32,3.679,-1.248],.126,steel)
    box(s*1.32,3.69,-1.262,.201,.194,.043,white)
  }
  box(0,2.108,-1.876,1.743,.494,.052,band)
  panel([-.568,1.965,-1.914],[.568,1.965,-1.914],[.568,2.219,-1.914],[-.568,2.219,-1.914],vent)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.677
    panel([x-.298,2.512,-1.983],[x+.298,2.512,-1.983],[(x+.298)*.955,3.413,-1.163],
      [(x-.298)*.955,3.413,-1.163],glass)
    rod([x-.143,2.562,-1.993],[x+.152,3.176,-1.395],.016,tar)
    rod([x-.213,3.104,-1.477],[x+.212,3.18,-1.421],.016,tar)
  }
  for(let j=-2;j<=2;j++)rod([j*.677,2.486,-1.978],[j*.646,3.466,-1.115],.043,white)
  box(0,5.378,2.04,2.36,.154,.32,white)
  disc(0,5.43,2.04,.409,.231,white)
  disc(0,5.656,2.04,.459,.061,band)
  if(green){
    box(0,3.807,1.298,1.04,.296,.812,navy)
    disc(0,3.934,1.298,.356,.431,white)
  }else{
    box(0,4.335,2.048,.265,1.56,.267,white)
    box(0,4.793,2.048,2.143,.142,.142,steel)
  }
  box(0,1.281,4.344,1.62,.21,1.512,navy)
  pad(0,1.393,4.344,.8,.75,tread,0x93a4b8)
  for(let i=0;i<(green?2:3);i++)outboard(h,(i-(green?.5:1))*.87,true,band)
  disc(0,1.61,-3.02,.48,.39,white)
  h.finish(green?'Patrulla · canal':'Patrulla · costa')
}
