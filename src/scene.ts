import * as T from 'three/webgpu'
import {rad, wave, type State} from './sim'

export async function makeScene(){
  const renderer = new T.WebGPURenderer({antialias:true})
  await renderer.init()
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(51,1,.07,2400), scene=new T.Scene()
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize)
  scene.fog=new T.FogExp2(0xffdfba,.00155)
  scene.background=new T.Color(0xffdfba)
  const sun = new T.Vector3(-1,.21,.07).normalize()
  const light = new T.DirectionalLight(0xffdeb0,3.1)
  light.position.copy(sun); scene.add(light,new T.HemisphereLight(0xfffaff,0x689ca8,1.75))
  function mesh(parent:T.Object3D,g:T.BufferGeometry,color:number,x=0,y=0,z=0){
    const o=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
    o.position.set(x,y,z);parent.add(o);return o
  }
  const bg=new T.Group();scene.add(bg)
  const dome=new T.SphereGeometry(1550,64,48), dp=dome.attributes.position, colors=[]
  for(let i=0;i<dp.count;i++){
    const h=Math.max(0,dp.getY(i)/1550)
    const c=new T.Color(0xffe3c1).lerp(new T.Color(0x518eb5),1-Math.exp(-h*5))
    c.lerp(new T.Color(0x143c66),Math.max(0,h-.35)); colors.push(c.r,c.g,c.b)
  }
  dome.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  bg.add(new T.Mesh(dome,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false})))
  const disc=new T.Mesh(new T.SphereGeometry(20),new T.MeshBasicMaterial({color:0xfff9d7,fog:false}))
  disc.position.copy(sun).multiplyScalar(1300);bg.add(disc)
  // Horizon study only. Mountains follow the camera until georeferenced tiles arrive.
  for(let j=0;j<3;j++){
    const g=new T.PlaneGeometry(1,1,400,1),p=g.attributes.position
    for(let i=0;i<=400;i++){
      const a=i/400*Math.PI*2, r=400+j*155
      const h=(22+11*Math.sin(a*9+j*4)+8*Math.sin(a*17+j)+3*Math.sin(a*39)+1.2*Math.sin(a*122))*(1+j*.55)
      const gap=Math.max(0,Math.min(1,(Math.abs(Math.sin(a+1.4))-.16+j*.035)*6))
      for(const k of [i,i+401])p.setXYZ(k,Math.sin(a)*r,k===i?h*gap-3:-40,-Math.cos(a)*r)
    }
    g.computeVertexNormals();mesh(bg,g,[0x254546,0x385763,0x456178][j])
  }
  const water=new T.PlaneGeometry(1,1,170,170),pos=water.attributes.position
  const stretch=(v:number)=>v*(85+Math.pow(v,4)*22000)
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,stretch(pos.getX(i)),0,-stretch(pos.getY(i)))
  const sea=mesh(scene,water,0x085469);sea.material.roughness=.255;sea.material.metalness=.18
  const boat=new T.Group();scene.add(boat)
  function line(a:number[],b:number[],radius=.014,color=0x364252,parent:T.Object3D=boat){
    const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v)
    const o=mesh(parent,new T.CylinderGeometry(radius,radius,d.length(),8),color)
    o.position.lerpVectors(v,w,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
  }
  const hull=new T.SphereGeometry(1,48,24),hp=hull.attributes.position
  for(let i=0;i<hp.count;i++){
    const z=hp.getZ(i)
    hp.setXYZ(i,hp.getX(i)*(1.24+.42*z),Math.min(.66,.26+hp.getY(i)*.94),z*4)
  }
  hull.computeVertexNormals();mesh(boat,hull,0xfefcf4)
  mesh(boat,new T.BoxGeometry(1.22,.09,2.45),0xaa7552,0,.68,1.61)
  for(const side of [-1,1]){
    line([side*1,.86,2.4],[side*.94,.86,.2],.085,0xeae9de)
    line([side*1,.66,.3],[0,8.4,-.65])
  }
  line([0,.6,-.65],[0,10,-.65],.065,0x425562)
  line([0,.5,-3.94],[0,8.25,-.65])
  line([0,.54,3.62],[0,9.9,-.65])
  const tiller=new T.Group();boat.add(tiller);tiller.position.set(0,.83,2.93)
  line([0,0,0],[0,.12,-1.36],.046,0x713620,tiller)
  const main=new T.Group(),jib=new T.Group()
  boat.add(main,jib);main.position.set(0,1.66,-.65);jib.position.set(0,.85,-3.84)
  line([0,0,0],[0,0,3.55],.065,0x334350,main)
  function sail(parent:T.Group,height:number,length:number,rake:number){
    const g=new T.PlaneGeometry(1,1,18,24),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,v=p.getY(i)+.5,chord=length*(1-v)
      p.setXYZ(i,Math.sin(u*Math.PI)*chord*.115,v*height,rake*v+u*chord)
    }
    g.computeVertexNormals()
    const cloth=mesh(parent,g,0xfffae9)
    for(const v of [.23,.48,.73]){
      const z=rake*v, w=length*(1-v)
      for(let i=0;i<18;i++){
        const at=(u:number)=>[Math.sin(u*Math.PI)*w*.115,v*height,z+w*u]
        line(at(i/18),at((i+1)/18),.013,0x63838c,cloth)
      }
    }
    return cloth
  }
  const mainsail=sail(main,8.15,3.48,0),foresail=sail(jib,7.35,2.6,3.19)
  // Keep the jib luff attached to its angled forestay.
  const axis=new T.Vector3(0,7.35,3.19).normalize()
  function draw(s:State,helm:number,onboard:boolean){
    const h=s.heading*rad,dx=Math.sin(h),dz=-Math.cos(h)
    const height=(k:number)=>wave(s.x+k*dx,s.z+k*dz,s.time)
    boat.position.set(s.x,(height(0)+height(-2)+height(2))/3,s.z)
    boat.rotation.set(Math.atan2(height(2)-height(-2),4),-h,-s.heel*rad,'YXZ')
    main.rotation.y=s.boom*rad;jib.quaternion.setFromAxisAngle(axis,s.boom*rad*.74)
    mainsail.scale.x=foresail.scale.x=s.boom>0?1:-1
    tiller.rotation.y=-helm*.76
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    sea.position.set(cx,0,cz)
    for(let i=0;i<pos.count;i++)pos.setY(i,wave(cx+pos.getX(i),cz+pos.getZ(i),s.time))
    pos.needsUpdate=true;water.computeVertexNormals()
    const aft=onboard?2.53:Math.max(19,12/camera.aspect),side=onboard?.76:5
    camera.position.set(s.x-dx*aft-dz*side,onboard?2.1+boat.position.y:6.8,s.z-dz*aft+dx*side)
    camera.lookAt(s.x+dx*6,onboard?2+boat.position.y*.65:3.55,s.z+dz*6)
    bg.position.copy(camera.position)
    renderer.render(scene,camera)
  }
  return {draw,backend:'isWebGPUBackend' in renderer.backend?'WebGPU':'WebGL 2'}
}
