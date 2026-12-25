import {flatten,getBounds} from '@gltf-transform/functions'
// Una receta por modelo ajeno. `eslora` es el largo final en metros.
const de=(tex,root)=>root.listMaterials().filter(m=>
  [m.getBaseColorTexture(),m.getNormalTexture(),m.getMetallicRoughnessTexture(),m.getOcclusionTexture()].includes(tex))
  .map(m=>m.getName())

// Cambia la pintura de un tono por otro y conserva sombras y desgaste.
// `de` y `a` en grados de tono; `brillo` multiplica la luminosidad.
function repintar(data,canales,{de,a,saturacion,brillo}){
  for(let i=0;i<data.length;i+=canales){
    const r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min
    if(d/max<.45||max<.25)continue
    let hue=max===r?60*((g-b)/d%6):max===g?60*(2+(b-r)/d):60*(4+(r-g)/d)
    if(hue<0)hue+=360
    if(hue<de[0]||hue>de[1])continue
    const val=max*brillo,c=val*saturacion,x=c*(1-Math.abs(a/60%2-1)),m=val-c
    const [R,G,B]=a<60?[c,x,0]:a<120?[x,c,0]:a<180?[0,c,x]:a<240?[0,x,c]:a<300?[x,0,c]:[c,0,x]
    data[i]=255*(R+m);data[i+1]=255*(G+m);data[i+2]=255*(B+m)
  }
}
// Tapa rótulos con el color de al lado. Cajas en fracciones de la textura.
async function tapar(sharp,buffer,cajas){
  const img=sharp(buffer),{width:w,height:h}=await img.metadata()
  const {data,info}=await img.clone().removeAlpha().raw().toBuffer({resolveWithObject:true})
  const parches=cajas.map(([x,y,cw,ch])=>{
    const left=Math.round(x*w),top=Math.round(y*h),i=(Math.max(0,top-3)*info.width+Math.max(0,left-3))*3
    return {input:{create:{width:Math.round(cw*w),height:Math.round(ch*h),channels:3,
      background:{r:data[i],g:data[i+1],b:data[i+2]}}},left,top}
  })
  return img.composite(parches).png().toBuffer()
}
// Trozos sueltos de una pieza, con su caja en coordenadas de la escena.
function trozos(prim,wm){
  const pos=prim.getAttribute('POSITION'),idx=prim.getIndices(),n=pos.getCount(),total=idx.getCount()/3
  const pts=[],visto=new Map(),igual=new Int32Array(n),padre=Int32Array.from({length:n},(_,i)=>i)
  const raiz=x=>{while(padre[x]!==x)x=padre[x]=padre[padre[x]];return x}
  for(let i=0;i<n;i++){
    const [x,y,z]=pos.getElement(i,[])
    const p=[wm[0]*x+wm[4]*y+wm[8]*z+wm[12],wm[1]*x+wm[5]*y+wm[9]*z+wm[13],wm[2]*x+wm[6]*y+wm[10]*z+wm[14]]
    const clave=p.map(v=>v.toFixed(4)).join()
    if(!visto.has(clave))visto.set(clave,i)
    igual[i]=visto.get(clave);pts.push(p)
  }
  const en=(t,j)=>idx.getScalar(3*t+j)
  for(let t=0;t<total;t++){const a=raiz(igual[en(t,0)]);padre[raiz(igual[en(t,1)])]=a;padre[raiz(igual[en(t,2)])]=a}
  const lista=new Map()
  for(let t=0;t<total;t++){
    const r=raiz(igual[en(t,0)])
    let c=lista.get(r)
    if(!c)lista.set(r,c={caras:[],min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9],puntos:[]})
    c.caras.push(en(t,0),en(t,1),en(t,2))
    for(let j=0;j<3;j++){const p=pts[en(t,j)];c.puntos.push(p);for(let k=0;k<3;k++){c.min[k]=Math.min(c.min[k],p[k]);c.max[k]=Math.max(c.max[k],p[k])}}
  }
  return [...lista.values()]
}
// Reparte los trozos de una pieza: `destino` devuelve `null` para quitar el
// trozo, un material para cambiarle la pintura o nada para dejarlo.
function repartir(doc,nodo,destino){
  const malla=nodo.getMesh(),wm=nodo.getWorldMatrix(),fuera=[]
  for(const prim of malla.listPrimitives()){
    const queda=[],otros=new Map()
    for(const trozo of trozos(prim,wm)){
      const a=destino(trozo)
      if(a===undefined)queda.push(...trozo.caras)
      else if(a===null)fuera.push(trozo)
      else otros.set(a,[...(otros.get(a)??[]),...trozo.caras])
    }
    const indices=caras=>doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(caras)).setBuffer(doc.getRoot().listBuffers()[0])
    for(const [mat,caras] of otros)malla.addPrimitive(prim.clone().setMaterial(mat).setIndices(indices(caras)))
    if(queda.length)prim.setIndices(indices(queda));else malla.removePrimitive(prim)
  }
  return fuera
}
// Quita los triángulos cuyo centro, en coordenadas de la escena, cumple `fuera`.
function recortar(doc,fuera){
  const buffer=doc.getRoot().listBuffers()[0]
  for(const nodo of doc.getRoot().listNodes()){
    const malla=nodo.getMesh()
    if(!malla)continue
    const wm=nodo.getWorldMatrix()
    for(const prim of malla.listPrimitives()){
      const pos=prim.getAttribute('POSITION'),idx=prim.getIndices(),queda=[],p=[]
      const cuenta=idx?idx.getCount():pos.getCount(),en=i=>idx?idx.getScalar(i):i
      for(let t=0;t<cuenta;t+=3){
        const c=[0,0,0]
        for(let j=0;j<3;j++){
          const [x,y,z]=pos.getElement(en(t+j),p)
          c[0]+=(wm[0]*x+wm[4]*y+wm[8]*z+wm[12])/3;c[1]+=(wm[1]*x+wm[5]*y+wm[9]*z+wm[13])/3;c[2]+=(wm[2]*x+wm[6]*y+wm[10]*z+wm[14])/3
        }
        if(!fuera(c))queda.push(en(t),en(t+1),en(t+2))
      }
      prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(queda)).setBuffer(buffer))
    }
  }
}
// Placa plana de cuatro esquinas: arriba izquierda, arriba derecha, abajo
// derecha y abajo izquierda, vistas desde fuera. Coordenadas de la escena.
function placa(doc,esquinas,material){
  const buffer=doc.getRoot().listBuffers()[0]
  const dato=(tipo,valores)=>doc.createAccessor().setType(tipo).setArray(valores).setBuffer(buffer)
  const [a,b,,d]=esquinas,u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i])
  let nor=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]]
  const largo=Math.hypot(...nor);nor=nor.map(v=>v/largo)
  const prim=doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION',dato('VEC3',new Float32Array(esquinas.flat())))
    .setAttribute('NORMAL',dato('VEC3',new Float32Array([...nor,...nor,...nor,...nor])))
    .setAttribute('TEXCOORD_0',dato('VEC2',new Float32Array([0,0,1,0,1,1,0,1])))
    .setIndices(dato('SCALAR',new Uint32Array([0,3,2,0,2,1])))
  doc.getRoot().listScenes()[0].addChild(doc.createNode('placa').setMesh(doc.createMesh('placa').addPrimitive(prim)))
}
// Rótulo en negrita cursiva sobre fondo transparente, como PNG.
const rotulo=(sharp,texto,color,ancho,alto)=>sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><text x="50%" y="${alto*.83}" text-anchor="middle" `+
  `textLength="${ancho*.97}" lengthAdjust="spacingAndGlyphs" font-family="FreeSans" font-weight="bold" font-style="oblique" `+
  `font-size="${alto*1.08}" fill="${color}">${texto}</text></svg>`)).png().toBuffer()

const pinturas={azul:{de:[5,42],a:216,saturacion:.62,brillo:.4},verde:{de:[5,42],a:152,saturacion:.6,brillo:.36}}
const rotulos={mako_655_03:[[.4,.755,.065,.06]],mako_655_01:[[.585,.775,.085,.06]],mako_655_02:[[.14,.145,.09,.05]]}
async function lancha(sharp,tex,root,pintura){
  const mat=root.listMaterials().find(m=>m.getBaseColorTexture()===tex)
  if(!mat)return
  const {data,info}=await sharp(tex.getImage()).raw().toBuffer({resolveWithObject:true})
  repintar(data,info.channels,pintura)
  return tapar(sharp,await sharp(data,{raw:info}).png().toBuffer(),rotulos[mat.getName()]??[])
}

// Una banda de goma de color pegada al casco, ya en metros y con la proa
// hacia +Z. Corta el modelo con planos verticales que giran alrededor de
// (0,`zc`) y, en cada corte, sigue la piel de los materiales `sobre` a `alto`
// metros por encima y por debajo de la línea `eje`, separada `fuera` metros.
// Con `tubo`, el radio de un flotador redondo, la banda lo abraza entre los
// dos ángulos de `arco`: 0 mira hacia fuera y 90 hacia arriba.
// `eje(cortes)` recibe los tramos del corte como [[r,y],[r,y],material] y
// devuelve la altura del centro de la banda, o nada donde no hay banda.
const naranja=[1,.1,0,1],turquesa=[0,.75,.6,1]
function banda(doc,{nombre,color,sobre,zc=0,paso=1.5,desde=-180,hasta=180,alto,tubo,arco,filas=6,fuera=.008,eje,aspero=.5}){
  const root=doc.getRoot(),tris=[]
  for(const node of root.listNodes())for(const prim of node.getMesh()?.listPrimitives()??[]){
    const material=prim.getMaterial().getName()
    if(!sobre.includes(material))continue
    const pos=prim.getAttribute('POSITION'),idx=prim.getIndices()
    for(let i=0;i<idx.getCount();i+=3)tris.push([0,1,2].map(k=>pos.getElement(idx.getScalar(i+k),[])).concat(material))
  }
  const radio=(cortes,y)=>{
    let r
    for(const [a,b] of cortes){
      if((a[1]-y)*(b[1]-y)>0||a[1]===b[1])continue
      const v=a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0])
      if(v>0&&!(v<r))r=v
    }
    return r
  }
  // Tramos seguidos de cortes con banda: cada uno es una tira.
  const tiras=[[]]
  for(let grados=desde;grados<=hasta+1e-6;grados+=paso){
    const t=grados*Math.PI/180,d=[Math.sin(t),Math.cos(t)],n=[Math.cos(t),-Math.sin(t)],cortes=[]
    for(const tri of tris){
      const pts=[]
      for(let a=0;a<3;a++){
        const p=tri[a],q=tri[(a+1)%3],sp=n[0]*p[0]+n[1]*(p[2]-zc),sq=n[0]*q[0]+n[1]*(q[2]-zc)
        if(sp*sq>0||sp===sq)continue
        const f=sp/(sp-sq)
        pts.push([(p[0]+f*(q[0]-p[0]))*d[0]+(p[2]+f*(q[2]-p[2])-zc)*d[1],p[1]+f*(q[1]-p[1])])
      }
      if(pts.length>1&&(pts[0][0]>0||pts[1][0]>0))cortes.push([pts[0],pts[1],tri[3]])
    }
    const y=eje(cortes,radio,grados),fila=[]
    if(y!==undefined)for(let j=0;j<filas;j++){
      let r,h
      if(tubo){
        // Flotador redondo: rayos desde su centro, de `arco[0]` a `arco[1]` grados.
        const a=(arco[0]+(arco[1]-arco[0])*j/(filas-1))*Math.PI/180,u=[Math.cos(a),Math.sin(a)]
        const c=[radio(cortes,y)-tubo,y]
        let lejos
        for(const [p,q] of cortes){
          const e=[q[0]-p[0],q[1]-p[1]],det=e[0]*u[1]-e[1]*u[0]
          if(!det)continue
          const w=[p[0]-c[0],p[1]-c[1]],k=(e[0]*w[1]-e[1]*w[0])/det,f=(u[0]*w[1]-u[1]*w[0])/det
          if(f>=0&&f<=1&&k>0&&k<tubo*1.6&&!(k<lejos))lejos=k
        }
        if(lejos===undefined)break
        r=c[0]+(lejos+fuera)*u[0]-fuera;h=c[1]+(lejos+fuera)*u[1]
      }else{
        h=y+alto*(2*j/(filas-1)-1);r=radio(cortes,h)
        if(r===undefined)break
      }
      fila.push([(r+fuera)*d[0],h,zc+(r+fuera)*d[1]])
    }
    if(fila.length===filas)tiras.at(-1).push(fila)
    else if(tiras.at(-1).length)tiras.push([])
  }
  // Un anillo completo se cierra sobre sí mismo.
  if(tiras.length===1&&hasta-desde>=360-paso-1e-6)tiras[0].push(tiras[0][0])
  const pos=[],nor=[],ind=[]
  for(const tira of tiras){
    if(tira.length<2)continue
    const base=pos.length/3,m=tira.length
    // Suaviza la altura a lo largo: los cortes de una malla simplificada tiemblan.
    for(let i=0;i<m;i++)for(let j=0;j<filas;j++){
      const p=tira[i][j],a=tira[Math.max(i-1,0)][j],b=tira[Math.min(i+1,m-1)][j]
      const u=tira[i][Math.min(j+1,filas-1)],v=tira[i][Math.max(j-1,0)]
      const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],g=[u[0]-v[0],u[1]-v[1],u[2]-v[2]]
      let k=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]]
      if(k[0]*p[0]+k[2]*(p[2]-zc)<0)k=k.map(x=>-x)
      const l=Math.hypot(...k)||1
      pos.push(...p);nor.push(k[0]/l,k[1]/l,k[2]/l)
    }
    for(let i=0;i<m-1;i++)for(let j=0;j<filas-1;j++){
      const a=base+i*filas+j,b=a+filas
      // `desde` a `hasta` gira de proa a estribor: visto desde fuera, a derechas.
      ind.push(a,a+1,b, b,a+1,b+1)
    }
  }
  const buffer=root.listBuffers()[0]
  // Si el modelo ya trae un material con ese nombre, la banda es de la misma goma.
  const pintura=root.listMaterials().find(m=>m.getName()===nombre)??doc.createMaterial(nombre).setDoubleSided(true)
  const prim=doc.createPrimitive()
    .setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buffer))
    .setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(new Float32Array(nor)).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(ind)).setBuffer(buffer))
    .setMaterial(pintura.setBaseColorFactor(color).setRoughnessFactor(aspero).setMetallicFactor(0))
  root.listScenes()[0].addChild(doc.createNode(nombre).setMesh(doc.createMesh(nombre).addPrimitive(prim)))
  return ind.length/3
}

export const recetas={
  // Zodiac de DenisGLabrecque (CC BY 4.0): semirrígida de consola central,
  // como planeadora de Fariña Express. Al doble de su tamaño (9,3 m) la
  // consola queda a la altura de un patrón de pie. Sin los dos bancos de
  // proa, donde van los fardos, y con cuatro fuerabordas en vez de dos.
  planeadora:{
    credito:'Zodiac, DenisGLabrecque, CC BY 4.0, modificado',
    eslora:9.31,giro:Math.PI,
    reducir:.1,error:.002,
    // La flotación, baja: el mar no sabe de cascos y con menos francobordo
    // asomaba por el suelo de la bañera.
    suelo:b=>b.min[1]+.5,
    async retocar(doc){
      await doc.transform(flatten())
      const root=doc.getRoot(),escena=root.listScenes()[0]
      for(const nodo of root.listNodes()){
        if(!nodo.getMesh())continue
        const {min,max}=getBounds(nodo),ancho=max[0]-min[0]
        // Hélices sueltas lejos del barco y los dos bancos de proa.
        const banco=max[2]<-.2&&min[2]>-1.1&&ancho<.5&&min[1]>-.05
        if(min[2]>3||banco){nodo.setMesh(null);continue}
        // Cada fueraborda: cabeza, cola, hélice y soporte, a un lado de la crujía.
        const motor=min[2]>1.69&&ancho<.3&&Math.abs(min[0]+max[0])/2>.1&&Math.abs(min[0]+max[0])/2<.3&&max[1]<.5
        if(!motor)continue
        const lado=Math.sign(min[0]+max[0]),m=nodo.getWorldMatrix()
        const copia=doc.createNode(nodo.getName()+'-b').setMesh(nodo.getMesh()).setMatrix([...m.slice(0,12),m[12]+lado*.21,...m.slice(13)])
        escena.addChild(copia)
        nodo.setMatrix([...m.slice(0,12),m[12]-lado*.075,...m.slice(13)])
      }
    },
    material(mat){
      // Goma mate, casi negra; fibra gris oscuro; nada brilla de noche.
      const n=mat.getName()
      if(n==='Rubber')mat.setBaseColorFactor([.018,.02,.023,1]).setRoughnessFactor(.78).setMetallicFactor(0)
      if(n==='LightRubber')mat.setBaseColorFactor([.05,.05,.052,1]).setRoughnessFactor(.8).setMetallicFactor(0)
      if(n==='Carbon_Fiber')mat.setBaseColorFactor([.07,.075,.08,1]).setRoughnessFactor(.62).setMetallicFactor(0)
      // Parabrisas ahumado: el patrón se ve a través.
      if(n==='Glass')mat.setBaseColorFactor([.03,.05,.065,.32]).setAlphaMode('BLEND').setRoughnessFactor(.08).setMetallicFactor(0)
      if(n==='Shiny_Black_Metal')mat.setBaseColorFactor([.016,.017,.019,1]).setRoughnessFactor(.38).setMetallicFactor(.3)
      // El cintón de goma, con sus dos nervios, en naranja fosforito.
      if(n==='LightRubber')mat.setBaseColorFactor(naranja).setRoughnessFactor(.5).setMetallicFactor(0)
    },
    // Entre los nervios y a los dos lados, una banda ancha del mismo naranja
    // sobre el flotador: de noche el barco negro se perdía.
    rematar(doc){
      doc.getRoot().listMaterials().find(m=>m.getName()==='LightRubber').setName('Banda')
      banda(doc,{nombre:'Banda',color:naranja,sobre:['Rubber','Banda'],zc:1.5,tubo:.32,arco:[-28,96],filas:16,
        eje:(cortes,radio,grados)=>{
          // El centro del cintón: los tramos de nervio más salientes.
          const nervio=cortes.filter(c=>c[2]==='Banda'),tope=Math.max(...nervio.map(c=>c[0][0]))
          const cerca=nervio.filter(c=>c[0][0]>tope-.05&&c[0][1]<1.2)
          if(cerca.length)return cerca.reduce((s,c)=>s+c[0][1]+c[1][1],0)/cerca.length/2
          // A popa el cintón se acaba antes que el flotador: la banda sigue
          // a su altura hasta donde empieza el cono.
          const r=radio(cortes,.733)
          return r&&1.5+r*Math.cos(grados*Math.PI/180)>-3.95&&Math.abs(grados)>90?.733:undefined
        }})
    },
    lado:()=>512
  },
  // Jetski de cm21 (CC BY 4.0): moto de agua de tres plazas, la «turbina»
  // de Fariña Express. A 3,9 m para que quepan los fardos en la popa.
  'moto-agua':{
    credito:'Jetski, cm21, CC BY 4.0, modificado',
    eslora:3.9,giro:-Math.PI/2,
    reducir:1,
    suelo:b=>b.min[1]+.2,
    material(mat){mat.setRoughnessFactor(.35).setMetallicFactor(0)},
    // La defensa que rodea el casco y el canto de encima, en turquesa fosforito.
    rematar(doc){
      banda(doc,{nombre:'Banda',color:turquesa,sobre:['StingrayPBS1SG'],alto:.075,filas:9,eje:()=>.262})
    },
    lado:()=>1024
  },
  // Land Rover Series III de m8mazay (CC BY 4.0). Sin insignia, sin matrícula
  // y sin equipaje: la baca queda libre para los fardos.
  'land-rover':{
    credito:'Land Rover Series III, m8mazay, CC BY 4.0, modificado',
    eslora:4.55,
    reducir:.7,error:.0006,
    quitar:[/^land_rover_low/,/^back_number_low/,/^(bag|canister|box|tent\d|cables)_low/],
    material(mat){
      if(/inside|lower|advanced|glass/.test(mat.getName()))mat.setNormalTexture(null)
    },
    // El techo traía la sombra del equipaje pintada: se tapa con chapa limpia
    // del panel de al lado, en el color y en la oclusión.
    async pintar(tex,sharp,root){
      const mat=root.listMaterials().find(m=>m.getName()==='advanced')
      if(tex!==mat?.getBaseColorTexture()&&tex!==mat?.getOcclusionTexture())return
      const img=sharp(tex.getImage()),{width:w}=await img.metadata(),u=v=>Math.round(v*w)
      const box={left:u(.29),top:u(.005),width:u(.263),height:u(.298)}
      const patch=await img.clone().extract(box).png().toBuffer()
      return img.composite([{input:patch,left:u(.01),top:box.top}]).png().toBuffer()
    },
    // Segundo coche: la misma chapa con la pintura verde pasada a arena.
    async extra(root,sharp,salida){
      const tex=root.listMaterials().find(m=>m.getName()==='base_material').getBaseColorTexture()
      const {data,info}=await sharp(tex.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true})
      for(let i=0;i<data.length;i+=3){
        const r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255
        const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min
        if(d<.03||max!==g)continue
        const hue=60*(2+(b-r)/d)
        if(hue<95||hue>185)continue
        // Tono arena, algo más claro; se conserva el desgaste de la pintura.
        const sat=Math.min(1,d/max*.8),val=Math.min(1,max*1.85+.08)
        const c=val*sat,x=c*(1-Math.abs(42/60%2-1)),m=val-c
        data[i]=255*(c+m);data[i+1]=255*(x+m);data[i+2]=255*m
      }
      await sharp(data,{raw:info}).resize(1024,1024).webp({quality:82}).toFile(salida.replace(/\.glb$/,'-arena.webp'))
    },
    lado:(tex,root)=>de(tex,root).some(n=>/base|wheels/.test(n))?1024:512
  },
  // Fast Rescue Craft Mako 655 de Pixel (CC BY 4.0), como lancha de dos
  // servicios de vigilancia inventados: azul marino y verde. Sin rótulos
  // del fabricante. A 9,5 m, mayor que el bote real, para medirse con las
  // planeadoras. El suelo es la línea de flotación.
  lancha:{
    credito:'Fast Rescue Craft Mako 655, Pixel (stefan.lengyel1), CC BY 4.0, modificado',
    eslora:9.5,
    reducir:1,
    suelo:b=>b.min[1]+.62,
    material(mat){if(mat.getName()!=='mako_655_01')mat.setAlphaMode('OPAQUE')},
    pintar:(tex,sharp,root)=>lancha(sharp,tex,root,pinturas.azul),
    async extra(root,sharp,salida){
      for(const mat of root.listMaterials()){
        const out=await lancha(sharp,mat.getBaseColorTexture(),root,pinturas.verde)
        await sharp(out).removeAlpha().resize(1024,1024).webp({quality:82})
          .toFile(salida.replace(/\.glb$/,'-verde-'+mat.getName().slice(-1)+'.webp'))
      }
    },
    lado:()=>1024
  },
  // Police Boat de agt14032013 (CC BY 4.0), elegida por León, como lancha del
  // Servicio Marítimo de la Guardia Civil: verde donde era negra, «GUARDIA
  // CIVIL» en las bandas y en el espejo, franjas rojas y amarillas, y sin el
  // sello de cubierta. Popa en +X en el original.
  'guardia-civil':{
    credito:'Police Boat, agt14032013, CC BY 4.0, modificado',
    eslora:9.8,giro:Math.PI/2,
    reducir:.3,error:.001,
    // La línea de flotación, algo por debajo del canto de la pintura verde.
    suelo:b=>b.min[1]+.95,
    async retocar(doc,sharp){
      const root=doc.getRoot(),nodo=n=>root.listNodes().find(o=>o.getName()===n)
      // Las chapas del original se ven por las dos caras.
      const liso=(nombre,[r,g,b],rugoso=.42)=>doc.createMaterial(nombre).setBaseColorFactor([r,g,b,1]).setRoughnessFactor(rugoso)
        .setMetallicFactor(0).setDoubleSided(true)
      // Verde del Cuerpo, en valores lineales.
      const verde=liso('verde',[.004,.105,.042])
      // El casco, el techo y la bañera eran el trozo grande de la pintura negra.
      repartir(doc,nodo('Object_19'),t=>t.max[0]-t.min[0]>8?verde:undefined)
      // Las letras de POLICE, en relieve: fuera. Con las del espejo se mide su caída.
      const letras=repartir(doc,nodo('Object_18'),t=>
        t.max[1]<0&&t.min[1]>-.31&&(Math.abs(t.min[2])>1.62||t.min[0]>4.37)?null:undefined)
      const espejo=letras.filter(t=>t.min[0]>4.37).flatMap(t=>t.puntos)
      const my=espejo.reduce((s,p)=>s+p[1],0)/espejo.length,mx=espejo.reduce((s,p)=>s+p[0],0)/espejo.length
      const caida=espejo.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0)/espejo.reduce((s,p)=>s+(p[1]-my)**2,0)
      const tex=doc.createTexture('rotulo').setImage(await rotulo(sharp,'GUARDIA CIVIL','#0b5b36',1024,112)).setMimeType('image/png')
      const letra=doc.createMaterial('rotulo').setBaseColorTexture(tex).setAlphaMode('MASK').setAlphaCutoff(.5)
        .setRoughnessFactor(.42).setMetallicFactor(0).setDoubleSided(true)
      const ancho=1.95,alto=ancho*112/1024,y=-.155,sale=.006
      for(const k of [1,-1]){
        // Banda del costado: el texto se lee de izquierda a derecha desde fuera.
        const z=k*(1.65+sale),x0=3.275-k*ancho/2,x1=3.275+k*ancho/2
        placa(doc,[[x0,y+alto/2,z],[x1,y+alto/2,z],[x1,y-alto/2,z],[x0,y-alto/2,z]],letra)
        // Franjas de la bandera, inclinadas hacia proa, delante del rótulo.
        const rojo=root.listMaterials().find(m=>m.getName()==='rojo')??liso('rojo',[.56,.012,.02])
        const amarillo=root.listMaterials().find(m=>m.getName()==='amarillo')??liso('amarillo',[.9,.52,.0])
        const franjas=[[rojo,.07],[amarillo,.14],[rojo,.07]]
        let x=2.13
        for(const [mat,grosor] of franjas){
          const cara=[[x-grosor-.17,.03,z],[x-.17,.03,z],[x,-.34,z],[x-grosor,-.34,z]]
          placa(doc,k>0?cara:[cara[1],cara[0],cara[3],cara[2]],mat)
          x-=grosor
        }
      }
      const x=v=>mx+caida*(v-my)+sale,z0=.095+ancho/2,z1=.095-ancho/2,a=my+alto/2,b=my-alto/2
      placa(doc,[[x(a),a,z0],[x(a),a,z1],[x(b),b,z1],[x(b),b,z0]],letra)
    },
    // El panel de proa traía el sello de una ciudad: queda liso.
    async pintar(tex,sharp,root){
      if(!de(tex,root).includes('acmat_19'))return
      return sharp({create:{width:64,height:64,channels:3,background:'#e6e6e3'}}).png().toBuffer()
    },
    lado:(tex,root)=>de(tex,root).some(n=>/rotulo|acmat_1$/.test(n))?1024:256
  },
  // Patrullera Guardia Civil - Servicio Marítimo de Duendek86 (CC BY 4.0):
  // patrullera de unos 28 m, como las de Vigilancia Aduanera. El verde pasa
  // a azul marino, «GUARDIA CIVIL» en relieve se cambia por «ADUANAS» y el
  // emblema del Cuerpo se quita. Los colores salen de una paleta de 1 × 32.
  aduanas:{
    credito:'Patrullera Guardia Civil - Servicio Maritimo, Duendek86, CC BY 4.0, modificado',
    // A 22 m, entre las Rodman 55 y 101 de la Agencia Tributaria.
    eslora:22,
    reducir:1,
    suelo:b=>b.min[1]+1,
    async retocar(doc,sharp){
      const root=doc.getRoot(),nodo=n=>root.listNodes().find(o=>o.getName()===n)
      nodo('Object_5').setMesh(null)
      // Las letras son losas de 9 cm pegadas a cada costado.
      const letras=repartir(doc,nodo('Object_4'),t=>t.max[0]-t.min[0]<.12&&t.max[1]-t.min[1]>.6&&t.max[1]<.5?null:undefined)
      const tex=doc.createTexture('rotulo').setImage(await rotulo(sharp,'ADUANAS','#142654',1024,176)).setMimeType('image/png')
      const letra=doc.createMaterial('rotulo').setBaseColorTexture(tex).setAlphaMode('MASK').setAlphaCutoff(.5)
        .setRoughnessFactor(.45).setMetallicFactor(0).setDoubleSided(true)
      const ancho=4,alto=ancho*176/1024
      for(const lado of [-1,1]){
        const suyas=letras.filter(t=>lado<0?t.min[0]<6:t.min[0]>6)
        // «ADUANAS» ocupa el sitio de «GUARDIA», las siete primeras letras:
        // el ojo de buey que hacía de guion queda fuera.
        const sitio=[...suyas].sort((p,q)=>lado*(q.min[2]-p.min[2])).slice(0,7)
        const z0=Math.min(...sitio.map(t=>t.min[2])),z1=Math.max(...sitio.map(t=>t.max[2])),medio=(z0+z1)/2
        // La cara de fuera de las losas: el casco se abre hacia arriba y una
        // placa pegada a él quedaría medio hundida. El texto se lee desde fuera.
        const x=lado<0?Math.min(...suyas.map(t=>t.min[0]))+.01:Math.max(...suyas.map(t=>t.max[0]))-.01
        const a=medio+lado*ancho/2,b=medio-lado*ancho/2
        placa(doc,[[x,alto/2,a],[x,alto/2,b],[x,-alto/2,b],[x,-alto/2,a]],letra)
      }
    },
    // Verdes de la paleta, a azul marino.
    async pintar(tex,sharp,root){
      if(!de(tex,root).includes('Material'))return
      const {data,info}=await sharp(tex.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true})
      for(let i=0;i<data.length;i+=3)if(data[i+1]>data[i]*1.25&&data[i+1]>data[i+2]*1.05&&data[i+1]<210){
        const luz=data[i+1]/92
        data[i]=Math.min(255,20*luz);data[i+1]=Math.min(255,36*luz);data[i+2]=Math.min(255,82*luz)
      }
      return sharp(data,{raw:info}).png().toBuffer()
    },
    // La paleta se queda como viene: comprimida, mezcla los colores.
    lado:(tex,root)=>de(tex,root).includes('rotulo')?1024:null
  },
  // Brighton Boat RX118 de artfletch (CC BY 4.0), elegido por León: barca de
  // pesca de madera escaneada en la playa. Sin la caseta de chapa (el
  // «hornillo»), sin el suelo ni los calzos del escaneo. Proa en +X.
  barca:{
    credito:'Brighton Boat RX118, artfletch, CC BY 4.0, modificado',
    eslora:9,giro:-Math.PI/2,
    reducir:.06,error:.002,
    suelo:b=>b.min[1]+.02,
    retocar(doc){
      // La caseta se apoya en la borda de babor. Para no llevarse el forro,
      // la manga a cada altura se mide en estribor, que está libre.
      const manga=new Map(),celda=(x,y)=>Math.round(x*4)+','+Math.round(y*4),p=[]
      for(const nodo of doc.getRoot().listNodes())for(const prim of nodo.getMesh()?.listPrimitives()??[]){
        const pos=prim.getAttribute('POSITION'),wm=nodo.getWorldMatrix()
        for(let i=0;i<pos.getCount();i++){
          const [X,Y,Z]=pos.getElement(i,p)
          const x=wm[0]*X+wm[4]*Y+wm[8]*Z+wm[12],y=wm[1]*X+wm[5]*Y+wm[9]*Z+wm[13],z=wm[2]*X+wm[6]*Y+wm[10]*Z+wm[14]
          if(z>1&&x>-3.6&&x<1.2)manga.set(celda(x,y),Math.max(manga.get(celda(x,y))??0,z))
        }
      }
      recortar(doc,([x,y,z])=>
        // La arena del escaneo; los calzos se quedan.
        y<.93||
        // La caseta: de la tablazón del fondo hacia arriba y por dentro del forro.
        x>-3.05&&x<.65&&z<-.12&&y>2.25&&z>.3-(manga.get(celda(x,y))??9))
      // Bajo la caseta el escaneo no vio el fondo: una tabla oscura lo cierra.
      const tabla=doc.createMaterial('tabla').setBaseColorFactor([.022,.02,.019,1]).setRoughnessFactor(.9).setMetallicFactor(0).setDoubleSided(true)
      placa(doc,[[-3,2.3,-.15],[.6,2.3,-.15],[.6,2.3,-2.8],[-3,2.3,-2.8]],tabla)
    },
    lado:()=>1024
  },
  // Port crane «Sokol» de Vitaliy Kovalchuk (CC BY 4.0), elegida por León:
  // grúa de pórtico de muelle con pluma articulada. Sin el suelo de tierra
  // ni la carga del gancho. La pluma, hacia +Z; a su tamaño, 42 m de alto.
  'grua-muelle':{
    credito:'Port crane "Sokol", Vitaliy Kovalchuk (Domender), CC BY 4.0, modificado',
    eslora:37.56,giro:-Math.PI/2,
    reducir:1,
    retocar(doc){
      for(const anim of doc.getRoot().listAnimations())anim.dispose()
      for(const nodo of doc.getRoot().listNodes())if(/^Decor_/.test(nodo.getName()))nodo.setMesh(null)
    },
    lado:()=>512
  },
  // Crane Harbour de jhervianto (CC BY 4.0): pórtico de patio sobre ruedas.
  // Llega sin texturas; la pintura se pone en el juego. La viga, a lo largo de Z.
  grua:{
    credito:'Crane Harbour, jhervianto, CC BY 4.0, modificado',
    // 58,2 m de viga dejan 27 m entre patas: tres calles de contenedores.
    eslora:58.2,
    reducir:.16,error:.004,
    material(mat){
      // Amarillo de maquinaria de puerto, en valores lineales.
      if(mat.getName()==='Paint_Rusted.001')mat.setBaseColorFactor([.66,.36,.05,1]).setRoughnessFactor(.62).setMetallicFactor(.25)
      if(mat.getName()==='Paint_Rusted')mat.setBaseColorFactor([.3,.32,.32,1]).setRoughnessFactor(.55).setMetallicFactor(.5)
      if(mat.getName()==='Material.002')mat.setBaseColorFactor([.05,.06,.07,1]).setRoughnessFactor(.5)
    },
    lado:()=>256
  },
  // Fishing boat de aurelien.d (CC BY 4.0): arrastrero pequeño de madera.
  pesquero:{
    credito:'Fishing boat, aurelien.d, CC BY 4.0, modificado',
    eslora:15,giro:-Math.PI/2,
    reducir:1,
    // El suelo es la línea de flotación, donde empieza el verdín del casco.
    suelo:b=>b.min[1]+1.6,
    lado:(tex,root)=>de(tex,root).some(n=>/coque/.test(n))?1024:512
  },
  // ORCA de Cenker Turhan (CC BY 4.0): macho adulto, con la aleta alta, el
  // parche del ojo y la montura gris. 6,2 m, la talla de un macho ibérico.
  // El origen queda en el eje del cuerpo, no en la punta de las pectorales.
  orca:{
    credito:'ORCA, Cenker Turhan (cenkerturhan1), CC BY 4.0, modificado',
    eslora:6.2,
    reducir:1,
    suelo:b=>b.min[1]+1.52,
    lado:(tex,root)=>de(tex,root).some(n=>/BODY/.test(n))?1024:128
  }
}
