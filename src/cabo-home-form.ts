import * as T from 'three/webgpu'
import {caboHome as site,homePoint} from './cabo-home-site.ts'

type Point=[number,number,number]
type Profile=readonly [radius:number,height:number][]
type Ground=(x:number,z:number)=>number
type Coat={rgb:number[],skin:number[],kind:number[]}
function finish(rgb:number,rough:number,metal=0,kind=0):Coat{
  const c=new T.Color(rgb)
  return {rgb:[c.r,c.g,c.b,1].map(v=>Math.round(v*255)),
    skin:[rough,metal].map(v=>Math.round(v*65535)),
    kind:[kind===1,kind===2,kind>=3,kind===4].map(v=>v?255:0)}
}
const lime=finish(0xecebe4,.75,0,1),render=finish(0xd2d1c9,.81,0,1),shade=finish(0x9a9a91,.88,0,1)
const blue=finish(0x213762,.55,.02,2),edge=finish(0x34446d,.49,.04,2),sill=finish(0x17233d,.68,0,2)
const granite=finish(0xa5a098,.86),stone=finish(0xb7b4a9,.84),leaf=finish(0x233531,.63)
const bank=finish(0x817765,.94)
const steel=finish(0x737976,.48,.6),paint=finish(0xd8d7cc,.52,.18),oxide=finish(0x8a3225,.6,.13)
const gasket=finish(0x272829,.6,.1),black=finish(0x1d2226,.78),glass=finish(0x344554,.22,.1,3)
const glassRing=finish(0x677378,.22,.23,3),amber=finish(0x837761,.29,.17,3),optic=finish(0xb0babc,.16,.15,4)
const pi=Math.PI,sin=Math.sin,cos=Math.cos
const radial=(a:number,r:number,y:number):Point=>[r*sin(a),y,r*cos(a)]
const line=(a:number,b:number,n:number)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
const arc=(n:number)=>line(-pi,pi,n)

