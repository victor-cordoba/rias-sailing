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
const pinturas={azul:{de:[5,42],a:216,saturacion:.62,brillo:.4},verde:{de:[5,42],a:152,saturacion:.6,brillo:.36}}
const rotulos={mako_655_03:[[.4,.755,.065,.06]],mako_655_01:[[.585,.775,.085,.06]],mako_655_02:[[.14,.145,.09,.05]]}
async function lancha(sharp,tex,root,pintura){
  const mat=root.listMaterials().find(m=>m.getBaseColorTexture()===tex)
  if(!mat)return
  const {data,info}=await sharp(tex.getImage()).raw().toBuffer({resolveWithObject:true})
  repintar(data,info.channels,pintura)
  return tapar(sharp,await sharp(data,{raw:info}).png().toBuffer(),rotulos[mat.getName()]??[])
}

export const recetas={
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
  }
}
