const {open}=require('./g3.cjs');(async()=>{const {b,p}=await open('',390,844,2);const T=async(n,ms=33,w=0)=>{for(let i=0;i<n;i++){await p.evaluate(ms=>__tick(ms),ms);if(w)await p.waitForTimeout(w)}}
await p.evaluate(()=>{window.__room={x:0,y:150,width:390,height:430};document.getElementById('pick-crew').click()});await T(8,33,400)
await p.addStyleTag({content:'#crew-select *{opacity:0!important}'})
for(const id of ['nemo','gaspar','capitan']){await p.evaluate(id=>{delete window.__bg;document.querySelector(`#crew-cards [data-id=${id}]`).click()},id);await T(26,60,30);await p.waitForTimeout(700);await T(2,33)
await p.screenshot({path:`/tmp/q/p-${id}-esc.png`})
}
for(const id of ['nemo','gaspar','capitan']){await p.evaluate(id=>{window.__bg=0;document.querySelector(`#crew-cards [data-id=${id}]`).click()},id);await T(28,60,5);for(const bg of [0,0xffffff]){await p.evaluate(bg=>{window.__bg=bg;__tick(0)},bg);await p.screenshot({path:`/tmp/q/p-${id}-${bg?1:0}.png`})}}
await b.close()})()
