// Lado de la página: cinco inicios sobre la escena real.
const W=390,H=844,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),out=x=>1-(1-cl(x))**4,sm=x=>{x=cl(x);return x*x*(3-2*x)},back=x=>{x=cl(x)-1;return 1+2.2*x*x*x+1.2*x*x},lerp=(a,b,k)=>a+(b-a)*k
const PAPER='#fff6e8',AMBER='#ffb139',AMB3='#ffc23c',NAVY='#0d263e',CORAL='#d74b26',OCEAN='#094657'
const FONT={1:'100px O1',2:'900 100px O2',3:'100px O3',4:'italic 900 100px O4',5:'100px O5'}
const probe=document.createElement('canvas').getContext('2d')
const met=(f,c)=>{probe.font=f;const m=probe.measureText(c),b=c==='Á'?probe.measureText('A'):m;return{l:m.actualBoundingBoxLeft,w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h:b.actualBoundingBoxAscent,hat:m.actualBoundingBoxAscent-b.actualBoundingBoxAscent}}
// Dibuja un glifo ajustado a una caja exacta (la tilde sobresale por arriba).
function glyph(g,f,c,x,y,w,h,fill){if(h<=1||w<=1)return;const m=met(f,c);g.save();g.translate(x,y+h);g.scale(w/m.w,h/m.h);g.font=f;g.fillStyle=fill;g.fillText(c,m.l,0);g.restore()}
function row(f,word,x,w,gap){const ms=[...word].map(c=>met(f,c).w),s=ms.reduce((a,b)=>a+b),k=(w-gap*(ms.length-1))/s;let X=x;return ms.map((m,i)=>{const r={c:word[i],x:X,w:m*k};X+=m*k+gap;return r})}
let T,scene,TS
function paint(canvas,opt={}){const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false,side:opt.side??T.FrontSide});const ink=TS.texture(map);m.colorNode=TS.pow(ink.rgb,TS.vec3(1.75)).mul(TS.mix(TS.float(1.3),TS.float(3),ink.b));m.opacityNode=ink.a;return{map,m}}
// Lámina pegada a la cámara a D metros: lo que está más cerca pasa por delante.
function sheet(){const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d'),p=paint(c),mesh=new T.Mesh(new T.PlaneGeometry(1,1),p.m);mesh.renderOrder=2;mesh.frustumCulled=false;scene.add(mesh)
 return{g,mesh,draw(f){g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H);f(g);p.map.needsUpdate=true},place(cam,D){const h=2*D*Math.tan(cam.fov*Math.PI/360)/cam.zoom;mesh.scale.set(h*W/H,h,1);mesh.quaternion.copy(cam.quaternion);mesh.position.set(0,0,-D).applyQuaternion(cam.quaternion).add(cam.position)}}}
