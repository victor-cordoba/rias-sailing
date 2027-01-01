import * as T from 'three/webgpu'

// Motores de planeadora.glb ya girada por runabout. X transversal, +Z popa.
// El GLB compartido conserva su geometría, su material y la punta de cada eje.
const axles=[-.853,-.284,.297,.866]
const paint=0x29343e,edge=0x4a5660,gasket=0x141a20,shoe=0x222932
const plated=0xb6c3c8,brushed=0x84949c
type Point=[number,number,number]
type Section=[height:number,halfWidth:number,fore:number,aft:number]

// Fundición por secciones. Cada perfil cierra sobre el siguiente con el
// mismo orden de puntos para redondear las esquinas sin costuras de luz.
function casting(sections:Section[],cx=0,power=.72,count=16){
  const points:number[]=[],index:number[]=[]
  const corner=(t:number)=>Math.sign(t)*Math.abs(t)**power
  for(const [y,w,z0,z1] of sections){
    const base=points.length/3
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,u=corner(Math.cos(a))
      points.push(cx+w*corner(Math.sin(a)),y,(z1+z0+u*(z1-z0))*.5)
      if(base){
        const j=base+i,k=base+(i+1)%count
        index.push(j-count,k-count,j,j,k-count,k)
      }
    }
  }
  const top=points.length/3-count
  for(let i=1;i<count-1;i++)index.push(0,i+1,i,top,top+i,top+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Mapa lineal compartido de oclusión, rugosidad y metal. La sal se deposita
// más abajo, entre el talón del espejo y la placa antiventilación.
function finishMap(){
  const width=128,height=128,bytes=new Uint8Array(width*height*4)
  let seed=725
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(let y=0;y<height;y++){
    const layer=y>>5,level=(y%32)/32,brushing=random()*.06
    for(let x=0;x<width;x++){
      const i=(y*width+x)*4,grain=random()
      const salt=layer===0&&level<.48+.04*Math.sin(7*x/width)&&grain<.095
      const rough=layer===0?.24+.09*grain+(salt?.32:0):
        layer===1?.23+.07*grain+brushing:layer===2?.63+.12*grain:.19+.05*grain+brushing
      bytes[i]=salt?220:255
      bytes[i+1]=Math.round(rough*255)
      bytes[i+2]=layer===0?32:layer===1?168:layer===2?0:196
      bytes[i+3]=255
    }
  }
  const map=new T.DataTexture(bytes,width,height)
  map.wrapS=T.RepeatWrapping
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function stock(zCentre=4.2){
  const pos:number[]=[],normal:number[]=[],color:number[]=[],index:number[]=[],uv:number[]=[]
  const dye=new T.Color()
  function add(g:T.BufferGeometry,colour:number,finish=0){
    const {position:p,normal:n}=g.attributes,offset=pos.length/3
    dye.set(colour)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      pos.push(x,y,z)
      normal.push(n.getX(i),n.getY(i),n.getZ(i))
      const u=.5+x*1.35+(z-zCentre)*1.08
      const wear=finish===0&&y<.12?Math.abs(n.getY(i))*(.01+.008*Math.sin(57*u)):0
      color.push(dye.r+wear,dye.g+wear,dye.b+wear)
      uv.push(u,(finish+.26+y*.79)/4)
    }
    if(g.index)for(const i of g.index.array)index.push(offset+i)
    else for(let i=0;i<p.count;i++)index.push(offset+i)
  }
  function pin(a:Point,b:Point,r:number,colour:number,finish=1,n=10){
    const v=new T.Vector3(...a),end=new T.Vector3(...b),direction=end.clone().sub(v)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize())
    add(new T.CylinderGeometry(r,r,direction.length(),n).applyQuaternion(q).translate(...v.lerp(end,.5).toArray()),colour,finish)
  }
  function hose(points:Point[],radius:number){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    add(new T.TubeGeometry(path,14,radius,7),gasket,2)
  }
  function mesh(mat:T.MeshStandardMaterial,name:string,count=axles.length){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index)
    const m=new T.InstancedMesh(g,mat,count)
    m.name=name
    m.castShadow=m.receiveShadow=true
    return m
  }
  return {add,pin,hose,mesh}
}

