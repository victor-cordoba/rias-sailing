import * as T from 'three/webgpu'
import {texture,uv,vec3} from 'three/tsl'
import {masonry} from './quay-finish.ts'
import {stoneMap} from './granite.ts'
import {grown,kit} from './formentera.ts'
import {bridge,capLight,cemetery,frontierPads,parish,passage,querroig,rose,ship,station} from './creus-frontera-site.ts'
import type {Skyline} from './coast-light.ts'

// What tells the towns of the border apart from the sea: the train shed and
// the church of Portbou, its cemetery with «Passatges», the iron bridge of
// Colera, and in Cerbère the pink church, the hotel like a ship and the light
// of the cape. Compared with photographs of Wikimedia Commons, which are not
// in the game; windows, ribs and mouldings are scenery.
type Height=(x:number,z:number)=>number
type V2=[number,number]

/** Pieces placed in the axes of a building: u across, v along, y up. */
export function frame(x:number,z:number,turn:number){
  const k=kit(),c=Math.cos(turn),s=Math.sin(turn)
  const put=(g:T.BufferGeometry,m:T.Material,u:number,y:number,v:number,spin=0)=>k.add(g,m,x+u*c+v*s,y,z-u*s+v*c,turn+spin)
  const box=(m:T.Material,w:number,h:number,d:number,u:number,y:number,v:number,spin=0)=>put(new T.BoxGeometry(w,h,d),m,u,y,v,spin)
  /** A section drawn on u and y, carried along v and centred on it. */
  const carry=(outline:V2[],length:number,m:T.Material,v=0,scale=3)=>{
    const g=new T.ExtrudeGeometry(new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b))),{depth:length,bevelEnabled:false}).translate(0,0,-length/2),st=g.getAttribute('uv')
    for(let i=0;i<st.count;i++)st.setXY(i,st.getX(i)/scale,st.getY(i)/scale)
    put(g,m,0,0,v)
  }
  /** Gabled body with its two sheets of roof, which overhang the walls. */
  const gable=(w:number,l:number,foot:number,eaves:number,ridge:number,wall:T.Material,roof:T.Material,v=0,over=.5)=>{
    carry([[-w/2,foot],[w/2,foot],[w/2,eaves],[0,ridge],[-w/2,eaves]],l,wall,v)
    const t=(ridge-eaves)/(w/2),e=w/2+over,y=eaves-over*t
    carry([[-e,y],[0,ridge],[e,y],[e,y+.35],[0,ridge+.35],[-e,y+.35]],l+over,roof,v)
  }
  return {...k,put,box,carry,gable}
}
/** Pointed window or door, flat, looking along +z. */
export function lancet(w:number,h:number){
  const s=new T.Shape(),r=w/2
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-w*.9);s.quadraticCurveTo(r*.95,h-w*.35,0,h);s.quadraticCurveTo(-r*.95,h-w*.35,-r,h-w*.9)
  return new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false,curveSegments:5})
}
/** Flat-faced drum of n sides, with a side looking along the axes. */
export const drum=(top:number,foot:number,h:number,n=8)=>{
  const g=new T.CylinderGeometry(top,foot,h,n).rotateY(Math.PI/n).translate(0,h/2,0).toNonIndexed()
  g.computeVertexNormals()
  return g
}
const between=(t:number,[a,b]:readonly number[],[c,d]:readonly number[]):V2=>[a+(c-a)*t,b+(d-b)*t]