const $=i=>document.getElementById(i)
const TAP={1:6.6,2:7.6,3:6.4,4:5.6,5:7.2}[N],END=TAP+2.7
document.body.insertAdjacentHTML('beforeend',`<style>body>*:not(canvas):not(#Q){opacity:var(--hud,0)!important}#splash{display:none!important}#Q{position:fixed;inset:0;z-index:99;pointer-events:none;color:${PAPER};overflow:hidden;font:600 16px Outfit}#Q>*{position:absolute}#tap{left:0;right:0;bottom:52px;text-align:center;text-shadow:0 1px 10px ${NAVY}}</style>
<div id=Q><canvas id=F width=${W*2} height=${H*2} style="inset:0;width:${W}px;height:${H}px"></canvas><div id=sub style="left:0;right:0;text-align:center;text-shadow:0 1px 8px ${NAVY}">Conquista las Rías Baixas</div><img id=lg src="./insignia-cies.svg" style="width:50px;left:170px;bottom:92px"><div id=tap>TOCA PARA ZARPAR</div><div id=rip style="border:3px solid ${PAPER};border-radius:50%;width:90px;height:90px;left:150px;top:715px;opacity:0"></div><div id=fade style="inset:0;background:${CORAL}"></div></div>`)
const F=$('F').getContext('2d'),front=f=>{F.setTransform(2,0,0,2,0,0);F.clearRect(0,0,W,H);f?.(F)}
let t=0,st,S={}
const polar=(c,s,y,a,r,h,look,side=0)=>{const q=a*Math.PI/180;c.position.set(s.x+r*Math.sin(q),y+h,s.z-r*Math.cos(q));c.lookAt(s.x+side*Math.cos(q),y+look,s.z+side*Math.sin(q))}
const O={}
/* 1 · Marejada */
O[1]={cam(c,s,y){polar(c,s,y,lerp(84,103,sm(t/8)),31,1.9,8.2);S.a??=sheet();S.a.place(c,42)},
 draw(){const f=FONT[1],A=S.r1??=row(f,'CAPITÁN',14,362,4),B=S.r2??=row(f,'CARALLO',14,362,4),amp=out((t-1.7)/1.4),sk=t-TAP
 const wave=(x,p)=>amp*(24*Math.sin(x/62-t*2.5+p)+9*Math.sin(x/30-t*3.9+p*2))
 S.a.draw(g=>{const gone=x=>sk<0?0:900*sm((sk-.0-x/900)/.95)-60*Math.sin(Math.PI*cl((sk-x/900)/.35))
 B.forEach((q,i)=>{const cx=q.x+q.w/2,k=back((t-.35-i*.07)/.6),mid=318+wave(cx,0),d=gone(cx),b=640;glyph(g,f,q.c,q.x,b-(b-mid-9)*k+d,q.w,(b-mid-9)*k-90,AMB3)})
 A.forEach((q,i)=>{const cx=q.x+q.w/2,k=back((t-.85-i*.07)/.6),mid=318+wave(cx,0),top=112+wave(cx+90,.6)*.8,d=gone(cx);glyph(g,f,q.c,q.x,mid-(mid-top)*k+d,q.w,(mid-top)*k,PAPER)})})
 front(g=>{const o=cl((t-1.7)/.2)*(1-cl(sk/.2));if(!o)return;g.globalAlpha=o;for(const[w,x,y,r,bg,ww]of[['O',16,66,-6,NAVY,40],['DO',168,297+wave(188,0),5,CORAL,52]]){g.save();g.translate(x+ww/2,y+20);g.rotate(r*Math.PI/180);const z=back((t-1.7)/.35);g.scale(z,z);g.fillStyle=bg;g.fillRect(-ww/2,-20,ww,40);g.font='29px O1';g.fillStyle=PAPER;g.textAlign='center';g.fillText(w,0,12);g.restore()}})}}
/* 2 · Islas */
function block(f,c,w,h,face,side){const px=256,cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*1.5);const hat=.2,g=cv.getContext('2d');const mk=col=>{const e=document.createElement('canvas');e.width=cv.width;e.height=cv.height;const k=e.getContext('2d');glyph(k,f,c,0,e.height*hat,e.width,e.height*(1-hat),col);return e}
 const G=new T.Group(),geo=new T.PlaneGeometry(w,h/(1-hat)),p1=paint(mk(face),{side:T.DoubleSide}),p2=paint(mk(side),{side:T.DoubleSide});for(const p of[p1,p2]){p.m.transparent=false;p.m.alphaTest=.5;p.m.depthWrite=true}
 const n=110,dep=w*.75,I=new T.InstancedMesh(geo,p2.m,n),M=new T.Matrix4();for(let i=0;i<n;i++)I.setMatrixAt(i,M.makeTranslation(0,h/(1-hat)/2,-dep+dep*i/n));I.frustumCulled=false;const m=new T.Mesh(geo,p1.m);m.position.set(0,h/(1-hat)/2,.02);G.add(I,m);return G}
O[2]={cam(c,s,y){if(!S.g){S.g=new T.Group();scene.add(S.g);S.L=[];const f=FONT[2];for(const[w,y0,z,wd,h,col,sd]of[['CAPITÁN',0,-34,36,21,PAPER,'#c4683c'],['CARALLO',0,-6,19.2,5.8,AMB3,'#8f2c12']])row(f,w,-wd/2,wd,wd*.012).forEach((q,i)=>{const b=block(f,q.c,q.w,h,col,sd);b.position.set(q.x+q.w/2,0,z);S.g.add(b);S.L.push({b,h,i,far:z<-9,x:b.position.x})})
 S.o={x:s.x-20,z:s.z};S.g.position.set(S.o.x,0,S.o.z);S.g.rotation.y=Math.PI/2}
 S.L.forEach(l=>{const k=out((t-.1-l.i*.09-(l.far?.15:.7))/1.1);l.b.position.y=y-l.h*1.3*(1-k)-.5+.22*Math.sin(t*1.5+l.x*.4)})
 // vuelo lateral pegado a las letras y luego plano general
 const k=sm((t-1.2)/2.9),e=S.o,go=sm((t-TAP)/1.5)
 const px=lerp(7,26,k),pz=lerp(9,0,k),h=lerp(2.4,7.4,k)
 c.position.set(e.x+px+lerp(0,-4,sm((t-4)/4)),y+h,e.z+pz);c.lookAt(e.x-20,y+lerp(5,6.2,k),e.z+lerp(-3,0,k))
 // al tocar, la cámara cruza entre la fila de delante y sale al barco
 S.L.forEach(l=>{l.b.position.x=l.x+Math.sign(l.x||1)*go*(l.far?16:12)});if(go>0)c.position.x-=go*26;S.g.position.y=-32*cl((t-TAP-.45)/.5)**2
 s.x=S.o.x-15-t*.5;s.z=S.o.z-7.5},
 fly:1.25,draw(){front(g=>{const o=cl((t-3.9)/.3)*(1-cl((t-TAP)/.15));if(!o)return;g.globalAlpha=o;for(const[w,x,y,ww,bg]of[['O',12,238,38,CORAL],['DO',12,412,62,NAVY]]){g.fillStyle=bg;g.fillRect(x,y,ww,30);g.fillStyle=PAPER;g.font='900 22px O2';g.textAlign='center';g.fillText(w,x+ww/2,y+23)}})}}
