import * as T from 'three/webgpu'

type Point=[number,number,number]

// Bake local fittings once. Two meshes on the hull and one on the moving helm.
function batch(parent:T.Group,metalness:number,roughness:number){
  const positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[]
  const pose=new T.Object3D(),v=new T.Vector3(),normal=new T.Matrix3()
  const up=new T.Vector3(0,1,0),tint=new T.Color()
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12)
  const wire=new T.CylinderGeometry(1,1,1,6,1,true)
  function add(shape:T.BufferGeometry,color:number){
    pose.updateMatrix()
    normal.getNormalMatrix(pose.matrix)
    tint.setHex(color)
    const offset=positions.length/3, {position:p,normal:n}=shape.attributes
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(pose.matrix)
      positions.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,i).applyNormalMatrix(normal)
      normals.push(v.x,v.y,v.z)
      colors.push(tint.r,tint.g,tint.b)
    }
    const index=shape.index!
    for(let i=0;i<index.count;i++)indices.push(offset+index.getX(i))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.quaternion.identity()
    add(cube,color)
  }
  function rod(a:Point,b:Point,r:number,color:number){
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    pose.position.lerpVectors(start,end,.5)
    const dir=end.sub(start)
    pose.scale.set(r,dir.length(),r)
    pose.quaternion.setFromUnitVectors(up,dir.normalize())
    add(r<.009?wire:tube,color)
  }
  function disc(x:number,y:number,z:number,r:number,h:number,color:number){
    rod([x,y,z],[x,y+h,z],r,color)
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    for(const [key,data] of [['position',positions],['normal',normals],['color',colors]] as const){
      geometry.setAttribute(key,new T.Float32BufferAttribute(data,3))
    }
    geometry.setIndex(indices)
    const material=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness})
    parent.add(new T.Mesh(geometry,material))
    cube.dispose()
    tube.dispose()
    wire.dispose()
  }
  return {box,rod,disc,finish}
}

