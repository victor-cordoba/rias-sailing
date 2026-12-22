import * as T from 'three/webgpu'
import {canal} from './express.ts'

// The old quarter, estuary and container wharf are fictional. Split the
// long street so the GPU can drop blocks behind the eye and beyond the fog.
export function town(scene:T.Scene){
  const cube=new T.BoxGeometry()
  const paint=new T.Color(),pose=new T.Object3D()
  const brick=new T.MeshLambertMaterial(),glow=new T.MeshBasicMaterial()
  const sections=Array.from({length:6},(_,index)=>{
    const walls=new T.InstancedMesh(cube,brick,1810)
    const lights=new T.InstancedMesh(cube,glow,1230)
    walls.count=lights.count=0
    scene.add(walls,lights)
    const start=984+index*480
    return {start,end:start+480,walls,lights}
  })
  let group=sections[0]
  function block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false,roll=0){
    const batch=lit?group.lights:group.walls,i=batch.count++
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.rotation.set(0,0,roll)
    pose.updateMatrix()
    batch.setMatrixAt(i,pose.matrix)
    batch.setColorAt(i,paint.setHex(c))
  }
  const stone=0x424454,iron=0x161e32,gold=0xffca83
  const fronts=[0x795269,0x447182,0xa36b49,0x565690,0x477773]
  const neon=[0xff5041,0x3dfff3,0xffae31]
  for(let i=0;i<172;i++){
    group=sections[Math.floor(i/30)]
    const distance=992+i*16,z=-distance,{x,half}=canal(distance)
    const old=distance<1950,quay=distance>=2900
    for(const side of [-1,1]){
      const n=i+(side+1)*5,bank=x+side*half,face=bank+side*4
      const h=(old?10:quay?7:16)+(n*7%5)*(quay?1:3),accent=neon[n%3]
      block(stone,bank+side*13,.15,z,26,2.96,16.13)
      block(iron,bank+side*.18,.32,z,.52,1.37,16.13)
      block(accent,bank,1.28,z,.13,.155,14,true)
      if(n%6===3){
        // Side streets open onto a lower passage between the houses.
        block(iron,face+side*17,3,z,5,8,16)
        for(let k=-1;k<=1;k++){
          block(0x456177,face+side*6,3,z+k*4,13,6,.42)
          block(gold,face,3.6,z+k*4,.2,.12,3.6,true)
        }
        continue
      }
      const body=quay?0x536275:fronts[n%5]
      block(body,face+side*7,h/2+1,z,14,h,14.8)
      block(iron,face+side*7,h+1,z,15,.75,15.45)
      if(old){
        for(const k of [-1,1])
          block(0x843f32,face+side*7+k*3.71,h+2.61,z,8.23,.51,15.52,false,-k*.37)
        block(stone,face+side*10,h+3.63,z-4,1.62,3,1.51)
        // Pale bay windows and projecting wooden galleries.
        for(let k=-2;k<=2;k++)
          block(0xddd5b8,face-side*.25,h*.59,z+2.53*k,.31,h*.71,.16)
        block(0xc4cacc,face-side*.47,h+1,z,1.29,.26,14.17)
      }else if(quay){
        // Stacks staggered in height, opening towards a gantry crane.
        for(let k=0;k<3;k++){
          const colour=[0xab5233,0x304967,0x507772,0x863d29][(n+k)%4]
          block(colour,face+side*4,h+2.69+k*2.91,z,6,2.84,12.55)
          for(const dz of [-5.83,5.83])
            block(iron,face+side*1.06,h+2.69+k*2.91,z+dz,.25,2.87,.15)
        }
        if(i%6===0){
          block(0xc98242,face+side*3,16,z,1.72,32,1.45)
          block(0x985227,face-side*7,27,z,38,1.34,1.59)
          block(iron,face-side*14,22,z,.18,10,.18)
          block(0xff6540,face-side*14,16.87,z,.81,.45,.65,true)
          block(0xff322a,face+side*3,32.37,z,.8,.89,.8,true)
          block(0xa25a2c,face-side*5,29.33,z,19,.47,.7,false,side*.29)
        }
      }else{
        block(0x27364c,face+side*8,h+2,z,9,2,7)
        block(0xa2bacc,face+side*9,h+5,z,.15,7,.18)
        block(accent,face+side*9,h+8.5,z,.49,.39,.46,true)
        for(const k of [-1,1])
          block(accent,face+side*.15,h*.49,z+k*6.98,.4,h*.73,.18,true)
      }
      for(let j=0;j<(quay?1:3);j++){
        const y=3.4+j*(h-3)/3
        block(iron,face,y-1.15,z,1.6,.22,13)
        for(let k=-1;k<=1;k++){
          const on=(n+j*3+k+1)%4!==0
          block(on?gold:iron,face,y,z+4*k,.21,1.55,2.15,on)
        }
        block(j===1?accent:gold,face+side*5,y,z+7.45,3,1.4,.25,true)
      }
      if(n%3===0||Math.abs(canal(distance+22).x-x)>2.1){
        block(iron,face-side*1.4,6,z+6,3,4,.4)
        for(const k of [-1,1])
          block(accent,face-side*1.4,6+k*.62,z+6.24,1.95,.34,.14,true,k*side*.68)
      }
      block(iron,bank+side*.6,4,z,.17,6,.17)
      block(gold,bank+side*.6,7,z,.65,.96,.65,true)
      for(const k of [-1,1])block(iron,bank+side*.31,.92,z+k*5,.64,2.39,.64)
    }
    if(i%10===4){
      // String lights sag towards the centre of each span.
      for(let k=-12;k<=12;k++){
        const y=12.83+2.79*(k/12)**2
        block(iron,x+half*k/12,y+.58,z,half/11,.066,.07,false,.2*k/12)
        block(neon[(k+12)%3],x+half*k/12,y,z,.72,.78,.09,true,.785)
      }
    }
    if(i===52||i===114){
      block(iron,x,15.53,z,half*2+13,1.3,4)
      for(let j=-10;j<=10;j++){
        const offset=half*j/10,rise=5.5*(1-(j/11)**2)
        block(stone,x+offset,16.11+rise*.5,z+1.95,.14,.32+rise,.13)
        block(0xcc6b39,x+offset,16.42+rise,z+1.91,half*.115,.39,.44,false,-j*.036)
        block(gold,x+offset,15.28,z+2.06,1.35,.19,.16,true)
      }
    }
  }
  function draw(distance:number){
    for(const {walls,lights,start,end} of sections)
      walls.visible=lights.visible=distance>=start-876&&distance<end+52
  }
  function dispose(){
    for(const {walls,lights} of sections){
      scene.remove(walls,lights)
      walls.dispose()
      lights.dispose()
    }
    brick.dispose()
    glow.dispose()
    cube.dispose()
  }
  return {draw,dispose}
}