/* 3 · Ventanas */
O[3]={cam(c,s,y){polar(c,s,y,lerp(70,104,sm(t/8)),25,1.7,6.4)},
 draw(){const f=FONT[3],R=S.R??=[['CAPI',62,172],['TÁN',250,166],['CARA',430,172],['LLO',612,166]].map(([w,y,h])=>({q:row(f,w,14,362,8),y,h}));const z=sm((t-TAP)/1.15)**1.6,sc=1+z*26,ox=R[3].q[2].x+R[3].q[2].w*.13,oy=694
 front(g=>{if(sc>26.5)return;g.save();g.translate(ox,oy);g.scale(sc,sc);g.translate(-ox*(1)-z*0,-oy);g.fillStyle=CORAL;g.fillRect(-200,-300,800,1500);g.globalCompositeOperation='destination-out';let n=0
 R.forEach((r,ri)=>r.q.forEach((q,i)=>{const k=out((t-.35-n*.085)/.7);n++;g.save();const up=i%2;g.beginPath();g.rect(q.x-4,r.y-34+(up?(r.h+38)*(1-k):0),q.w+8,(r.h+38)*k);g.clip();glyph(g,f,q.c,q.x,r.y,q.w,r.h,'#000');g.restore()}))
 g.globalCompositeOperation='source-over';const o=cl((t-1.6)/.3);g.globalAlpha=o;g.fillStyle=PAPER;g.font='30px O3';g.fillText('O',16,48);g.fillStyle=CORAL;g.fillRect(162,402,62,36);g.fillStyle=PAPER;g.font='29px O3';g.fillText('DO',171,431);g.restore()})},subTop:-99,plain:1}