// Una malla por nivel. Coordenadas relativas al eje XZ de 04760, Y absoluta.
// Los paños curvos tienen normales analíticas. Las cornisas, juntas y vuelos
// tienen aristas propias para que la luz no redondee en falso los encuentros.
export function caboHomeForm(height:Ground,close:boolean){
  const positions:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[]
  const colour:number[]=[],skin:number[]=[],detail:number[]=[]
  const {deck,lip,radius,entry,gallery,rail}=site
  const cut=Math.asin(entry/radius),sweep=close?40:14
  const full=arc(sweep),small=arc(close?12:6)
  const path=line(-cut,cut,close?8:4),wall=line(cut,2*pi-cut,close?36:12)
  function ground(u:number,v:number){
    const {x,z}=homePoint(u,v)
    return height(x,z)
  }
  function vertex(c:Coat,p:Point,n:Point,u:number,v:number){
    const k=positions.length/3
    positions.push(...p);normals.push(...n);uv.push(u,v)
    colour.push(...c.rgb);skin.push(...c.skin);detail.push(...c.kind)
    return k
  }
  // Una cara vista en sentido antihorario. Coordenadas de textura en metros.
  function quad(c:Coat,a:Point,b:Point,d:Point,e:Point){
    const base=new T.Vector3(...a),u=new T.Vector3(...b).sub(base)
    const n=new T.Vector3().crossVectors(u,new T.Vector3(...e).sub(base)).normalize()
    const v=new T.Vector3().crossVectors(n,u.normalize()),normal=n.toArray() as Point
    const k=positions.length/3
    for(const p of [a,b,d,e]){
      const s=new T.Vector3(...p).sub(base)
      vertex(c,p,normal,u.dot(s),v.dot(s))
    }
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  // Perfil (radio, cota) girado desde +Z hacia +X. Cada par de filas
  // forma una banda. Las tapas usan abanicos sin triángulos de área nula.
  function shell(c:Coat,rings:Profile,angles=full,x=0,z=0){
    for(let j=1;j<rings.length;j++){
      const [r,y]=rings[j-1],[R,Y]=rings[j]
      const dr=R-r,dy=Y-y,len=Math.hypot(dr,dy),nr=dy/len,ny=-dr/len
      const k=positions.length/3
      for(const a of angles){
        const s=sin(a),t=cos(a),n:Point=[nr*s,ny,nr*t]
        const u=(a+pi)*(r+R)/2,v=dy===0?r:y
        vertex(c,[x+r*s,y,z+r*t],n,u,v)
        vertex(c,[x+R*s,Y,z+R*t],n,u,dy===0?R:Y)
      }
      for(let i=k;i<positions.length/3-2;i+=2){
        if(r)indices.push(i,i+2,i+1)
        if(R)indices.push(i+1,i+2,i+3)
      }
    }
  }
  function rod(c:Coat,a:Point,b:Point,r:number,n=6){
    const p=new T.Vector3(...a),axis=new T.Vector3(...b).sub(p)
    const length=axis.length()
    axis.normalize()
    const u=new T.Vector3(Math.abs(axis.x)<.9?1:0,Math.abs(axis.x)<.9?0:1,0).cross(axis).normalize()
    const v=new T.Vector3().crossVectors(axis,u),k=positions.length/3
    for(let i=0;i<=n;i++){
      const t=2*pi*i/n,normal=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
      for(const [q,h] of [[a,0],[b,length]] as const){
        const at=new T.Vector3(...q).addScaledVector(normal,r)
        vertex(c,at.toArray() as Point,normal.toArray() as Point,r*t,h)
      }
      const j=k+2*i
      if(i)indices.push(j-2,j,j-1,j-1,j,j+1)
    }
  }

  // El zócalo penetra en los triángulos reales de cabos.b64. La explanada
  // se interrumpe en la senda, sin cerrar la puerta con el pretil.
  const rim=path.slice(0,-1).concat(wall)
  const floor=Math.min(...rim.map(a=>ground(radius*sin(a),radius*cos(a))))-.35
  shell(render,[[radius,floor],[radius,deck]],rim)
  shell(stone,[[radius,deck],[0,deck]],rim)
  shell(lime,[[radius,deck],[radius,lip-.065],[radius-.17,lip-.065],[radius-.17,deck]],wall)
  shell(blue,[[radius,lip-.065],[radius,lip],[radius-.17,lip],[radius-.17,lip-.065]],wall)
  // Muretes y transición de la senda. Las cotas de los tres peldaños
  // cortos adaptan el umbral a la malla de 8 m. Son una aproximación.
  const approach=6.55,heel=radius*cos(cut),width=entry-.17*sin(cut)
  const apron=deck-.39
  for(let i=1;i<path.length;i++){
    const p=radial(path[i-1],radius,deck),q=radial(path[i],radius,deck)
    quad(stone,p,[p[0],deck,3.18],[q[0],deck,3.18],q)
  }
  for(let k=0;k<3;k++){
    const z=3.18+k*.38,y=deck-k*.13
    quad(render,[-entry,y-.13,z],[entry,y-.13,z],[entry,y,z],[-entry,y,z])
    quad(stone,[-entry,y-.13,z],[-entry,y-.13,z+.38],[entry,y-.13,z+.38],[entry,y-.13,z])
  }
  // La malla cae 62 cm de un lado al otro en apenas 2,36 m. Prolongar
  // el firme casi a nivel hasta recuperar el suelo por ambos lados. La
  // cuneta se empotra en los triángulos sin mover la superficie consultada.
  const bed=(v:number)=>apron+.011*(v-4.32)
  const route=[4.32,approach,8.55,10.55,12.55,14.55]
  const at=(side:number,v:number):Point=>[side*entry,bed(v),v]
  const shoulder=(side:number,v:number):Point=>{
    const rise=bed(v)-ground(side*entry,v)
    const x=side*(entry+Math.min(1.28,Math.max(.32,rise*1.5)))
    return [x,Math.min(bed(v)-.17,ground(x,v)-.11),v]
  }
  for(let k=1;k<route.length;k++){
    const a=route[k-1],b=route[k]
    quad(granite,at(-1,a),at(-1,b),at(1,b),at(1,a))
    if(k===1)continue
    quad(bank,at(1,a),at(1,b),shoulder(1,b),shoulder(1,a))
    quad(bank,at(-1,a),shoulder(-1,a),shoulder(-1,b),at(-1,b))
  }
  // Cerrar el encuentro del relleno con el final del murete.
  for(const side of [-1,1]){
    const a=at(side,approach),b=shoulder(side,approach)
    const A:Point=[a[0],b[1]-.33,approach],B:Point=[b[0],b[1]-.33,approach]
    if(side>0)quad(bank,A,a,b,B)
    else quad(bank,B,b,a,A)
  }
  for(const side of [-1,1]){
    const x=entry*side,u=width*side,z=heel-.17*cos(cut)
    function face(c:Coat,a:Point,b:Point,d:Point,e:Point){
      if(side>0)quad(c,a,b,d,e)
      else quad(c,e,d,b,a)
    }
    const top=bed(approach)+.46
    const pts=(h:number,d:number):Point[]=>[[x,h,heel],[u,h,z],[u,d,approach],[x+.085*side,d,approach]]
    const base=pts(floor,Math.min(ground(x,approach),ground(u,approach))-.35)
    const below=pts(lip-.065,top-.065),above=pts(lip,top)
    for(let j=1;j<=3;j++){
      const k=(j+1)%4
      face(j===2?edge:render,base[k],below[k],below[j],base[j])
      face(blue,below[k],above[k],above[j],below[j])
    }
    face(blue,above[0],above[1],above[2],above[3])
  }

  // Paños de cal recortados, con los recercos enrasados. La curva termina
  // en la jamba y el plano de la carpintería retrocede 17 cm.
  function opening(door:boolean,angles:number[],y0:number,y1:number,R:(y:number)=>number){
    const c=door?leaf:glass
    if(!close){shell(c,[[R(y0),y0],[R(y1),y1]],angles);return}
    const a=angles.at(-1)!,w=R(y1)*sin(a)-.016,z=R(y1)*cos(a)-.17
    const back=(angle:number,y:number):Point=>[w*sin(angle)/sin(a),y,z]
    const lo=(angle:number)=>radial(angle,R(y0),y0),hi=(angle:number)=>radial(angle,R(y1),y1)
    quad(shade,lo(-a),back(-a,y0),back(-a,y1),hi(-a))
    quad(shade,lo(a),hi(a),back(a,y1),back(a,y0))
    for(let i=1;i<angles.length;i++){
      const l=angles[i-1],r=angles[i]
      quad(render,lo(l),lo(r),back(r,y0),back(l,y0))
      quad(sill,hi(l),back(l,y1),back(r,y1),hi(r))
    }
    quad(c,[-w,y0,z],[w,y0,z],[w,y1,z],[-w,y1,z])
    for(const h of [y0+.025,y1-.025])rod(sill,[-w,h,z+.02],[w,h,z+.02],.028)
    for(const x of [-w+.021,w-.021])rod(sill,[x,y0,z+.017],[x,y1,z+.017],.025)
    if(door){
      for(const h of [y0+.24,y1-.24])rod(steel,[-w+.04,h,z+.036],[-w+.04,h+.139,z+.036],.023)
      rod(steel,[w-.12,y0+.98,z+.025],[w-.12,y0+.98,z+.132],.022)
      rod(steel,[w-.12,y0+.98,z+.118],[w-.245,y0+.98,z+.118],.02)
    }else{
      const h=(y0+y1)/2
      rod(steel,[-w,h,z+.017],[w,h,z+.017],.016)
    }
  }
  function body(from:number,to:number,r:number,R:number,holes:number[],door=false){
    const edge=door ? .306 : .255,angle=door ? .235 : .167
    const radius=(h:number)=>r+(R-r)*(h-from)/(to-from)
    const grid=full.filter(a=>Math.abs(a)>edge).concat(-edge,-angle,0,angle,edge).sort((a,b)=>a-b)
    const i=grid.indexOf(-edge),j=grid.indexOf(edge)
    const left=grid.slice(0,i+1),front=grid.slice(i,j+1),right=grid.slice(j),middle=front.slice(1,-1)
    const band=(coat:Coat,bottom:number,top:number,angles:number[])=>{
      if(top>bottom)shell(coat,[[radius(bottom),bottom],[radius(top),top]],angles)
    }
    let y=from
    for(const h of holes){
      const bottom=door?site.door:h-.46,top=door?site.lintel:h+.46
      const low=bottom+(door ? .026 : .13),high=top-(door ? .125 : .13)
      band(lime,y,bottom,grid)
      band(lime,bottom,top,left);band(lime,bottom,top,right)
      band(blue,bottom,low,front);band(blue,high,top,front)
      band(blue,low,high,front.slice(0,2));band(blue,low,high,front.slice(-2))
      opening(door,middle,low,high,radius)
      y=top
    }
    band(lime,y,to,grid)
    return grid
  }

  const base=body(site.door,site.belt-.2,1.59,1.566,[site.door],true)
  shell(render,[[1.62,deck],[1.62,site.door-.022],[1.598,site.door],[1.59,site.door]],base)
  const shaft=body(site.belt+.123,36.29,1.354,1.18,[...site.windows])
  if(close){
    shell(shade,[[1.566,25.4],[1.61,25.435],[1.62,25.49],[1.696,25.51]],base)
    shell(blue,[[1.696,25.51],[1.704,25.525],[1.704,25.654],[1.687,25.68],[1.34,25.71]],base)
    shell(render,[[1.363,25.699],[1.354,25.723]],shaft)
    shell(render,[[1.18,36.29],[1.21,36.315],[1.215,36.365],[1.26,36.38],
      [1.264,36.44],[1.317,36.458],[1.32,36.516],[1.417,36.54]],shaft)
    shell(blue,[[1.417,36.54],[1.435,36.571],[1.435,36.728],[1.411,gallery]],shaft)
  }else{
    shell(blue,[[1.566,25.4],[1.692,25.51],[1.692,25.69],[1.31,25.726]],base)
    shell(render,[[1.18,36.29],[1.42,36.54]],shaft)
    shell(blue,[[1.42,36.54],[1.42,gallery]],shaft)
  }

  // Escotilla de registro en el lado del camino. Los peldaños interiores
  // son una solución de taller inferida y nunca sobresalen por el fuste.
  if(close){
    const gap=3*pi/20,well=shaft.filter(a=>Math.abs(a)<=gap+.001)
    const outer=shaft.filter(a=>a>=gap-.001).concat(shaft.filter(a=>a<=-gap+.001&&a>-pi).map(a=>a+2*pi))
    shell(render,[[1.411,gallery],[0,gallery]],outer)
    shell(render,[[1.411,gallery],[1.04,gallery],[1.04,35.22]],well)
    shell(shade,[[.48,35.22],[.48,gallery],[0,gallery]],well)
    shell(black,[[1.04,35.22],[.48,35.22]],well)
    for(const a of [-gap,gap]){
      const [r,R]=a<0?[1.04,.48]:[.48,1.04]
      quad(shade,radial(a,r,35.22),radial(a,R,35.22),radial(a,R,gallery),radial(a,r,gallery))
    }
    for(const x of [-.219,.219])rod(steel,[x,35.2,.84],[x,gallery,.84],.018)
    for(let k=0;k<5;k++){
      const y=36.60-k*.29
      rod(steel,[-.22,y,.84],[.22,y,.84],.016)
    }
    // Cable conductor con grapas. Queda a la derecha al llegar a pie.
    const wire=(y:number)=>radial(1.62,1.384-(y-25.72)*.01646,y)
    rod(gasket,wire(25.69),wire(36.34),.009,5)
    for(let k=0;k<9;k++){
      const y=26.05+1.22*k,[x,,z]=wire(y)
      rod(steel,[x-.05,y,z],[x+.015,y,z],.014,5)
    }
    rod(gasket,wire(25.74),[1.72,25.69,-.076],.009)
    rod(gasket,[1.72,25.69,-.076],[1.62,24.73,-.06],.009)
    rod(gasket,[1.62,24.73,-.06],[1.62,deck,-.06],.009)
  }else shell(render,[[1.42,gallery],[0,gallery]],shaft)

  // Galería exterior abierta, dos pasamanos y diez montantes. El detalle
  // circular es geometría, no una máscara alfa que vibre a contraluz.
  function railRing(y:number){
    const tube:Profile=line(0,2*pi,6).map(a=>[rail+.016*cos(a),y+.016*sin(a)])
    shell(paint,tube)
  }
  if(close){
    railRing(37.23);railRing(37.67)
    for(let i=0;i<10;i++){
      const a=(i+.5)*pi/5
      rod(paint,radial(a,rail,gallery-.008),radial(a,rail,37.674),.016)
      rod(steel,radial(a,rail,gallery-.009),radial(a,rail,gallery+.052),.039)
    }
  }
  // Un único foco coincide con la señal del juego. Las otras dos ópticas
  // de la fotografía de 2010 son pasivas. No se infiere su función.
  const focus=site.y
  shell(paint,close?[[.16,gallery],[.16,36.785],[.061,36.785],[.061,37.42],[.149,37.445],[.149,37.49]]:
    [[.064,gallery],[.064,37.49]],small)
  shell(black,close?[[.149,37.49],[.058,37.49],[.059,37.61],[.15,37.635],[.15,37.678],[.124,37.694],[.1,37.93]]:
    [[.13,37.49],[.097,37.93]],small)
  shell(optic,[[.098,focus-.07],[.082,focus+.018],[.03,focus+.086],[0,focus+.088]],small)
  if(close){
    // Desde la senda, soporte tubular a la izquierda y un bastidor
    // pintado con patas y riostras que dejan ver la línea del mar.
    const x=-.79
    shell(paint,[[.107,gallery],[.107,36.789],[.06,36.79],[.06,37.63],[.123,37.64]],small,x)
    shell(oxide,[[.119,37.636],[.126,37.77],[.192,37.777],[.192,37.807],[.149,37.823]],small,x)
    shell(amber,[[.153,37.823],[.139,38.031],[.147,38.09],[.122,38.252],[.094,38.272],[0,38.282]],small,x)
    rod(steel,[x,38.264,0],[x,38.333,0],.009)
    const u=.706
    for(const a of [-1,1])for(const b of [-1,1]){
      const X=u+.182*a,Z=.197*b
      rod(oxide,[X,gallery,Z],[X,37.436,Z],.022)
      if(a>0)rod(oxide,[X,37.297,Z],[u-.182*a,37.297,Z],.025)
      if(b>0)rod(oxide,[X,37.408,Z],[X,37.408,-Z],.029)
    }
    for(const a of [-1,1]){
      const x0=u-.18*a,x1=u+.18*a
      rod(oxide,[x0,gallery,.196],[x1,37.292,.196],.008,5)
    }
    shell(oxide,[[0,37.282],[.197,37.282],[.213,37.447],[.24,37.45],[.24,37.482],[.157,37.49]],small,u)
    shell(paint,[[.154,37.49],[.144,37.557],[.14,37.57]],small,u)
    for(let i=0;i<3;i++){
      const y=37.57+i*.172
      shell(glassRing,[[.141,y],[.138,y+.165]],small,u)
      shell(gasket,[[.138,y+.165],[.15,y+.166],[.149,y+.181]],small,u)
    }
    shell(paint,[[.143,38.094],[.151,38.112],[.128,38.196],[.074,38.241],[0,38.269]],small,u)
    rod(steel,[u,38.258,0],[u,38.321,0],.008)
    rod(paint,[1.083,gallery-.009,.447],[1.083,site.antenna,.447],.016)
    // Pequeña antena directiva y dos cables formando senos sujetos.
    const mast:Point=[u-.154,37.84,.175]
    rod(steel,[u-.154,37.4,.175],mast,.018)
    rod(gasket,mast,[.118,38.017,-.248],.013)
    for(let i=0;i<7;i++){
      const t=.2+.124*i,h=mast[1]+.177*t,x=mast[0]-.434*t,z=mast[2]-.423*t
      rod(gasket,[x,h-.114,z],[x,h+.114,z],.006,4)
    }
    for(const [x,y,s] of [[-.79,37.754,1],[u,37.563,-1]]){
      let last:Point=[x+.093*s,y,.04]
      for(let i=1;i<=8;i++){
        const t=i/8,next:Point=[x+s*(.093-.06*t+.118*sin(pi*t)),y-.25*t-.431*sin(pi*t),.04-.069*t]
        rod(gasket,last,next,.009,5)
        last=next
      }
    }
  }else{
    for(const x of [-.79,.706]){
      shell(steel,[[.064,gallery],[.065,37.6],[.146,37.62],[.125,38.23],[0,38.26]],small,x)
    }
  }

  const g=new T.BufferGeometry()
  g.name=close?'Cabo Home · galería, fuste y acceso':'Cabo Home · enfilación'
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Uint8BufferAttribute(colour,4,true))
  // RG16 rugosidad y metalicidad. RGBA8 revoco, azul, vidrio y óptica
  // central, respectivamente. Cada atributo empaquetado ocupa cuatro bytes.
  g.setAttribute('acabado',new T.Uint16BufferAttribute(skin,2,true))
  g.setAttribute('detalleHome',new T.Uint8BufferAttribute(detail,4,true))
  g.setIndex(indices)
  g.rotateY(site.yaw)
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
