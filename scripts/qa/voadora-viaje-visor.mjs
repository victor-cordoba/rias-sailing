// Solo mide el cuerpo entre el ojo y los centros de los diez campos del
// atlas y del buje. El cristal, la propia rueda y la interfaz se revisan
// en las fotos. Función autónoma para pasar a Playwright y ejercitar en Node.
export function sightlines({panel,wheel,camera,craft}){
  const vec=()=>camera.position.clone().set(0,0,0)
  const {position}=panel.geometry.attributes
  const targets=Array.from({length:10},(_,i)=>{
    const first=position.count-40+4*i
    return vec().fromBufferAttribute(position,first).lerp(vec().fromBufferAttribute(position,first+3),.5)
      .applyMatrix4(panel.matrixWorld)
  })
  targets.push(vec().setFromMatrixPosition(wheel.matrixWorld))
  const results=targets.map(point=>{
    point.applyMatrix4(camera.matrixWorldInverse)
    const clip=point.clone().applyMatrix4(camera.projectionMatrix)
    return -point.z<camera.near||-point.z>camera.far||Math.max(Math.abs(clip.x),Math.abs(clip.y))>1?'fuera':'libre'
  })
  // Intersección de un segmento con un triángulo a ambos lados. El
  // extremo cercano es el plano de recorte y el lejano el instrumento.
  const a=vec(),u=vec(),v=vec(),p=vec(),q=vec()
  function cuts(end){
    p.crossVectors(end,v)
    const det=u.dot(p)
    if(Math.abs(det)<1e-12)return false
    const x=a.dot(p)/det
    if(x<0||x>1)return false
    q.crossVectors(a,u)
    const y=end.dot(q)/det,t=v.dot(q)/det
    return y>=0&&x+y<=1&&t<1&&-t*end.z>=camera.near
  }
  craft.traverseVisible(mesh=>{
    if(!mesh.isSkinnedMesh||!mesh.layers.test(camera.layers))return
    const {index,attributes,drawRange}=mesh.geometry
    const {position,skinIndex,skinWeight}=attributes
    // crew-body escribe directamente en la paleta. Los huesos de Three
    // quedan en reposo, por lo que raycast() daría otra postura.
    const coords=new Float32Array(3*position.count)
    const local=camera.matrixWorldInverse.clone().multiply(mesh.matrixWorld).multiply(mesh.bindMatrixInverse)
    const bone=mesh.matrixWorld.clone()
    for(let i=0;i<position.count;i++){
      a.fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix)
      p.set(0,0,0)
      for(let k=0;k<4;k++){
        const w=skinWeight.getComponent(i,k)
        if(!w)continue
        bone.fromArray(mesh.skeleton.boneMatrices,16*skinIndex.getComponent(i,k))
        p.addScaledVector(q.copy(a).applyMatrix4(bone),w)
      }
      p.applyMatrix4(local).toArray(coords,i*3)
    }
    const start=drawRange.start,stop=Math.min(start+drawRange.count,index?.count??position.count)
    const offset=i=>3*(index?index.getX(i):i)
    for(let j=start;j+2<stop;j+=3){
      a.fromArray(coords,offset(j))
      u.fromArray(coords,offset(j+1)).sub(a)
      v.fromArray(coords,offset(j+2)).sub(a)
      a.negate()
      for(let k=0;k<targets.length;k++){
        if(results[k]==='libre'&&cuts(targets[k]))results[k]='cuerpo'
      }
    }
  })
  return {knots:results.slice(0,3),kmh:results.slice(3,6),course:results.slice(6,9),limit:results[9],hub:results[10]}
}