function leg(mat:T.MeshStandardMaterial){
  const {add,pin,hose,mesh}=stock()
  // Pie del cambio, placa antiventilación y faldón del escape.
  add(casting([[-.24,.04,4.02,4.30],[-.19,.062,3.963,4.337],[-.173,.063,3.945,4.34],
    [-.08,.071,3.932,4.391],[-.056,.08,3.924,4.4]],0,.89),paint)
  add(casting([[-.068,.112,3.918,4.632],[-.063,.135,3.907,4.647],
    [-.052,.135,3.907,4.647],[-.046,.119,3.915,4.64]],0,.52),edge)
  add(casting([[-.052,.11,3.914,4.622],[-.044,.108,3.914,4.62],[.032,.096,3.925,4.602],
    [.055,.094,3.93,4.595],[.083,.094,3.95,4.573],[.141,.095,3.961,4.463],
    [.18,.098,3.971,4.451],[.42,.117,3.984,4.545],[.52,.128,3.955,4.574],
    [.59,.156,3.935,4.598],[.636,.181,3.921,4.606],[.69,.224,3.882,4.621],
    [.743,.256,3.831,4.647],[.762,.258,3.822,4.653]],0,.65,24),paint)
  add(casting([[.032,.106,3.92,4.603],[.036,.123,3.91,4.612],
    [.046,.123,3.91,4.612],[.051,.099,3.925,4.603]],0,.54),shoe)
  add(casting([[.066,.096,3.936,4.589],[.076,.096,3.942,4.581]],0,.65,24),0xb13d26)
  add(casting([[.395,.115,3.985,4.535],[.399,.119,3.979,4.545],
    [.406,.119,3.979,4.547],[.409,.115,3.985,4.54]],0,.65,24),gasket,2)
  // Hombro, junta y cierre de la tapa.
  add(casting([[.711,.232,3.875,4.624],[.742,.265,3.79,4.648],
    [.755,.27,3.778,4.662],[.769,.27,3.778,4.662],[.782,.264,3.787,4.651]],0,.65,24),shoe)
  add(casting([[.66,.024,4.592,4.617],[.668,.029,4.592,4.632],
    [.748,.032,4.631,4.66],[.756,.029,4.636,4.668]],0,.4,10),brushed,1)
  // Dos orejas de apoyo, eje de basculación, pistón y latiguillos.
  for(const side of [-1,1]){
    const x=side*.126
    for(const h of [-.021,-.009,.003]){
      add(new T.BoxGeometry(.008,.006,.082).translate(side*(.102-h*.15),h,4.34),gasket,2)
    }
    // Ánodo de sacrificio desmontable, por encima de las tomas de agua.
    add(new T.BoxGeometry(.012,.037,.096).translate(side*.094,.112,4.248),brushed,1)
    pin([side*.098,.112,4.248],[side*.104,.112,4.248],.009,plated,1,6)
    add(casting([[.29,.018,3.913,3.982],[.306,.029,3.913,4.022],
      [.38,.03,3.924,4.053],[.446,.029,3.922,4.041],[.548,.031,3.897,4.022],
      [.595,.032,3.887,4.043],[.619,.028,3.89,4.033],[.638,.018,3.908,4.012]],x,.45,10),shoe)
    for(const [y,z] of [[.333,4.033],[.512,4.033],[.595,4.033]]){
      pin([x-.036*side,y,z-.037],[x+.035*side,y,z-.037],.018,brushed)
      pin([x+.034*side,y,z-.037],[x+.041*side,y,z-.037],.012,plated,1,6)
    }
    pin([x,.361,4.019],[x,.456,4.095],.017,shoe,0)
    pin([x,.442,4.084],[x,.538,4.164],.009,plated)
    hose([[x,.385,4.025],[x*1.34,.377,4.058],[x*1.42,.446,4.094],
      [x*1.36,.529,4.119],[x*.84,.535,4.151]],.008)
  }
  pin([-.181,.587,3.987],[.181,.587,3.987],.024,brushed)
  hose([[.094,.553,3.849],[.113,.67,3.69],[.107,.77,3.608],[.079,.828,3.677],[.071,.836,3.808]],.019)
  return mesh(mat,'Colas · soportes y circuito hidráulico')
}

