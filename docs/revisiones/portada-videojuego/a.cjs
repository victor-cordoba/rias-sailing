const {open}=require('/tmp/w/g3.cjs'),fs=require('fs');const only=process.argv[2]&&process.argv[2].split(',').map(Number),D=only?1:2,fps=24,END=10.2
const b64=f=>fs.readFileSync(f).toString('base64');(async()=>{const {b,p}=await open('',390,844,D)
const isl=fs.readFileSync('/tmp/q/ocaso-cies.svg','utf8').match(/#0D263E" d="([^"]+)"/)[1]
await p.addStyleTag({content:`@font-face{font-family:Unb;src:url(data:font/woff2;base64,${b64('/tmp/q/unb.woff2')})}
body>*:not(canvas):not(#Q){opacity:var(--hud,0)!important}#splash{display:none!important}
#Q{position:fixed;inset:0;z-index:99;pointer-events:none;font-family:Unb;color:#fff6e8;overflow:hidden}#Q>*{position:absolute}
#Q .m{overflow:hidden;white-space:nowrap}#Q .m span{display:inline-block}
#P{inset:0;background:linear-gradient(#d74b26 503px,#094657 503px,#0d263e)}#P>*{position:absolute}`})
await p.evaluate(async isl=>{document.body.insertAdjacentHTML('beforeend',`<div id=Q><div id=shade style="inset:0;background:linear-gradient(#0d263e99,#0d263e00 48%)"></div>
<div class=m id=r0 style="left:24px;top:104px;font-size:23px;line-height:34px;color:#ffb139"></div><div class=m id=r1 style="left:20px;top:128px;font-size:61px;line-height:86px;letter-spacing:-.045em"></div>
<div class=m id=r2 style="left:24px;top:205px;font-size:23px;line-height:34px;color:#fff6e8"></div><div class=m id=r3 style="left:20px;top:226px;font-size:61px;line-height:76px;letter-spacing:-.045em;color:#ffb139"></div>
<div id=ln style="left:76px;top:222px;height:3px;background:#fff6e8;transform-origin:0 50%;width:290px"></div>
<div id=sub style="left:0;right:0;top:318px;text-align:center;font:600 16px Outfit;letter-spacing:.02em">Conquista las Rías Baixas</div>
<div id=tap style="left:0;right:0;bottom:64px;text-align:center;font-size:18px;text-shadow:0 1px 10px #0d263e">Toca para zarpar</div>
<img id=lg src="./insignia-cies.svg" style="width:46px;left:172px;bottom:104px">
<div id=P><div id=su style="width:300px;height:300px;border-radius:50%;background:#ffb139;left:30px;top:333px"></div><svg viewBox="0 120 256 27.5" preserveAspectRatio="none" style="left:-20px;top:453px;width:430px;height:50px"><path fill="#0d263e" d="${isl}"/></svg><div style="left:0;right:0;top:503px;height:341px;background:linear-gradient(#094657,#0d263e)"></div><div style="left:0;right:0;top:502px;height:3px;background:#fff6e8"></div>
<svg viewBox="0 0 70 126" style="width:112px;height:200px;left:190px;top:376px"><path fill="#fff6e8" d="M62 2Q52 63 58 120Q36 113 1 123Z"/></svg><div style="left:24px;top:716px;font:500 17px Outfit;color:#bfe0e2">Descargando fardos…</div><div id=fl></div></div><div id=rip style="border:3px solid #fff6e8;border-radius:50%;width:90px;height:90px;left:150px;top:720px"></div></div>`)
const $=i=>document.getElementById(i);for(const[i,w]of[['r0','O'],['r1','CAPITÁN'],['r2','DO'],['r3','CARALLO']])$(i).innerHTML=[...w].map(c=>`<span>${c}</span>`).join('')
await document.fonts.load('60px Unb')
for(const i of['r1','r3']){const e=$(i),w=e.scrollWidth;e.style.fontSize=61*350/w+'px'}
;[...'CARALLO'].forEach((c,i)=>$('fl').insertAdjacentHTML('beforeend',`<i style="position:absolute;left:${24+i*49}px;top:752px;width:42px;height:35px;background:url(./banderas.svg) 0 ${-'CARLO'.indexOf(c)*39.67}px/42px auto no-repeat;transform-origin:0 50%"></i>`))
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),out=x=>1-(1-cl(x))**4,sm=x=>{x=cl(x);return x*x*(3-2*x)},back=x=>{x=cl(x)-1;return 1+2.6*x*x*x+1.6*x*x}
const G=2.3,TAP=7.4;window.tt=0
window.over=t=>{window.tt=t
;[...$('fl').children].forEach((e,i)=>{const k=back((t-.1-i*.28)/.35);e.style.transform=`translateY(${(1-cl(k))*14}px) scaleX(${Math.max(.02,k)})`;e.style.opacity=t>.1+i*.28?1:0})
const R=(1-0)*sm((t-G)/1.05)*760;$('P').style.maskImage=R?`radial-gradient(circle at 126px 495px,transparent ${R}px,#000 ${R+2}px)`:'none';$('P').style.display=R>=759?'none':''
const o=cl((t-TAP-.15)/.5);let n=0
for(const i of['r0','r1','r2','r3'])for(const e of $(i).children){const k=out((t-G-.5-n*.045)/.75),q=sm((t-TAP-n*.018)/.45);e.style.transform=`translateY(${(1-k)*105-q*110}%)`;n++}
$('ln').style.transform=`scaleX(${out((t-G-1.1)/.7)*(1-o)})`
$('sub').style.opacity=cl((t-G-1.5)/.5)*(1-o);$('lg').style.opacity=cl((t-G-1.7)/.5)*(1-o);$('shade').style.opacity=1-o
$('tap').style.opacity=cl((t-G-1.9)/.4)*(1-o)*(.72+.28*Math.cos(t*4))
const r=(t-TAP)/.5;$('rip').style.opacity=r>0&&r<1?1-r:0;$('rip').style.transform=`scale(${.3+cl(r)*1.2})`
document.body.style.setProperty('--hud',sm((t-TAP-1.1)/.6))}
let set=0;window.__title=(c,s,b,y)=>{if(!set){s.x=-11200;s.z=2700;set=1}const t=window.tt,V=c.position.constructor,p1=c.position.clone(),q1=c.quaternion.clone()
const e=sm((t-G)/7)*.9+cl((t-G)/7)*.1,a=(74+34*e)*Math.PI/180,r=33-8*e,h=1.3+1.5*e
c.position.set(s.x+r*Math.sin(a),y+h,s.z-r*Math.cos(a));c.lookAt(s.x-2,y+6.9,s.z);const k=sm((t-TAP)/2);if(k){c.position.lerp(p1,k);c.quaternion.slerp(q1,k)}}
const l=$('light');l.value='sunset';l.dispatchEvent(new Event('change'));over(0)},isl)
for(let i=0;i<5;i++){await p.evaluate(()=>__tick(33));await p.waitForTimeout(500)}
if(only){let i=0;for(const t of only){await p.evaluate(t=>{over(t);__tick(40)},t);await p.evaluate(t=>{over(t);__tick(40)},t);await p.screenshot({path:`/tmp/q/a-${i++}.png`})}}
else{fs.rmSync('/tmp/q/va',{recursive:true,force:true});fs.mkdirSync('/tmp/q/va');const t0=Date.now();for(let f=0;f<END*fps;f++){const t=f/fps;await p.evaluate(t=>{over(t);if(t>2.2)__tick(1000/24)},t);await p.screenshot({path:`/tmp/q/va/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});if(f%24==0)console.log(f,Date.now()-t0)}console.log('fin')}
await b.close()})()