// Original 8 m dayboat study, dimensions in local metres. Forward is -Z.
// The existing deck ends at Y=.66, cockpit floor at .725 and boom at 1.66.
export function buildDeck(boat:T.Group,tiller:T.Group):void{
  const deck=batch(boat,.02,.73), metal=batch(boat,.46,.28), helm=batch(tiller,.12,.43)
  const ivory=0xecece2, grip=0xb5c2bf, caulk=0x47392e, glass=0x183342
  const inox=0xc1cdd1, alloy=0x63727c, rubber=0x263237, teak=0xa0653e
  const planks=[0xb87c4c,0xbd8557,0xab7043,0xc08b5c,0xb47d51]
  const width=(z:number,y:number)=>(1.24+.105*z)*Math.sqrt(Math.max(0,1-(z/4)**2-((y-.26)/.94)**2))

  // Calafateado oscuro entre listones de teca y brazolas de la bañera.
  deck.box(0,.728,1.61,1.215,.006,2.44,caulk)
  for(let i=0;i<14;i++)deck.box((i-6.5)*.086,.736,1.61,.081,.011,2.42,planks[(i*3)%5])
  metal.disc(0,.66,2.93,.104,.027,inox)
  metal.disc(0,.687,2.93,.065,.15,alloy)
  metal.disc(0,.87,2.93,.03,.013,inox)
  const handle=(z:number):Point=>[0,-z*.12/1.36,z]
  helm.rod(handle(-.016),handle(-.17),.055,alloy)
  helm.rod(handle(-.18),handle(-1.05),.047,teak)
  helm.rod(handle(-1.05),handle(-1.35),.048,rubber)
  for(const z of [-.16,-1.04,-1.33])helm.rod(handle(z),handle(z-.018),.051,inox)

  // Caseta baja, tambucho corredero y escotilla de proa bajo la línea de visión.
  deck.box(0,.81,-.72,1.25,.30,1.63,ivory)
  deck.box(0,.991,-.72,1.32,.073,1.69,ivory)
  deck.box(0,1.031,-.72,1.24,.01,1.59,grip)
  deck.box(0,.82,.101,.70,.30,.026,rubber)
  deck.box(0,.844,.119,.60,.23,.018,glass)
  deck.box(0,1.05,-.13,.74,.044,.56,alloy)
  deck.box(0,1.077,-.13,.69,.018,.52,glass)
  deck.box(0,1.064,.135,.76,.046,.044,teak)
  deck.box(0,.67,-2.08,.69,.025,.82,grip)
  metal.box(0,.702,-2.08,.56,.045,.64,alloy)
  deck.box(0,.73,-2.08,.49,.016,.57,glass)
  metal.disc(0,1.036,-.65,.127,.042,alloy)
  metal.disc(0,1.078,-.65,.088,.074,inox)

  for(const side of [-1,1]){
    deck.box(side*.775,.706,1.29,.306,.093,2.4,ivory)
    deck.box(side*.775,.757,1.29,.246,.016,2.31,grip)
    deck.box(side*.629,.868,-.74,.015,.10,1.19,glass)
    deck.box(side*.334,.852,.125,.038,.26,.043,teak)
    for(const z of [-1.36,-.81,-.26]){
      metal.disc(side*.54,1.036,z,.021,.057,inox)
    }
    metal.rod([side*.54,1.093,-1.41],[side*.54,1.093,-.21],.016,inox)

    // Winches, vueltas de cabo y drizas reenviadas a la bañera.
    const x=side*.779, rope=side<0?0xb64a38:0x23608b
    deck.disc(x,.765,.26,.112,.035,ivory)
    metal.disc(x,.8,.26,.094,.029,alloy)
    metal.disc(x,.829,.26,.067,.116,inox)
    metal.disc(x,.945,.26,.091,.025,alloy)
    metal.disc(x,.97,.26,.042,.008,inox)
    deck.disc(x,.978,.26,.017,.003,rubber)
    for(let i=0;i<3;i++)deck.disc(x,.838+i*.015,.26,.073,.012,rope)
    deck.rod([side*.061,5,-.65],[side*.105,1.13,-.65],.006,rope)
    metal.disc(side*.129,1.036,-.65,.032,.086,alloy)
    deck.rod([side*.129,1.12,-.65],[side*.44,1.067,-.48],.007,rope)
    deck.rod([side*.44,1.067,-.48],[side*.44,1.067,.1],.007,rope)
    deck.box(side*.44,1.065,.065,.061,.056,.126,rubber)
    deck.rod([side*.44,1.067,.1],[x-side*.069,.865,.26],.007,rope)

    // Cruceta y obenquillo sobre el obenque ya existente.
    const tip:Point=[side*.524,4.35,-.153]
    metal.rod([0,4.35,-.65],tip,.027,alloy)
    metal.rod([side*.915,.70,-.1],tip,.0055,inox)
    metal.box(side*.915,.683,-.1,.063,.06,.145,alloy)
    // Cinta del casco y perfil de la regala sobre las secciones originales.
    for(const [y,r,tone] of [[.56,.023,0x1a4059],[.641,.017,alloy]]){
      for(let i=0;i<40;i++){
        const z=(i-20)*.18
        metal.rod([side*width(z,y),y,z],[side*width(z+.18,y),y,z+.18],r,tone)
      }
    }
    // Candeleros y dos guardamancebos. Los extremos cierran sobre crujía.
    const stations=[-3.42,-2.45,-1.05,.48,1.91,3.22]
    let previous:Point|undefined
    for(const z of stations){
      const sx=side*(width(z,.66)-.036)
      metal.disc(sx,.657,z,.032,.034,alloy)
      metal.disc(sx,.688,z,.012,.53,inox)
      const post:Point=[sx,1.218,z]
      if(previous){
        const radius=(Math.abs(z)>3 || previous[2]<-3) ? .012 : .0045
        metal.rod(previous,post,radius,inox)
        metal.rod([previous[0],.949,previous[2]],[sx,.949,z],.004,inox)
      }
      if(Math.abs(z)>3){
        const peak:Point=[0,1.218,z<0?-3.88:3.61]
        metal.rod(post,peak,.013,inox)
        metal.rod([sx,.68,z],peak,.012,inox)
      }
      previous=post
    }
  }
  deck.finish()
  metal.finish()
  helm.finish()
}