function propeller(mat:T.MeshStandardMaterial){
  const {add,pin,mesh}=stock(0)
  // Perfil de la pala en cada radio. La cuerda, el paso y la flecha
  // cambian de raíz a punta. El buje deja ver la tuerca del GLB.
  const blade=casting([[.042,.016,-.008,.008],[.070,.034,-.006,.006],
    [.108,.05,-.004,.004],[.14,.046,-.003,.003],[.158,.033,-.002,.002],
    [.168,.016,-.0018,.0018],[.17,.003,-.001,.001]],0,1,12)
  const p=blade.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const r=p.getY(i),x=p.getX(i),t=(r-.042)/.128
    const a=.56*t+x/r
    p.setXYZ(i,r*Math.sin(a),r*Math.cos(a),p.getZ(i)+x*(.55-.23*t)+.007*t)
  }
  blade.computeVertexNormals()
  for(let i=0;i<3;i++){
    add(blade,0xd2d9de,3)
    blade.rotateZ(2*Math.PI/3)
  }
  pin([0,0,-.091],[0,0,.032],.065,plated,3,24)
  pin([0,0,.031],[0,0,.035],.059,gasket,2,20)
  return mesh(mat,'Hélices de babor',2)
}

export function outboardLegs(parent:T.Group){
  const map=finishMap()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,
    roughnessMap:map,metalnessMap:map,aoMap:map})
  const legs=leg(mat),port=propeller(mat),matrix=new T.Matrix4()
  // Reflejar el objeto completo invierte tanto el paso como el giro de las
  // palas de estribor. Las matrices de instancia mantienen escala positiva.
  const starboard=port.clone()
  starboard.name='Hélices de estribor'
  starboard.scale.x=-1
  let angle=0,rate=0
  function rotate(){
    for(let i=0;i<2;i++){
      matrix.makeRotationZ(angle+1.37*i).setPosition(axles[i],-.248,4.436)
      port.setMatrixAt(i,matrix)
      matrix.makeRotationZ(angle+.64+1.37*i).setPosition(-axles[i+2],-.248,4.436)
      starboard.setMatrixAt(i,matrix)
    }
    port.instanceMatrix.needsUpdate=starboard.instanceMatrix.needsUpdate=true
  }
  for(const [i,x] of axles.entries())legs.setMatrixAt(i,matrix.makeTranslation(x,0,0))
  rotate()
  // Incluir el disco barrido incluso al cambiar de fase.
  for(const pair of [port,starboard])pair.boundingSphere=new T.Sphere(new T.Vector3(-.575,-.248,4.436),.48)
  parent.add(legs,port,starboard)
  // Velocidad visual limitada para evitar el efecto estroboscópico. Con el
  // reloj en pausa o sin par ni inercia se conserva la matriz de cada pala.
  return (dt:number,lever:number)=>{
    if(!(dt>0&&dt<1)){if(dt!==0)rate=0;return}
    if(!lever&&!rate)return
    const goal=lever*16,decay=-Math.expm1(-dt/.16)
    angle=(angle+goal*dt+(rate-goal)*.16*decay)%(2*Math.PI)
    rate+=(goal-rate)*decay
    if(!lever&&Math.abs(rate)<.001)rate=0
    rotate()
  }
}
