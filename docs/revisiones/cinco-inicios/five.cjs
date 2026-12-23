const {open}=require('/tmp/w/g3.cjs'),fs=require('fs');const n=+process.argv[2],only=process.argv[3]?.split(',').map(Number),fps=24
const b64=f=>fs.readFileSync('/tmp/q/'+f).toString('base64');(async()=>{const {b,p}=await open('',390,844,only?1:2)
await p.addStyleTag({content:[['O1','1-Anton',400,'normal'],['O2','2-Unbounded-900',900,'normal'],['O3','3-GasoekOne',400,'normal'],['O4','4-Kanit-900-italic',900,'italic'],['O5','5-BowlbyOne',400,'normal']].map(([f,u,w,s])=>`@font-face{font-family:${f};font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${b64(u+'.woff2')})}`).join('')})
await p.evaluate(()=>Promise.all(['20px O1','900 20px O2','20px O3','italic 900 20px O4','20px O5'].map(f=>document.fonts.load(f,'CAPITÁN'))))
await p.evaluate(()=>{const l=document.getElementById('light');l.value='sunset';l.dispatchEvent(new Event('change'))})
await p.evaluate(`(()=>{const N=${n};${fs.readFileSync('/tmp/q/opts.js','utf8')}\nover(0)})()`)
for(let i=0;i<5;i++){await p.evaluate(()=>__tick(33));await p.waitForTimeout(400)}
const END=await p.evaluate(()=>END)
if(only){let i=0;for(const t of only){for(let k=0;k<2;k++)await p.evaluate(t=>{over(t);__tick(40)},t);await p.screenshot({path:`/tmp/q/o${n}-${i++}.png`})}}
else{const d='/tmp/q/w'+n;fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d);for(let f=0;f<END*fps;f++){await p.evaluate(t=>{over(t);__tick(1000/24)},f/fps);await p.screenshot({path:`${d}/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:92})}console.log('fin',n)}
await b.close()})()
