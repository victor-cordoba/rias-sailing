import * as T from 'three/webgpu'
import {texture,uv,vec3} from 'three/tsl'
import {masonry} from './quay-finish.ts'
import {stoneMap} from './granite.ts'
import {drum,frame,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {anna,bastion,castle,clock,forestal,marti,meda,mole,montgo,pere,southPads} from './creus-sur-site.ts'
import type {Skyline} from './coast-light.ts'

// What tells the south of the Gulf of Roses apart from the sea: the walled
// village and the Greek mole of Empúries, the church of L'Escala, the tower of
// Montgó, the castle over the Montgrí, L'Estartit and the light of the Meda
// Gran. Compared with photographs of Wikimedia Commons, which are not in the
// game; windows, mouldings and the clock are scenery.
type Height=(x:number,z:number)=>number
type V2=[number,number]

export function creusSur(scene:T.Scene,height:Height){
  const sites:{group:T.Object3D,x:number,z:number,reach:number}[]=[],skyline:Skyline[]=[]
  const place=(group:T.Object3D,x:number,z:number,reach:number)=>{group.visible=false;scene.add(group);sites.push({group,x,z,reach})}
  const plain=(color:number,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  const courses=masonry()
  courses.wrapT=T.RepeatWrapping
  const built=(r:number,g:number,b:number,contrast=1)=>{
    const m=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide})
    m.colorNode=vec3(r,g,b).mul(texture(courses).r.mul(contrast).add(1-contrast*.48))
    return m
  }
  const stained=(r:number,g:number,b:number)=>{
    const m=new T.MeshStandardNodeMaterial({roughness:.93,side:T.DoubleSide})
    m.colorNode=vec3(r,g,b).mul(texture(stoneMap(),uv().mul(.4)).r.mul(.3).add(.84))
    return m
  }
  const gold=built(.62,.46,.25,.8),pale=built(.84,.63,.37,.7),white=stained(.74,.72,.66),cream=stained(.70,.57,.36)
  const tile=stained(.36,.19,.10),red=stained(.44,.17,.12),dark=plain(0x23282b,.45),pane=plain(0x46535a,.35),trim=plain(0xd8ccb0),brick=plain(0x8a4a33)

  { // Sant Martí d'Empúries: one nave over the beach, its belfry a plain wall.
    const {x,z,turn,length:l,width:w,base,eaves,ridge}=marti,f=frame(x,z,turn)
    f.gable(w,l,base-2,base+eaves,base+ridge,gold,tile)
    f.put(drum(w*.46,w*.46,eaves+1),gold,0,base-2,l/2);f.put(new T.ConeGeometry(w*.5,2.6,8).rotateY(Math.PI/8),tile,0,base+eaves+.3,l/2)
    f.carry([[-w/2-3.6,base-2],[-w/2,base-2],[-w/2,base+6.4],[-w/2-3.6,base+5]],l*.8,gold,1);f.carry([[-w/2-3.9,base+5],[-w/2,base+6.5],[-w/2,base+6.8],[-w/2-3.9,base+5.3]],l*.82,tile,1)
    for(const s of [-1,1])for(let i=0;i<5;i++)f.box(gold,1,eaves-.6,.9,s*(w/2+.4),base+eaves/2-.6,-l/2+1+i*(l-2)/4)
    for(const v of [-5,0,5])f.put(lancet(1,3.4),dark,w/2+.04,base+4.4,v,Math.PI/2)
    // Front to the square: round window, door and the wall of the bells.
    f.carry([[-w/2-.3,base-1],[w/2+.3,base-1],[w/2+.3,base+eaves+.6],[2.9,base+ridge+.4],[2.9,base+ridge+3.6],[0,base+ridge+5.2],[-2.9,base+ridge+3.6],[-2.9,base+ridge+.4],[-w/2-.3,base+eaves+.6]],.8,gold,-l/2)
    for(const s of [-1,1]){const q=-l/2+s*.42;for(const u of [-1.4,1.4])f.put(lancet(1.2,2.3),dark,u,base+ridge+.7,q-.08);f.put(new T.CylinderGeometry(.9,.9,.1,20).rotateX(Math.PI/2),dark,0,base+7.4,q)}
    f.put(lancet(2,3.6),dark,0,base,-l/2-.55)
    place(f.done("Sant Martí d'Empúries"),x,z,8000)
    skyline.push({x,z,top:base+ridge+2,radius:7,color:0xc2ac80})
  }
  { // House of the foresters: blue-shuttered storeys, an open gallery to the sea.
    const k=kit(),base=Math.min(...forestal.map(([x,z])=>height(x,z)||13))-1.5,top=27
    k.prism(forestal,base,top,cream);k.prism(grown(forestal,.5),top,top+.35,trim);k.prism(grown(forestal,.25),top+.35,top+.8,red)
    for(let i=0;i<forestal.length;i++){
      const [a,b]=forestal[i],[c,d]=forestal[(i+1)%forestal.length],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b),n=Math.floor(l/2.7)
      // The side of the sea and the one of the beach carry the columns.
      const open=i===6||i===7
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t
        for(const y of [15.6,19.6,23.6]){
          if(open&&y>16)k.add(new T.BoxGeometry(.16,2.2,l/n-1.1),pane,x,y+.1,z,turn)
          else k.add(new T.BoxGeometry(.16,1.9,1.05),pane,x,y,z,turn)
        }
        if(open)for(const e of [0,1]){const q=(j+e)/n;k.add(new T.BoxGeometry(.42,8,.34),brick,a+(c-a)*q,21.6,b+(d-b)*q,turn)}
      }
      if(open)for(const y of [17.8,21.7,25.7])k.add(new T.BoxGeometry(.6,.35,l),trim,(a+c)/2,y,(b+d)/2,turn)
    }
    place(k.done('Casa del Servei Forestal'),-13689,16137.5,8000)
    skyline.push({x:-13689,z:16137.5,top:27,radius:8,color:0xd0c3a2})
  }
  { // Bastion of pale ashlar and the wall that follows the ramp to the sand.
    const k=kit(),tops=[13.2,13.2,13.2,12.6,9,5.4]
    for(let i=1;i<bastion.length;i++){
      const [a,b]=bastion[i-1],[c,d]=bastion[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/4)),turn=Math.atan2(c-a,d-b)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t,top=tops[i-1]+(tops[i]-tops[i-1])*t,foot=Math.min(height(x,z)||2,height(x+4,z)||2)-2,h=Math.max(1,top-foot),g=new T.BoxGeometry(1.3,h,l/n+.15),q=g.getAttribute('uv')
        for(let m=0;m<q.count;m++)q.setXY(m,q.getX(m)*(l/n)/3.2,q.getY(m)*h/3.2)
        k.add(g,pale,x,foot+h/2,z,turn)
      }
    }
    k.prism([bastion[0],bastion[1],bastion[2],bastion[3],[-13684,16136]],4,12.3,pale)
    place(k.done("Baluard d'Empúries"),-13672,16145,6000)
  }
  { // Greek mole: a core of mortar faced with great blocks, eaten by the sea.
    const k=kit(),[a,b]=[mole[0],mole[1]],side=mole[3],l=Math.hypot(b[0]-a[0],b[1]-a[1]),turn=Math.atan2(b[0]-a[0],b[1]-a[1]),n=26
    for(let i=0;i<n;i++)for(let r=0;r<5;r++)for(const s of [0,1]){
      const h=Math.abs(Math.sin(i*12.99+r*78.2+s*37.7)*43758.5)%1
      if(r===4&&h<.45||r===3&&h<.12)continue
      const t=(i+.5+(r%2)*.4)/n,o=s?.74:.26,x=a[0]+(b[0]-a[0])*t+(side[0]-a[0])*o,z=a[1]+(b[1]-a[1])*t+(side[1]-a[1])*o,y=Math.min(1.5,Math.max(0,height(x,z)||0))
      k.add(new T.BoxGeometry(2.3+h*.7,1.17,l/n*.99),gold,x,y-.6+r*1.15,z,turn+(h-.5)*.05)
    }
    place(k.done('Moll Grec'),-13473,16489,4000)
    skyline.push({x:-13473,z:16489,top:5,radius:12,color:0x9c8f78})
  }
  { // Sant Pere de l'Escala: a tall bare front and a nave on its buttresses.
    const {x,z,turn,length:l,width:w,base,eaves,ridge}=pere,f=frame(x,z,turn)
    f.gable(w,l,base-2,base+eaves,base+ridge,cream,tile)
    f.put(drum(w*.5,w*.5,eaves+1.6),cream,0,base-2,l/2);f.put(new T.ConeGeometry(w*.55,2.7,8).rotateY(Math.PI/8),tile,0,base+eaves+.8,l/2)
    for(const s of [-1,1]){
      f.carry([[s*w/2,base-2],[s*(w/2+4.6),base-2],[s*(w/2+4.6),base+9],[s*w/2,base+10.8]],l-5,cream,-.5)
      f.carry([[s*w/2,base+10.8],[s*(w/2+4.9),base+9],[s*(w/2+4.9),base+9.35],[s*w/2,base+11.15]],l-4.6,tile,-.5)
      for(let i=0;i<6;i++){
        const v=-l/2+4+i*(l-8)/5
        f.box(gold,4,7.2,.9,s*(w/2+2),base+13,v)
        if(i<5)f.put(lancet(1.3,4),dark,s*(w/2+.03),base+12.6,v+(l-8)/10,Math.PI/2)
      }
    }
    f.carry([[-w/2-4.9,base-1],[w/2+4.9,base-1],[w/2+4.9,base+14],[w/2+.9,base+16.5],[w/2+.9,base+eaves+1.4],[0,base+ridge+1.5],[-w/2-.9,base+eaves+1.4],[-w/2-.9,base+16.5],[-w/2-4.9,base+14]],1.2,gold,-l/2)
    const q=-l/2-.62
    f.box(trim,w+10,.5,1.5,0,base+13.6,-l/2);f.box(trim,4.6,7.4,.3,0,base+3.4,q);f.put(lancet(2.6,5),dark,0,base,q-.25)
    f.put(new T.CylinderGeometry(2.1,2.1,.2,26).rotateX(Math.PI/2),trim,0,base+15.8,q);f.put(new T.CylinderGeometry(1.7,1.7,.24,26).rotateX(Math.PI/2),dark,0,base+15.8,q)
    // Stump of the tower at the north-west corner, open to the bells.
    f.box(gold,5,24,5,w/2+2.4,base+11,-l/2+2.6);f.box(trim,5.5,.5,5.5,w/2+2.4,base+22.8,-l/2+2.6)
    for(const s of [-1,1]){f.put(lancet(1.5,3),dark,w/2+2.4,base+18.6,-l/2+2.6+s*2.5-.08);f.put(lancet(1.5,3),dark,w/2+2.4+s*2.5,base+18.6,-l/2+2.6,Math.PI/2)}
    place(f.done("Sant Pere de l'Escala"),x,z,8000)
    skyline.push({x,z,top:base+ridge,radius:14,color:0xcbb98f})
  }
  { // Watchtower of Montgó: truncated, its foot spreading and no door below.
    const k=kit(),{x,z,r,h}=montgo,y=height(x,z)||95.7
    k.lathe([[r+.5,-2],[r+.4,0],[r,2.6],[r,h-1.2],[r+.18,h-1.1],[r+.18,h-.8],[r,h-.7],[r,h],[r-1.1,h],[r-1.1,h-1.4],[0,h-1.4]],gold,x,y,z,36)
    for(let i=0;i<16;i++){const a=i*Math.PI/8;if(i%5!==2)k.add(new T.BoxGeometry(1.15,.8,.8),gold,x+Math.sin(a)*(r-.5),y+h+.3,z+Math.cos(a)*(r-.5),a)}
    k.add(new T.BoxGeometry(1,1.9,.3),dark,x+Math.sin(-2)*r,y+4.9,z+Math.cos(-2)*r,-2)
    place(k.done('Torre de Montgó'),x,z,9000)
    skyline.push({x,z,top:y+h,radius:5,color:0xbfa97f})
  }
  { // Santa Anna de l'Estartit: a low octagon of tile beside the square.
    const {x,z,turn,base,dome,tower}=anna,f=frame(x,z,turn),d=frame(dome.x,dome.z,turn),t=frame(tower.x,tower.z,turn)
    f.gable(13,24,base-1,base+6.6,base+9,cream,tile);f.box(cream,23,6.2,11,0,base+2.1,1);f.box(tile,23.8,.35,11.8,0,base+5.4,1)
    for(const v of [-8,-3,3,8])for(const s of [-1,1])f.put(lancet(1,2.6),dark,s*6.55,base+2.6,v,Math.PI/2)
    f.put(lancet(1.9,3.3),dark,11.55,base,1,Math.PI/2)
    place(f.done("Santa Anna de l'Estartit"),x,z,5000)
    d.put(drum(dome.r,dome.r,11),cream,0,base-1,0);d.put(drum(dome.r+.5,dome.r+.5,.4),trim,0,base+9.9,0);d.put(new T.ConeGeometry(dome.r+.6,3.2,8).rotateY(Math.PI/8),tile,0,base+11.9,0)
    for(let i=0;i<8;i++){const a=i*Math.PI/4,r=dome.r*Math.cos(Math.PI/8);d.box(dark,1.5,1.7,.14,r*Math.sin(a),base+8.2,r*Math.cos(a),a)}
    place(d.done("Santa Anna de l'Estartit · cúpula"),dome.x,dome.z,5000)
    t.box(cream,3.2,15,3.2,0,base+6.5,0);t.box(trim,3.7,.4,3.7,0,base+13.9,0);t.put(new T.ConeGeometry(2.6,1.7,4).rotateY(Math.PI/4),tile,0,base+14.9,0)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;t.put(lancet(1.1,2.3),dark,1.55*Math.sin(a),base+10.6,1.55*Math.cos(a),a)}
    place(t.done("Santa Anna de l'Estartit · campanar"),tower.x,tower.z,5000)
    const y=height(clock.x,clock.z)||4,c=frame(clock.x,clock.z,-.35)
    c.box(pale,4,10,4,0,y+4,0);c.box(trim,4.5,.35,4.5,0,y+9,0)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;c.put(new T.CylinderGeometry(.95,.95,.12,24).rotateX(Math.PI/2),white,2.05*Math.sin(a),y+7,2.05*Math.cos(a),a);c.box(dark,.1,.75,.14,2.06*Math.sin(a),y+7.3,2.06*Math.cos(a),a)}
    place(c.done('Torre del Rellotge'),clock.x,clock.z,4000)
    skyline.push({x,z,top:base+12,radius:10,color:0xc9b48c})
  }
  { // Castle of Montgrí: an empty square of battlements over the mountain.
    const k=kit(),{base,wall,r,towers}=castle
    towers.forEach(([x,z],i)=>{
      const foot=Math.min(base,height(x,z)||base)-3,h=base+wall-foot
      k.lathe([[r+.35,0],[r,3.5],[r,h],[r-.9,h],[r-.9,h-1.5],[0,h-1.5]],pale,x,foot,z,28)
      for(let j=0;j<10;j++){const a=j*Math.PI/5;k.add(new T.BoxGeometry(1.15,1.5,.8),pale,x+Math.sin(a)*(r-.4),base+wall+.7,z+Math.cos(a)*(r-.4),a)}
      const [c,d]=towers[(i+1)%4],l=Math.hypot(c-x,d-z),turn=Math.atan2(c-x,d-z),n=Math.round(l/8),mx=(x+c)/2,mz=(z+d)/2
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,px=x+(c-x)*t,pz=z+(d-z)*t,low=Math.min(base,height(px,pz)||base)-3,tall=base+wall-low,g=new T.BoxGeometry(1.9,tall,l/n+.05),q=g.getAttribute('uv')
        for(let m=0;m<q.count;m++)q.setXY(m,q.getX(m)*(l/n)/3.2,q.getY(m)*tall/3.2)
        k.add(g,pale,px,low+tall/2,pz,turn)
      }
      const teeth=Math.floor((l-2*r)/2.6)
      for(let j=0;j<teeth;j++){const t=(r+(j+.5)*(l-2*r)/teeth)/l;k.add(new T.BoxGeometry(.8,1.5,1.4),pale,x+(c-x)*t,base+wall+.7,z+(d-z)*t,turn)}
      // Gate in the south side and a few slits.
      for(const t of [.25,.5,.75]){const gate=i===2&&t===.5;k.add(new T.BoxGeometry(2.1,gate?4.2:2.2,gate?2.8:.5),dark,x+(c-x)*t,base+(gate?2:6.5),z+(d-z)*t,turn)}
      if(i===0)skyline.push({x:mx,z:mz+15,top:base+wall,radius:18,color:0xc8b99a})
    })
    // Seen from the whole gulf: it is the mark of this coast.
    place(k.done('Castell del Montgrí'),-12617,25896,16000)
  }
  { // Light of the Meda Gran: whitewashed house, red roof and red lantern.
    const k=kit(),{plan,light:{x,z}}=meda,base=Math.min(...plan.map(([a,b])=>height(a,b)||74.6)),top=base+6.2
    k.prism(plan,base-2,top,white);k.prism(grown(plan,.2),top,top+.3,trim);k.prism(grown(plan,-.7),top+.3,top+.42,red)
    plan.forEach(([a,b],i)=>{
      const [c,d]=plan[(i+1)%4],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b)
      k.add(new T.BoxGeometry(.35,.8,l),white,(a+c)/2,top+.6,(b+d)/2,turn)
      for(let j=0;j<4;j++){const t=(j+.5)/4,door=i===2&&j===1;k.add(new T.BoxGeometry(.18,door?2.4:1.6,1.05),dark,a+(c-a)*t,base+(door?1.3:3.2),b+(d-b)*t,turn)}
    })
    const q=frame(x,z,.32),focal=87-base
    q.box(white,4.4,focal-5,4.4,0,base+focal/2,0);q.box(trim,5,.35,5,0,base+focal-2.4,0)
    place(q.done('Far de la Meda Gran · torre'),x,z,12000)
    k.lathe([[1.5,focal-2.3],[1.5,focal-1.2],[0,focal-1.2]],plain(0xa8281f,.5),x,base,z,20)
    k.lathe([[1.3,focal-1.2],[1.3,focal+1]],plain(0xdfe8ea,.15,.2),x,base,z,20)
    k.lathe([[1.6,focal+1],[1.1,focal+1.7],[.2,focal+2.1],[0,focal+2.6]],plain(0xa8281f,.5),x,base,z,20)
    place(k.done('Far de la Meda Gran'),x,z,12000)
    skyline.push({x,z,top,radius:9,color:0xe4e0d4})
  }
  return {pads:southPads(),skyline,update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }}
}