/* 4 · Regata */
O[4]={cam(c,s,y){const cut=t<.55?0:t<1.1?1:2;S.a??=sheet();if(cut==0)polar(c,s,y,lerp(-62,-50,t/.55),10,2.1,2.6);else if(cut==1)polar(c,s,y,lerp(150,140,(t-.55)/.55),15,1.9,6.6);else polar(c,s,y,lerp(62,80,out((t-1.1)/5)),lerp(27,23.5,sm((t-1.1)/5)),1.05,6.6);c.rotateZ((cut==2?-.05:.09)*(1-sm((t-TAP)/1)));const sh=cl(1-(t-1.1)/.35)*(cut==2);c.rotateX(.012*sh*Math.sin(t*90));S.a.place(c,cut==2?40:300)},
 draw(){const f=FONT[4],sk=t-TAP,a=-9*Math.PI/180,ink=(g,w,x,y,ww,h,col,sh)=>{const m=met(f,w);g.save();g.translate(x,y+h);g.scale(ww/m.w,h/m.h);g.font=f;for(let k=6;k>0;k--){g.fillStyle=sh;g.fillText(w,m.l+k*1.1,k*1.1)}g.fillStyle=col;g.fillText(w,m.l,0);g.restore()}
 S.a.draw(g=>{if(t<1.1)return;const k=out((t-1.1)/.3),z=cl(sk/.3);g.translate(195,250);g.rotate(a);g.translate(-195,-250);const dx=(1-k)*520+z*z*700;g.fillStyle=CORAL;g.fillRect(-120-dx,168,700,170);g.fillStyle=NAVY;g.fillRect(-120-dx,338,700,12);ink(g,'CAPITÁN',12+dx,186,366,134,PAPER,NAVY)})
 front(g=>{if(t<1.1){// líneas de velocidad y golpes de letra en los cortes
 g.save();g.translate(195,420);g.rotate(a);const b=t<.55,u=(b?t:t-.55)/.55;ink(g,b?'O':'DO',b?-150+u*24:-190+u*24,b?-250:60,b?220:330,b?230:210,b?AMBER:PAPER,NAVY);g.restore()}
 else{const k=out((t-1.42)/.3),z=cl((sk-.05)/.3),dx=(1-k)*-560-z*z*700;g.save();g.translate(195,640);g.rotate(a);g.translate(-195,-640);g.fillStyle=NAVY;g.fillRect(-120-dx,560,700,152);g.fillStyle=AMBER;g.fillRect(-120-dx,548,700,12);ink(g,'CARALLO',12+dx,574,366,122,AMBER,CORAL);const o=cl((t-1.8)/.2)*(1-cl(sk/.15));g.globalAlpha=o;ink(g,'O',104,122,38,38,AMBER,NAVY);g.fillStyle=PAPER;g.font='italic 900 21px O4';g.fillText('Conquista las Rías Baixas',22,740);ink(g,'DO',30,500,62,34,PAPER,CORAL);g.restore()
 g.globalAlpha=.5*(1-cl(sk/.3));g.strokeStyle=PAPER;for(let i=0;i<9;i++){const p=((t*(1.5+i%3*.5)+i*.37)%1),y=(i*97)%844,x=460-p*620;g.lineWidth=1+i%2;g.beginPath();g.moveTo(x,y);g.lineTo(x+70+i%3*30,y-(70+i%3*30)*.158);g.stroke()}g.globalAlpha=1}
 // barrido diagonal al entrar
 const w=sk/.75;if(w>0&&w<1){g.save();g.translate(195,422);g.rotate(a-Math.PI/2+1.35);[CORAL,AMBER,NAVY].forEach((c,i)=>{const e=sm((w-i*.1)/.8);g.fillStyle=c;g.fillRect(-900+1900*e-560+i*60,-800,360-i*70,1600)});g.restore()}})},fly:1.05,flyAt:.25,subTop:770}
/* 4 bis: letras rectas que flotan, sin bandas */
O[4].cam=(c,s,y)=>{const cut=t<.55?0:t<1.1?1:2;S.a??=sheet();if(cut==0)polar(c,s,y,lerp(-62,-50,t/.55),10,2.1,2.6);else if(cut==1)polar(c,s,y,lerp(150,140,(t-.55)/.55),15,1.9,6.6);else polar(c,s,y,lerp(66,84,out((t-1.1)/5)),lerp(29,25.5,sm((t-1.1)/5)),1.3,7.6);const sh=cl(1-(t-1.1)/.35)*(cut==2);c.rotateX(.012*sh*Math.sin(t*90));S.a.place(c,cut==2?40:300)}
O[4].draw=()=>{const f=FONT[4],sk=t-TAP,ink=(g,w,x,y,ww,h,col,sh,d=6)=>{const m=met(f,w);g.save();g.translate(x,y+h);g.scale(ww/m.w,h/m.h);g.font=f;for(let k=d;k>0;k-=.5){g.fillStyle=sh;g.fillText(w,m.l+k*1.1,k*1.1)}g.fillStyle=col;g.fillText(w,m.l,0);g.restore()}
 const z=cl(sk/.32)**2
 S.a.draw(g=>{if(t<1.1)return;const a=(1-out((t-1.1)/.3))*520-z*640,b=(1-out((t-1.36)/.3))*-520+z*640,q=n=>5*Math.sin(t*1.7+n)
  ink(g,'CAPITÁN',14+a,150+q(0),356,142,PAPER,NAVY);ink(g,'CARALLO',14+b,336+q(1.3),356,142,AMB3,NAVY)})
 front(g=>{if(t<1.1){const b=t<.55,u=(b?t:t-.55)/.55;ink(g,b?'O':'DO',b?40+u*22:22+u*22,b?170:470,b?220:330,b?230:210,b?AMBER:PAPER,NAVY)}
 else{g.globalAlpha=cl((t-1.8)/.2)*(1-cl(sk/.12));ink(g,'O',20,104,34,34,AMBER,NAVY,4);ink(g,'DO',20,299+5*Math.sin(t*1.7+.6),50,29,PAPER,CORAL,4)
 g.globalAlpha=.55*(1-cl(sk/.5));g.strokeStyle=PAPER;for(let i=0;i<8;i++){const p=((t*(1.5+i%3*.5)+i*.37)%1),y=(i*97+40)%844;g.lineWidth=1+i%2;g.beginPath();g.moveTo(460-p*640,y);g.lineTo(530+i%3*30-p*640,y);g.stroke()}g.globalAlpha=1}})}
