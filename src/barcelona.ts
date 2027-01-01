import * as T from 'three/webgpu'
import {mix,positionGeometry,smoothstep,texture,uv,vec3} from 'three/tsl'
import {stoneMap} from './granite.ts'
import {frame,drum,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {facade,litoral,shaft,type Fleet,type Height,type P} from './litoral.ts'
import {beaches,hauled} from './barcelona-playas.ts'
import {arts,barcelonaPads,castle,chimneys,clock,collserola,colom,cranes,cubes,fish,gas,glories,mapfre,montjuic,petroli,solar,spires,tibidabo,towersCable,towns,trains,turbines,vela} from './barcelona-site.ts'
import type {Far} from './world.ts'
import type {People} from './beach-people.ts'

// What tells Barcelona apart from the sea: the sail of the W, the two towers
// and the golden fish of the Olympic port, the cable car, Columbus, Montjuïc,
// the Sagrada Família, Tibidabo, the three chimneys and the oil jetty of
// Badalona. Plans and heights are real; joints, windows and rails, scenery.
export function costaBarcelona(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet){
  const base=litoral(scene,far,height,sky,people,moored,{towns,beaches,hauled,trains}),{place,ground,skyline,plain,built,stained,white,tile,trim,dark,low,high,open,windows,lamp,hipped}=base
  const stone=built(.50,.38,.25,.7),sand=stained(.56,.44,.31),steel=plain(0x8d9497,.55,.35),pale=plain(0xe6e7e4,.6),rust=plain(0x8a4a35,.8),red=plain(0xc23b2c,.6),concrete=stained(.44,.40,.34),brown=stained(.27,.19,.135)
  const glass=facade(sky,[.50,.56,.60],1),silver=facade(sky,[.62,.66,.68],.85),blue=facade(sky,[.17,.27,.27],.55),slate=facade(sky,[.13,.16,.18],.35)
  const bar=(k:ReturnType<typeof kit>,m:T.Material,a:readonly number[],b:readonly number[],r:number,n=6)=>{
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),g=new T.CylinderGeometry(r,r,l,n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.divideScalar(l)))
    k.add(g,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
  }

  { // Hotel W: a mirrored sail with one straight edge and one that bulges.
    const {x,z,turn,length:l,depth:d,top}=vela,f=frame(x,z,turn),y=Math.max(3,ground(x,z)),h=top-4
    const edge=(t:number)=>{const s=(t-.67)/.33;return l/2-l*(s<0?.05*((t-.35)/.33)**2:.06+.55*s+.3*s**8)},rows=36,pos:number[]=[],st:number[]=[]
    const quad=(a:number[],b:number[],c:number[],e:number[])=>{for(const v of [a,b,c,a,c,e]){pos.push(v[0],v[1],v[2]);st.push(v[3],v[4])}}
    for(let i=0;i<rows;i++){
      const t=i/rows,q=(i+1)/rows,a=h*t,b=h*q,e=edge(t),g=edge(q),w=-l/2
      for(const s of [-1,1]){const v=s*d/2;s>0?quad([w,a,v,0,a],[e,a,v,e-w,a],[g,b,v,g-w,b],[w,b,v,0,b]):quad([e,a,v,e-w,a],[w,a,v,0,a],[w,b,v,0,b],[g,b,v,g-w,b])}
      quad([e,a,d/2,0,a],[e,a,-d/2,d,a],[g,b,-d/2,d,b],[g,b,d/2,0,b]);quad([w,a,-d/2,0,a],[w,a,d/2,d,a],[w,b,d/2,d,b],[w,b,-d/2,0,b])
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.computeVertexNormals()
    f.put(g,silver,0,y,0);f.box(pale,7,1.4,d+1,l*.45,y+h*.67,0);f.box(pale,l*.22,1,d,-l*.4,y+h,0);f.box(pale,l*.2,h*.62,d+10,-l*.42,y+h*.31,0)
    f.box(pale,l+34,9,d+16,6,y+4.5,-22);f.box(dark,l+34.4,2.2,d+16.4,6,y+5.2,-22)
    place(f.done('Hotel W'),x,z,18000)
    for(const [u,t] of [[-26,98],[-8,90],[10,72],[26,45]])skyline.push({x:x+u,z,top:t,radius:10,color:0x9fb0b8})
  }
  { // Hotel Arts: blue glass behind an exposed white frame.
    const k=kit(),{plan,x,z,top}=arts,y=ground(x,z),q=top-6
    k.add(shaft(plan,y-2,y+q),blue);k.prism(plan,y+q-.4,y+q,pale)
    const out=grown(open(plan),1.6),corner=[0,2,4,6].map(i=>out[i])
    corner.forEach(([a,b],i)=>{
      const [c,d]=corner[(i+1)%4]
      for(const t of [0,.34,.66])bar(k,pale,[a+(c-a)*t,y,b+(d-b)*t],[a+(c-a)*t,y+top,b+(d-b)*t],.45)
      for(let h=0;h<12;h++){const v=y+h*12.6+2;bar(k,pale,[a,v,b],[c,v,d],.32)
        for(const [s,e] of [[0,.34],[.66,1]])bar(k,pale,[a+(c-a)*(h%2?s:e),v,b+(d-b)*(h%2?s:e)],[a+(c-a)*(h%2?e:s),v+12.6>y+top?y+top:v+12.6,b+(d-b)*(h%2?e:s)],.26)}
    })
    place(k.done('Hotel Arts'),x,z,20000);skyline.push({x,z,top:y+top,radius:20,color:0x8fa0a8})
    // Torre Mapfre: the same height, all in horizontal blades.
    const m=kit(),f=ground(-8972,6918);m.add(shaft(mapfre,f-2,f+150),slate)
    for(let i=0;i<=40;i++)m.prism(grown(open(mapfre),.9),f+3+i*3.7,f+4.5+i*3.7,pale)
    m.prism(grown(open(mapfre),-6),f+150,f+154,pale);place(m.done('Torre Mapfre'),-8972,6918.6,20000);skyline.push({x:-8972,z:6918.6,top:f+154,radius:20,color:0xaab2b4})
    const n=kit(),{plan:q2,top:t2}=gas,g=ground(-9528,7450);n.add(shaft(q2,g-2,g+t2),glass);n.prism(q2,g+t2-.3,g+t2,pale);place(n.done('Torre del Gas'),-9528,7450,14000);skyline.push({x:-9528,z:7450,top:g+t2,radius:22,color:0x93a5ad})
  }
  { // Torre Glòries: a bullet that goes from red earth to pale blue.
    const k=kit(),{x,z,r,top}=glories,m=new T.MeshStandardNodeMaterial({roughness:.3,metalness:.1}),t=positionGeometry.y.sub(ground(x,z)).div(top),n=texture(stoneMap(),uv().mul(vec3(26,18,0).xy)).r
    m.colorNode=mix(vec3(.30,.10,.10),vec3(.13,.22,.36),smoothstep(.02,.5,t.add(n.sub(.5).mul(.5)))).mul(n.mul(.5).add(.75)).mul(mix(1,1.7,smoothstep(.55,1,t)))
    const rows:[number,number][]=[[r*.96,-2],[r,top*.2],[r*.99,top*.45],[r*.93,top*.62],[r*.8,top*.76],[r*.58,top*.88],[r*.3,top*.96],[0,top]]
    k.lathe(rows,m,x,ground(x,z),z,36);place(k.done('Torre Glòries'),x,z,20000);skyline.push({x,z,top:ground(x,z)+top*.9,radius:15,color:0x5d7184})
  }
  { // The golden fish of the Olympic port: ribs of a mesh over a steel frame.
    const k=kit(),[ax,az]=fish.from,[bx,bz]=fish.to,y=ground(-9007,7107),gold=plain(0xa8623a,.45,.4),n=18,dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),ring:number[][][]=[]
    for(let i=0;i<=n;i++){
      const t=i/n,w=i===0?.3:7.5*Math.pow(Math.sin(Math.PI*Math.min(1,t*.86+.07)),.75),h=w*1.25*(t>.86?1+6*(t-.86):1),c=15+9*t*t+4*Math.sin(t*3)
      ring.push(Array.from({length:14},(_,j)=>{const a=j*Math.PI/7,u=w*(t>.86?.3:1)*Math.cos(a);return [ax+dx*t-dz/l*u,y+c+h*Math.sin(a),az+dz*t+dx/l*u]}))
    }
    const pos:number[]=[],st:number[]=[]
    for(let i=0;i<n;i++)for(let j=0;j<14;j++)for(const [q,s] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){pos.push(...ring[q][s%14]);st.push(q,s)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.computeVertexNormals();gold.side=T.DoubleSide
    k.add(g,gold)
    for(const t of [.2,.45,.7])for(const s of [-5,5])bar(k,steel,[ax+dx*t-dz/l*s,y,az+dz*t+dx/l*s],[ax+dx*t,y+12+6*t,az+dz*t],.35)
    place(k.done('Peix d’Or'),-9007,7107,9000);skyline.push({x:-9007,z:7107,top:y+30,radius:14,color:0xa97a45})
  }
  { // Sagrada Família: eighteen spires still growing round the tallest.
    const k=kit(),y=ground(-10889,5160)
    for(const [x,z,r,top] of spires){
      k.lathe([[r*1.05,0],[r,top*.35],[r*.82,top*.62],[r*.5,top*.85],[r*.2,top*.95],[r*.28,top*.965],[0,top]],sand,x,y,z,14)
      for(let i=0;i<5;i++)k.add(new T.CylinderGeometry(r*(.93-.11*i),r*(.96-.11*i),top*.018,12),dark,x,y+top*(.42+.085*i),z)
    }
    const f=frame(-10893,5168,-.78);f.gable(44,92,y-2,y+38,y+52,sand,concrete,0);f.gable(30,62,y-2,y+40,y+50,sand,concrete,0);f.box(sand,62,34,30,0,y+17,-12)
    for(const s of [-1,1])for(let i=0;i<7;i++)f.put(lancet(5,20),dark,s*22.1,y+12,-38+i*12.5,Math.PI/2)
    bar(k,pale,[-10889,y+170,5160.5],[-10889,y+176,5160.5],.9);place(k.done('Sagrada Família'),-10889,5160,20000);place(f.done('Nau de la Sagrada Família'),-10889,5160,16000)
    for(const [x,z,r,top] of spires)skyline.push({x,z,top:y+top,radius:r*.6,color:0xa98f70});skyline.push({x:-10889,z:5160,top:y+50,radius:30,color:0xa98f70})
  }
  { // Columbus on his column.
    const k=kit(),{x,z,top}=colom,y=ground(x,z),bronze=plain(0x3a4038,.5,.4)
    k.lathe([[14,-1],[14,1],[11,1],[11,2.6],[7,2.6],[7,9],[5.4,9.4],[4.6,15],[2.3,16],[1.9,19],[1.6,43],[2.6,45.5],[2.9,46.6],[1.9,47.5],[1.6,49.5],[0,50]],stone,x,y,z,16)
    k.lathe([[2,16.5],[2,20],[1.7,20.4]],bronze,x,y,z,16);k.add(new T.CylinderGeometry(.55,1.1,5,8),bronze,x,y+52.4,z);k.add(new T.SphereGeometry(.65,8,6),bronze,x,y+55.5,z);bar(k,bronze,[x,y+54.4,z],[x+2.1,y+55.3,z+2.1],.28)
    place(k.done('Monument a Colom'),x,z,9000);skyline.push({x,z,top:y+top,radius:2,color:0x8c7c62})
  }
  { // The cable car: two towers of lattice, the wires and a red cabin on each.
    const k=kit(),{sebastia,jaume,miramar}=towersCable,foot=(x:number,z:number)=>Math.max(1.5,ground(x,z))
    for(const {x,z,top,r} of [sebastia,jaume]){
      const y=foot(x,z),n=6,at=(i:number,h:number)=>{const a=i*Math.PI/3,q=r*(1-.62*h/top);return [x+q*Math.cos(a),y+h,z+q*Math.sin(a)]}
      for(let i=0;i<n;i++){for(let j=0;j<8;j++){const h=top*.9*j/8,v=top*.9*(j+1)/8;bar(k,steel,at(i,h),at(i,v),.38);bar(k,steel,at(i,h),at(i+1,v),.2);bar(k,steel,at(i+1,h),at(i,v),.2);bar(k,steel,at(i,v),at(i+1,v),.22)}}
      k.add(new T.CylinderGeometry(r*.75,r*.6,4.5,12),pale,x,y+top*.9,z);k.add(new T.CylinderGeometry(r*.78,r*.78,1.6,12),dark,x,y+top*.9+.6,z);k.add(new T.CylinderGeometry(r*.5,r*.5,top*.08,10),steel,x,y+top*.95,z)
      skyline.push({x,z,top:y+top,radius:5,color:0x8d9497})
    }
    const line=[[sebastia.x,foot(sebastia.x,sebastia.z)+70,sebastia.z],[jaume.x,foot(jaume.x,jaume.z)+96,jaume.z],[miramar.x,foot(miramar.x,miramar.z)+7,miramar.z]]
    for(let i=0;i<2;i++)for(const s of [-2.2,2.2]){
      const [a,b]=[line[i],line[i+1]],l=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=-(b[2]-a[2])/l*s,nz=(b[0]-a[0])/l*s,p=(t:number)=>[a[0]+(b[0]-a[0])*t+nx,a[1]+(b[1]-a[1])*t-4*t*(1-t)*l*.035,a[2]+(b[2]-a[2])*t+nz]
      for(let j=0;j<16;j++)bar(k,dark,p(j/16),p((j+1)/16),.07,4)
      if(s>0===!i){const [u,v,w]=p(.4);k.add(new T.BoxGeometry(2.4,2.6,4),red,u,v-4,w,Math.atan2(b[0]-a[0],b[2]-a[2]));bar(k,dark,[u,v,w],[u,v-2.8,w],.1)}
    }
    k.add(new T.BoxGeometry(16,9,12),pale,miramar.x-6,foot(miramar.x,miramar.z)+3,miramar.z+2,.3);place(k.done('Telefèric del port'),-10300,8660,9000)
  }
  { // The clock tower of the fishermen, once the light of the harbour.
    const f=frame(clock.x,clock.z,.1),y=ground(clock.x,clock.z)
    f.box(stone,9,5,9,0,y+1.5,0);f.box(sand,5,13,5,0,y+9.5,0);f.box(trim,6,.5,6,0,y+16,0);f.put(new T.CylinderGeometry(1.4,1.7,3,8),sand,0,y+17.6,0)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;f.put(new T.CylinderGeometry(1.35,1.35,.2,20).rotateX(Math.PI/2),pale,Math.sin(a)*2.55,y+13.6,Math.cos(a)*2.55,a)}
    place(f.done('Torre del Rellotge'),clock.x,clock.z,4000)
  }
  { // Montjuïc: bastions of the castle on the brow, and the light below it.
    const k=kit(),top=high(castle)+4,inner=[[-11628,9592],[-11602,9648],[-11558,9628],[-11584,9572]] as P[]
    castle.forEach(([a,b],i)=>{const [c,d]=castle[(i+1)%castle.length],l=Math.hypot(c-a,d-b),foot=Math.min(ground(a,b),ground(c,d))-3,g=new T.BoxGeometry(2.4,top-foot,l+1.6),q=g.getAttribute('uv');for(let n=0;n<q.count;n++)q.setXY(n,q.getX(n)*l/3.2,q.getY(n)*(top-foot)/3.2);k.add(g,stone,(a+c)/2,(top+foot)/2,(b+d)/2,Math.atan2(c-a,d-b))})
    k.prism(inner,top-8,top+7,stone);k.add(new T.BoxGeometry(8,14,8),stone,-11590,top+8,9580,.4);place(k.done('Castell de Montjuïc'),-11590,9610,16000);skyline.push({x:-11590,z:9620,top:top+7,radius:45,color:0xa8916c})
    const f=kit(),{x,z,focal}=montjuic,y=ground(x,z);f.add(new T.BoxGeometry(17,7,10),sand,x-5,y+2.5,z+4,.75);lamp(f,x,z,y,Math.max(focal,y+12),2.5);place(f.done('Far de Montjuïc'),x,z,15000)
  }
  { // Tibidabo and the needle of Collserola close the view to the west.
    const f=frame(tibidabo.x,tibidabo.z,.1),y=ground(tibidabo.x,tibidabo.z);f.box(stone,44,16,40,0,y+7,0);f.box(pale,30,18,28,0,y+24,0)
    for(const u of [-11,11])for(const v of [-10,10]){f.put(drum(2.6,3.2,26,8),pale,u,y+24,v);f.put(new T.ConeGeometry(3,7,8),pale,u,y+53,v)}
    f.put(drum(4.5,7,28,8),pale,0,y+32,0);f.put(new T.CylinderGeometry(.7,1.3,8,8),plain(0x8a7440,.4,.5),0,y+64,0);f.box(pale,7,.9,.9,0,y+66,0)
    place(f.done('Temple del Tibidabo'),tibidabo.x,tibidabo.z,22000);skyline.push({x:tibidabo.x,z:tibidabo.z,top:y+50,radius:13,color:0xcfc8ba})
    const k=kit(),{x,z}=collserola,g=ground(x,z);k.lathe([[2.4,-3],[2.2,152],[1.3,210],[.8,262],[.25,288]],pale,x,g,z,10);k.lathe([[2.4,84],[13,86],[14,92],[14,140],[11,152],[2.4,154]],steel,x,g,z,6)
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.4;bar(k,pale,[x+80*Math.sin(a),ground(x+80*Math.sin(a),z+80*Math.cos(a)),z+80*Math.cos(a)],[x+4*Math.sin(a),g+150,z+4*Math.cos(a)],.35,4)}
    place(k.done('Torre de Collserola'),x,z,22000);skyline.push({x,z,top:g+280,radius:2.5,color:0xd5d6d2},{x,z,top:g+150,radius:12,color:0x9aa2a4})
  }
  { // The three chimneys of Sant Adrià over their turbine hall.
    const k=kit(),y=ground(-5829,2566)
    for(const [x,z] of chimneys){
      k.lathe([[17,-2],[17,60],[15.5,74],[9,86],[6.8,96],[5.4,140],[4.9,200],[4.2,200],[4.2,196],[0,196]],concrete,x,y,z,20)
      for(const s of [-1,1])k.add(new T.BoxGeometry(12,66,13),brown,x+s*13,y+31,z+s*11,.82);skyline.push({x,z,top:y+200,radius:5,color:0x857a6b},{x,z,top:y+80,radius:16,color:0x857a6b})
    }
    k.prism(turbines,low(turbines)-2,y+27,brown);k.prism(grown(open(turbines),.5),y+26,y+27.3,concrete);place(k.done('Les Tres Xemeneies'),-5829,2580,22000)
  }
  { // The great panel of the Fòrum, tilted to the south on its four legs.
    const k=kit(),{x,z}=solar,y=Math.max(2,ground(x,z)),w=112,d=50,q=.61,c=Math.cos(q),s=Math.sin(q),panel=plain(0x1d2a3d,.28,.3)
    k.add(new T.BoxGeometry(w,1,d).rotateX(q),panel,x,y+30,z);k.add(new T.BoxGeometry(w+1,2,1.4),steel,x,y+30-d/2*s,z+d/2*c);k.add(new T.BoxGeometry(w+1,2,1.4),steel,x,y+30+d/2*s,z-d/2*c)
    for(let i=0;i<=8;i++)k.add(new T.BoxGeometry(1,2.4,d).rotateX(q),steel,x-w/2+i*w/8,y+28.6,z)
    for(const u of [-38,38]){bar(k,concrete,[x+u,y-2,z-4],[x+u,y+29+12*s,z-12*c],2.4,10);bar(k,concrete,[x+u,y-2,z+8],[x+u,y+28-14*s,z+14*c],2,10);bar(k,concrete,[x+u,y-2,z-4],[x+u,y+27,z+4],1.6,8)}
    place(k.done('Placa fotovoltaica del Fòrum'),x,z,13000);skyline.push({x,z,top:y+38,radius:45,color:0x3a4658})
  }
  { // Pont del Petroli: a narrow deck six metres over the sea, on paired piles.
    const k=kit(),y=6.2
    for(let i=1;i<petroli.length;i++){
      const [a,b]=petroli[i-1],[c,d]=petroli[i],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b),n=Math.round(l/12),s=Math.sin(turn),q=Math.cos(turn)
      k.add(new T.BoxGeometry(3.4,.55,l+.6),concrete,(a+c)/2,y,(b+d)/2,turn)
      for(const v of [-1.6,1.6])for(const h of [.55,1.1])k.add(new T.BoxGeometry(.06,.06,l),steel,(a+c)/2+q*v,y+.25+h,(b+d)/2-s*v,turn)
      for(let j=0;j<=n;j++){const x=a+(c-a)*j/n,z=b+(d-b)*j/n;k.add(new T.BoxGeometry(3.6,.6,.8),concrete,x,y-.5,z,turn);for(const v of [-1.2,1.2])k.add(new T.CylinderGeometry(.26,.26,y+4,8),concrete,x+q*v,y/2-2.3,z-s*v)}
      for(let j=0;j<l/2;j++)for(const v of [-1.6,1.6])k.add(new T.BoxGeometry(.06,1.1,.06),steel,a+s*j*2+q*v,y+.8,b+q*j*2-s*v,turn)
    }
    const [x,z]=petroli[2];k.add(new T.BoxGeometry(18,.6,9),concrete,x,y,z,-.57);for(const u of [-7,0,7])for(const v of [-3,3])k.add(new T.CylinderGeometry(.35,.35,y+5,8),concrete,x+u*.84-v*.54,y/2-2.6,z+u*.54+v*.84)
    place(k.done('Pont del Petroli'),-4770,1028,7000)
  }
  { // Rusty cubes on the sand, and the gantries of the container quays.
    const k=kit(),{x,z}=cubes,y=ground(x,z);for(const [i,[u,t]] of [[0,.1],[.9,-.14],[-.5,.2],[.5,.04]].entries()){k.add(new T.BoxGeometry(2.7,2.5,2.7),rust,x+u,y+1.2+i*2.55,z+u*.6,t);k.add(new T.BoxGeometry(2,1.5,2.74),dark,x+u,y+1.3+i*2.55,z+u*.6,t)}
    place(k.done('L’Estel Ferit'),x,z,2600)
    const g=kit(),navy=plain(0x3c5a78,.6)
    for(const [x,z] of cranes){
      const y=Math.max(2,ground(x,z)),t=-1.08,c=Math.cos(t),s=Math.sin(t),at=(u:number,h:number,v:number)=>[x+u*c+v*s,y+h,z-u*s+v*c]
      for(const u of [-9,9])for(const v of [-12,12])bar(g,navy,at(u,-2,v),at(u*.9,44,v),.9)
      for(const v of [-12,12])bar(g,navy,at(-9,14,v),at(9,14,v),.8);for(const u of [-3,3])bar(g,navy,at(u,42,-30),at(u,42,52),.9)
      bar(g,navy,at(0,44,12),at(0,66,8),1);bar(g,navy,at(0,66,8),at(0,42,48),.3);bar(g,navy,at(0,66,8),at(0,42,-28),.3);skyline.push({x,z,top:y+44,radius:6,color:0x54697d})
    }
    place(g.done('Grúas del puerto'),-11180,10600,12000)
  }
  return {pads:[...base.pads,...barcelonaPads()],skyline,update:base.update}
}