export function creusFrontera(scene:T.Scene,height:Height){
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
  const sand=built(.50,.40,.26,.7),pillar=built(.34,.27,.195,1.3),cream=stained(.60,.52,.37),white=stained(.72,.70,.64),pink=stained(.53,.34,.34)
  const tile=stained(.27,.115,.070),dark=plain(0x23282b,.45),trim=plain(0xd8ccb0),iron=plain(0xb4b6ae,.85),girder=plain(0x6a6e6c,.85)
  const sheet=plain(0xb3b5b0,.55,.25),lantern=plain(0x8c979b,.25,.2),rust=plain(0x6d3a22,.95,.1),cement=stained(.56,.54,.49)

  { // The shed: an arch of steel on columns, glazed at its two ends.
    const {x,z,turn,length,half,spring,crown,base,hall}=station,f=frame(x,z,turn),rise=crown-spring
    const arc=(r:number,n=18):V2[]=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1-i/n);return [(half+r)*Math.cos(a),base+spring+(rise+r)*Math.sin(a)]})
    f.carry([...arc(0),...arc(-.3).reverse()],length,sheet)
    for(let v=-length/2;v<=length/2+.1;v+=length/15){
      f.carry([...arc(.16),...arc(-.9).reverse()],.45,iron,v)
      for(const u of [-1,1])f.box(iron,.6,spring,.6,u*(half-.3),base+spring/2,v)
    }
    // Two strips of skylight and a raised ridge for the smoke.
    for(const s of [-1,1])for(const a of [.36,.62]){
      const p=a*Math.PI/2,q=p+.17,line=(t:number,r:number):V2=>[s*(half+r)*Math.cos(t),base+spring+(rise+r)*Math.sin(t)]
      f.carry([line(p,.05),line(q,.05),line(q,.2),line(p,.2)],length-3,lantern)
    }
    f.box(sheet,4.2,.9,length-6,0,base+crown+.45,0);f.box(lantern,4.3,.4,length-6,0,base+crown+.3,0)
    // The gable of the south lets the trains under a fan of glass.
    for(const v of [-length/2,length/2]){
      f.carry([...arc(-.9),[half-.9,base+spring],[-half+.9,base+spring]],.12,lantern,v)
      for(let u=-14;u<=14;u+=2.8){const top=base+spring+(rise-.9)*Math.sqrt(1-(u/(half-.9))**2);f.box(iron,.22,top-base-spring,.4,u,(top+base+spring)/2,v)}
      f.box(iron,2*half,.5,.5,0,base+spring,v)
    }
    f.box(lantern,.15,3.4,length,-half+.2,base+spring-1.9,0)
    place(f.done('Estació de Portbou · marquesina'),x,z,9000)
    const h=frame(hall.x,hall.z,turn),w=hall.width
    // Flat red roof behind a parapet, with the lanterns of its stairs.
    h.box(cream,w,hall.eaves+1.5,length,0,base+hall.eaves/2+.25,0);h.box(tile,w-.9,.12,length-.9,0,base+hall.eaves+1.02,0)
    for(const v of [-.44,-.2,.17,.42]){h.box(cream,5,2.2,6,0,base+hall.eaves+2,v*length);h.box(tile,5.6,.25,6.6,0,base+hall.eaves+3.2,v*length)}
    h.box(trim,w+.5,.5,length+.4,0,base+6.2,0);h.box(trim,w+.5,.45,length+.4,0,base+hall.eaves-.3,0)
    for(let v=-length/2+3;v<length/2-2;v+=5.2){
      const arch=lancet(2.3,4.1);h.put(arch,dark,w/2+.02,base+.9,v,Math.PI/2)
      for(const q of [-1,1])h.box(dark,.14,2.5,1.05,w/2+.06,base+8.7,v+q*1.1)
      h.box(trim,.3,hall.eaves,.5,w/2+.1,base+hall.eaves/2,v+2.6)
    }
    for(const s of [-1,1])for(const u of [-3.4,0,3.4]){h.box(dark,1.5,2.5,.14,u,base+8.7,s*(length/2+.08));h.box(dark,1.7,3.4,.14,u,base+2.6,s*(length/2+.08))}
    // Awning over the street side.
    h.box(sheet,4,.18,length*.7,w/2+2,base+5.5,0)
    place(h.done('Estació de Portbou · edifici'),hall.x,hall.z,9000)
    for(const v of [-60,-20,20,60])skyline.push({x:x+v*Math.sin(turn)+8,z:z+v*Math.cos(turn),top:base+crown,radius:22,color:0xb8b3a5})
  }
  { // Santa Maria: one high nave, buttresses, an apse and the slender tower.
    const {x,z,turn,length,width:w,eaves,ridge,base,tower}=parish,f=frame(x,z,turn),l=length
    f.gable(w,l,base-1,base+eaves,base+ridge,sand,tile)
    for(const s of [-1,1])for(let i=0;i<7;i++){
      const v=-l/2+.6+i*(l-1.2)/6
      f.box(sand,1.5,9.5,.95,s*(w/2+.7),base+4.7,v);f.box(sand,.9,3.6,.8,s*(w/2+.4),base+11.2,v)
      f.put(new T.ConeGeometry(.55,1.7,4).rotateY(Math.PI/4),sand,s*(w/2+.45),base+13.8,v)
      if(i<6){f.put(lancet(1.5,6.4),dark,s*(w/2+.02),base+5.4,v+l/12,s*Math.PI/2)}
    }
    // Stone copings on both gables, each with its cross.
    for(const v of [-l/2,l/2]){
      f.carry([[-w/2-.7,base+eaves-.4],[0,base+ridge+.9],[w/2+.7,base+eaves-.4],[w/2+.7,base+eaves-1.3],[0,base+ridge-.3],[-w/2-.7,base+eaves-1.3]],.7,trim,v)
      f.box(trim,.3,1.9,.3,0,base+ridge+1.8,v);f.box(trim,1.1,.3,.3,0,base+ridge+2,v)
    }
    for(const s of [-1,1]){f.put(drum(.9,1,base+18.5-base),sand,s*(w/2+.3),base-1,-l/2);f.put(new T.ConeGeometry(1,2.4,8),trim,s*(w/2+.3),base+18.7,-l/2)}
    f.put(drum(4.6,4.6,eaves-.5),sand,0,base-1,l/2+.6);f.put(new T.ConeGeometry(5.2,4.6,8).rotateY(Math.PI/8),tile,0,base+eaves+1.7,l/2+.6)
    for(const a of [-1.57,-.785,0,.785,1.57])f.put(lancet(1.3,6),dark,Math.sin(a)*4.28,base+4.6,l/2+.6+Math.cos(a)*4.28,a)
    const t=tower,c=Math.cos(turn),s=Math.sin(turn),u=(t.x-x)*c-(t.z-z)*s,v=(t.x-x)*s+(t.z-z)*c
    f.put(drum(4.1,4.5,4),sand,u,base-1,v);f.put(drum(4.3,4.3,.5),trim,u,base+3,v)
    f.put(drum(2.9,3.65,t.body-3.4),sand,u,base+3.4,v);f.put(drum(3.3,3.3,.6),trim,u,base+t.body,v)
    const up=base+t.body+.6,open=t.top-t.body-.6
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4,b=i*Math.PI/4
      f.box(sand,.75,open,.75,u+2.6*Math.sin(a),up+open/2,v+2.6*Math.cos(a),a)
      f.put(new T.ConeGeometry(.42,1.9,4).rotateY(Math.PI/4),trim,u+2.6*Math.sin(a),up+open+.9,v+2.6*Math.cos(a),a)
      // Pointed gable over each opening.
      const g=new T.Shape([new T.Vector2(-1.05,0),new T.Vector2(-.72,0),new T.Vector2(0,1.25),new T.Vector2(.72,0),new T.Vector2(1.05,0),new T.Vector2(1.05,.9),new T.Vector2(0,2.7),new T.Vector2(-1.05,.9)])
      f.put(new T.ExtrudeGeometry(g,{depth:.4,bevelEnabled:false}),sand,u+2.25*Math.sin(b),up+open-1.9,v+2.25*Math.cos(b),b)
      f.box(trim,1.6,.9,.2,u+2.4*Math.sin(b),up+.5,v+2.4*Math.cos(b),b)
      f.put(lancet(.5,2.4),dark,u+3.0*Math.sin(b),base+13.5,v+3.0*Math.cos(b),b)
    }
    f.put(drum(.25,2.3,2.2),sand,u,up+open+.1,v)
    f.box(dark,.14,2.6,.14,u,up+open+3.4,v);f.box(dark,1.5,.14,.14,u,up+open+3.9,v)
    place(f.done('Santa Maria de Portbou'),x,z,9000)
    skyline.push({x,z,top:base+ridge,radius:12,color:0xc6b189},{x:t.x,z:t.z,top:base+t.top+2,radius:3.4,color:0xcdb88f})
  }
  { // Lattice girders on tapering pillars, with the rails between them.
    const {from,to,spans,low,high,rail,width:w}=bridge,l=Math.hypot(to[0]-from[0],to[1]-from[1]),turn=Math.atan2(to[0]-from[0],to[1]-from[1]),[cx,cz]=between(.5,from,to)
    const f=frame(cx,cz,turn),panels=58,p=l/panels,deep=high-low,lean=Math.atan2(p,deep-.5),bar=Math.hypot(p,deep-.5)
    for(const s of [-1,1]){
      const u=s*w/2
      for(const y of [low+.22,rail-.2,high-.18])f.box(iron,.42,y===rail-.2?.3:.42,l,u,y,0)
      for(let i=0;i<=panels;i++){
        const v=-l/2+i*p
        f.box(iron,.3,deep-.4,.16,u,(low+high)/2,v)
        if(i<panels){const g=new T.BoxGeometry(.16,bar,.2).rotateX((i%2?1:-1)*lean);f.put(g,iron,u,(low+high)/2,v+p/2)}
      }
    }
    for(let i=0;i<=panels;i++){f.box(girder,w,.5,.25,0,rail-.55,-l/2+i*p);if(i%2)f.box(girder,w,.22,.22,0,low+.2,-l/2+i*p)}
    for(const u of [-3,-1.6,1.6,3])f.box(girder,.35,.4,l,u,rail-.2,0)
    for(const u of [-2.3,2.3])f.box(girder,1.9,.1,l,u,rail-.02,0)
    for(let i=1;i<spans;i++){
      const v=-l/2+i*l/spans,x=cx+v*Math.sin(turn),z=cz+v*Math.cos(turn),foot=(height(x,z)||0)-1.5,h=low-.5-foot
      const g=new T.CylinderGeometry(1,1.28,h,4,1).rotateY(Math.PI/4).scale(w*.64,1,2.5).toNonIndexed(),st=g.getAttribute('uv')
      g.computeVertexNormals()
      for(let q=0;q<st.count;q++)st.setXY(q,st.getX(q)*8,st.getY(q)*h/3)
      f.put(g,pillar,0,foot+h/2,v);f.box(trim,w+.6,.55,3.9,0,low-.25,v)
    }
    for(const s of [-1,1])f.box(pillar,w+1.6,rail-3,9,0,(rail+3)/2,s*(l/2+4))
    for(let v=-l/2+12;v<l/2;v+=42){f.box(girder,.18,6.5,.18,w/2+.3,high+2,v);f.box(girder,w*.7,.1,.1,w*.18,high+4.6,v)}
    place(f.done('Pont de Colera'),cx,cz,9000)
    for(let i=0;i<9;i++){const [x,z]=between((i+.5)/9,from,to);skyline.push({x,z,top:high,radius:8,color:0x9a9c94})}
  }
  { // White terraces of the cemetery over the cliff, and «Passatges».
    const k=frame(0,0,0),low=Math.min(...cemetery.map(([x,z])=>height(x,z)||99)),wall=(a:V2,b:V2,t:number)=>{
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/6)),turn=Math.atan2(b[0]-a[0],b[1]-a[1])
      for(let i=0;i<n;i++){
        const [x,z]=between((i+.5)/n,a,b),y=height(x,z)||low
        k.box(white,t,5.4,l/n+.1,x,y+.5,z,turn);k.box(trim,t+.25,.18,l/n+.1,x,y+3.25,z,turn)
      }
    }
    cemetery.forEach((a,i)=>wall(a,cemetery[(i+1)%cemetery.length],.6))
    for(const t of [.3,.55,.8])wall(between(t,[-9976,-15726],[-9976,-15694]),between(t,[-9998,-15748],[-9989,-15700]),2.4)
    place(k.done('Cementiri de Portbou'),-9992,-15718,6000)
    const y=height(-10024.5,-15729)||low,c=frame(-10024.5,-15728.8,.62)
    c.gable(5.2,6.6,y-1,y+4,y+5.9,white,tile);c.put(lancet(1.3,2.7),dark,0,y+.1,3.32);c.box(white,1.1,1.7,.5,0,y+6.6,3);c.box(dark,.5,.8,.52,0,y+6.7,3)
    place(c.done('Capella del Sant Crist'),-10024.5,-15729,4000)
    const {from,to}=passage,l=Math.hypot(to[0]-from[0],to[1]-from[1]),turn=Math.atan2(to[0]-from[0],to[1]-from[1]),[px,pz]=between(.5,from,to),top=(height(...from)||low)+.2,foot=Math.max(3,(height(...to)||0)-.5)
    const p=frame(px,pz,turn),tilt=Math.atan2(top-foot,l),steel=(w:number,h:number,u:number,up:number)=>p.put(new T.BoxGeometry(w,h,Math.hypot(l,top-foot)).rotateX(tilt),rust,u,(top+foot)/2+up,0)
    steel(.12,2.4,-1.2,1.2);steel(.12,2.4,1.2,1.2);steel(2.5,.12,0,0)
    p.box(rust,2.5,2.5,.16,0,top+1.2,-l/2);p.box(dark,2.1,2.1,.1,0,top+1.2,-l/2-.1)
    place(p.done('Passatges, de Dani Karavan'),px,pz,2500)
  }
  { // The ship of concrete: long balconies like decks over the railway.
    const k=kit(),base=25,tops=[30.5,34.3,38.1,41.9,45.7,49.2],inner=grown(ship,-1.3)
    k.prism(ship,base-2,tops[0],cement)
    for(let i=1;i<tops.length;i++){
      k.prism(inner,tops[i-1],tops[i],cream,4)
      k.prism(ship,tops[i]-.25,tops[i]+.12,white);k.prism(ship,tops[i]+.12,tops[i]+(i===tops.length-1?1.1:.25),white)
      // Rails and dark windows between deck and deck.
      for(let q=0;q<ship.length;q++){
        const a=inner[q],b=inner[(q+1)%ship.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(l/3)
        for(let j=0;j<n;j++){const [x,z]=between((j+.5)/n,a,b);k.add(new T.BoxGeometry(.3,2.2,1.5),dark,x,tops[i-1]+1.5,z,Math.atan2(b[0]-a[0],b[1]-a[1]))}
      }
    }
    k.lathe([[3.2,0],[3.2,4.2],[3.5,4.3],[3.5,4.7],[0,4.8]],white,-9650,49,-17704,24)
    place(k.done('Belvédère du Rayon Vert'),-9661,-17687,9000)
    skyline.push({x:-9654,z:-17700,top:50,radius:12,color:0xd2c9b4},{x:-9668,z:-17680,top:50,radius:10,color:0xd2c9b4})
  }
  { // Saint-Sauveur of Cerbère, pink, its great rose towards the harbour.
    const {x,z,turn,length:l,width:w}=rose,base=(height(x+10,z-3)||15)-.5,f=frame(x,z,-turn),front=l/2
    f.gable(w,l,base-4,base+8.6,base+12.6,pink,tile)
    f.carry([[-w/2-.5,base-4],[w/2+.5,base-4],[w/2+.5,base+9.6],[1.4,base+14],[-1.4,base+14],[-w/2-.5,base+9.6]],.9,pink,front)
    for(const s of [-1,1])for(const v of [-.8,-.3,.2,.7])f.box(pink,1,8.5,.9,s*(w/2+.4),base+3.5,v*l/2)
    for(const s of [-1,1])f.box(pink,1.5,12,1.6,s*(w/2),base+4.4,front+.2)
    f.put(new T.CylinderGeometry(2.7,2.7,.2,28).rotateX(Math.PI/2),trim,0,base+8,front+.5);f.put(new T.CylinderGeometry(2.3,2.3,.24,28).rotateX(Math.PI/2),dark,0,base+8,front+.52)
    for(let i=0;i<8;i++){const g=new T.BoxGeometry(.16,4.5,.3).rotateZ(i*Math.PI/8);f.put(g,trim,0,base+8,front+.56)}
    f.put(lancet(1.9,3.8),dark,0,base,front+.5)
    f.put(drum(1.3,1.5,3),tile,0,base+13.6,front-.4);f.put(new T.ConeGeometry(1.6,1.5,8),tile,0,base+17.3,front-.4);f.box(dark,.1,1.9,.1,0,base+18.8,front-.4);f.box(dark,.9,.1,.1,0,base+19,front-.4)
    place(f.done('Saint-Sauveur de Cerbère'),x,z,8000)
    skyline.push({x,z,top:base+13,radius:9,color:0xb98f8f})
  }
  { // The solar light of the cape: grey stone, curved buttresses, red cap.
    const k=kit(),{x,z}=capLight,y=height(x,z)||45
    k.lathe([[1.9,-2],[1.9,.4],[1.55,1],[1.35,7.6],[1.7,8],[1.7,8.4],[0,8.4]],pillar,x,y,z,20)
    for(let i=0;i<4;i++){
      const s=new T.Shape();s.moveTo(1.2,-1.5);s.lineTo(4.2,-1.5);s.quadraticCurveTo(1.9,2.4,1.5,7.4);s.lineTo(1.2,7.4)
      k.add(new T.ExtrudeGeometry(s,{depth:.7,bevelEnabled:false,curveSegments:8}).translate(0,0,-.35),pillar,x,y,z,i*Math.PI/2+.4)
    }
    k.lathe([[.75,8.4],[.75,9.5],[1.25,9.6],[.9,10.3],[0,10.9]],plain(0xa8281f,.55),x,y,z,20)
    place(k.done('Far del Cap Cerbère'),x,z,8000)
  }
  { // Ruined tower of Querroig, on the top of the border.
    const k=kit(),{x,z,r,h}=querroig,y=height(x,z)||660
    k.lathe([[r+.3,-3],[r,0],[r-.1,h*.7]],pillar,x,y,z,24)
    for(let i=0;i<12;i++){const a=i*Math.PI/6,t=h*.7-.4+(i<5?h*.3:i%3*.5);k.add(new T.BoxGeometry(1.6,t-h*.55,.9),pillar,x+Math.sin(a)*(r-.45),y+(t+h*.55)/2,z+Math.cos(a)*(r-.45),a)}
    place(k.done('Torre de Querroig'),x,z,12000)
    skyline.push({x,z,top:y+h,radius:3,color:0x8a7a62})
  }
  return {pads:frontierPads(),skyline,update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }}
}
