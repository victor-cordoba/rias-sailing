import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:402,height:874},deviceScaleFactor:2,hasTouch:true})
  page.on('pageerror',e=>console.log('JSERROR',e.message.slice(0,280)))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>document.querySelector('#goal')?.textContent.includes('Vigo'),null,{timeout:60000})
  const capture=async key=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const dimensions=await page.evaluate(()=>{
      const entries=['header>div:first-child','#hud','#view','#pause','summary','.modes','#location','#arc','#rope','#chart-tools','#chart-panel'].map(sel=>[sel,document.querySelector(sel).getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
      const warnings=[]
      for(let i=0;i<entries.length;i++){
        const [id,b]=entries[i]
        if(b.left<0||b.right>innerWidth||b.bottom>innerHeight)warnings.push('outside '+id)
        for(const [key,a] of entries.slice(0,i)){
          if(Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1&&Math.min(a.right,b.right)>Math.max(a.left,b.left)+1)warnings.push('overlap '+key+' '+id)
        }
      }
      return [innerWidth,innerHeight,warnings,document.querySelector('#sheet').value,document.querySelector('#tiller').value]
    })
    console.log('MEDIDA',key,JSON.stringify(dimensions))
    const cdp=await page.context().newCDPSession(page)
    const {width,height}=page.viewportSize()
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:78,clip:{x:0,y:0,width,height,scale:Math.min(840/width,930/height)/2}})
    await cdp.detach()
    for(const part of data.match(/.{1,1500}/g))console.log('IMAGEN',key+'.png',part)
  }
  const ui=id=>page.locator('#'+id)
  await capture('iphone')
  await ui('location').click()
  await ui('chart-route').selectOption('2')
  await capture('carta')
  await ui('chart-close').click()
  await page.setViewportSize({width:375,height:667})
  await capture('compacto')
  await page.setViewportSize({width:874,height:402})
  await capture('apaisado')
  await page.setViewportSize({width:1024,height:1366})
  await capture('tablet')
  await ui('view').click()
  // Look aft towards the working end of the running rigging.
  await page.mouse.move(820,667)
  await page.mouse.down()
  await page.mouse.move(300,667)
  await page.mouse.up()
  await capture('popa')
  await page.setViewportSize({width:1366,height:1024})
  await ui('view').click()
  await ui('reset').click()
  await ui('pause').click()
  await capture('ipad')
  await page.locator('summary').click()
  await capture('ajustes')
}finally{await browser.close()}
