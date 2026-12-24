// Una receta por modelo ajeno. `eslora` es el largo final en metros.
const de=(tex,root)=>root.listMaterials().filter(m=>
  [m.getBaseColorTexture(),m.getNormalTexture(),m.getMetallicRoughnessTexture(),m.getOcclusionTexture()].includes(tex))
  .map(m=>m.getName())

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
  }
}