O[4].fly=1.5;O[4].flyAt=.12
/* 5 · Anillo */
O[5]={cam(c,s,y){polar(c,s,y,lerp(78,102,sm(t/9)),lerp(33,27,sm(t/4)),3.4,7.4);
 if(!S.r){S.r=[['O CAPITÁN',PAPER,'#8c7a94',10.7],['DO CARALLO',AMB3,'#8d6a6e',5.5]].map(([w,col,bk,y0])=>{const cw=6144,ch=560,mk=cc=>{const e=document.createElement('canvas');e.width=cw;e.height=ch;const g=e.getContext('2d');for(let k=0;k<3;k++){const X=k*cw/3+40,ww=cw/3-150,f=FONT[5];const m=met(f,w);g.save();g.translate(X,ch-20);g.scale(ww/m.w,(ch-150)/met(f,'H').h);g.font=f;g.fillStyle=cc;g.fillText(w,m.l,0);g.restore();g.fillStyle=cc;g.beginPath();g.arc(X+ww+52,ch/2+50,26,0,7);g.fill()}return e}
 const G=new T.Group(),geo=new T.CylinderGeometry(8.6,8.6,4.9,96,1,true),A=paint(mk(col)),B=paint(mk(bk),{side:T.BackSide});const a=new T.Mesh(geo,A.m),b=new T.Mesh(geo,B.m);b.renderOrder=1;a.renderOrder=4;for(const m of[a,b])m.frustumCulled=false;G.add(b,a);scene.add(G);return{G,y0}})}
 const sk=cl((t-TAP)/1.1),az=Math.atan2(c.position.x-s.x,c.position.z-s.z)
 S.r.forEach((r,i)=>{const d=i?-1:1,spin=(1-out((t-.2)/2.6))*4.6*d+d*.16*Math.sin(t*.9)+d*sk*sk*5,ex=1+sk*sk*4.2;r.G.position.set(s.x,y+r.y0+.25*Math.sin(t*1.6+i)+(1-out((t-.1-i*.25)/1))*-14,s.z);r.G.rotation.set(.045*Math.sin(t*1.1+i*2),az+spin+Math.PI/3-.0,.05*Math.cos(t*1.2+i));r.G.scale.set(ex,1+sk*sk*1.4,ex);r.G.visible=sk<1})},
 draw(){front()},fly:1.6}
window.start=(c,s,b,y,sc,TT)=>{T=TT;scene=sc;TS=window.__tsl;if(!st){st=1;s.x=-11200;s.z=2700}
 const p1=c.position.clone(),q1=c.quaternion.clone(),fl=O[N];const k=sm((t-TAP-(fl.flyAt??.15))/(fl.fly??1.9))
 if(k>=1){hide();return}fl.cam(c,s,y);const p0=c.position.clone(),q0=c.quaternion.clone();
 // destino con el barco donde está ahora
 if(k>0){c.position.lerpVectors(p0,p1,k);c.quaternion.slerpQuaternions(q0,q1,k)}
 S.a?.place(c,N==4&&t<1.1?300:42)}
function hide(){if(S.a)S.a.mesh.visible=false;if(S.g)S.g.visible=false;S.r?.forEach(r=>r.G.visible=false)}
window.over=v=>{t=v;if(T)O[N].draw();const sk=t-TAP,u=cl((t-(N==2?4.2:2.3))/.4)*(1-cl(sk/.2)),o=O[N];$('sub').style.opacity=o.plain?0:u;$('sub').style.top=(o.subTop??N==5?0:0)+'px';$('sub').style.bottom='160px';$('sub').style.top='auto';$('lg').style.opacity=o.plain?0:u;$('tap').style.font={1:'24px O1',2:'900 15px O2',3:'22px O3',4:'italic 900 22px O4',5:'18px O5'}[N];$('tap').style.letterSpacing=N==1?'.04em':0;$('tap').style.opacity=u*(.75+.25*Math.cos(t*4));if(o.plain)$('tap').style.cssText+=';bottom:26px;text-shadow:none'
 $('fade').style.opacity=N==3?0:1-cl(t/.35);const r=sk/.45;$('rip').style.opacity=r>0&&r<1?1-r:0;$('rip').style.transform=`scale(${.3+cl(r)*1.2})`;document.body.style.setProperty('--hud',sm((t-TAP-1.7)/.5))}
window.__title=(...a)=>start(...a);window.END=END;window.TAPT=TAP
