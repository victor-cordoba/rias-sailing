const {chromium}=require('playwright');
exports.open=async(q='',w=390,h=844,d=1,gpu=false)=>{const b=await chromium.launch({args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d});p.on('pageerror',e=>console.log('ERR',e.message))
await p.addInitScript(()=>{let q=[],now=1000,id=0;const real=performance.now.bind(performance);performance.now=()=>window.__free?real():now
window.requestAnimationFrame=f=>{q.push([++id,f]);return id};window.cancelAnimationFrame=i=>{q=q.filter(x=>x[0]!==i)}
window.__tick=ms=>{now+=ms;const c=q;q=[];for(const[,f]of c)f(now)}})
await p.goto('http://127.0.0.1:4180/'+q,{waitUntil:'commit'});for(let i=0;i<400;i++){await p.waitForTimeout(150);if(await p.evaluate(()=>{window.__tick?.(16);return document.getElementById('splash')?.hidden}))break}
return {b,p}}
