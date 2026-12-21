import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
try{
 for(const [width,height] of [[1280,850],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  const url='https://victorcordoba.com/inspiracion/#widget-mapa'
  const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:32000})
  console.log('WEB',r.status(),page.url(),await page.title())
  if(!page.url().startsWith('https://victorcordoba.com/inspiracion/'))break
  await page.waitForTimeout(2400)
  const display=async (key)=>{
    const data=(await page.screenshot({type:'jpeg',quality:74})).toString('base64')
    for(const part of data.match(/.{1,1500}/g))console.log('IMAGEN',width+'-'+key+'.png',part)
  }
  const block=page.getByText('Ubicación y trayecto',{exact:true}).last()
  if(await block.count()) {
    await block.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await page.waitForTimeout(1200)
  }
  const tab=async (text,key)=>{
    let el=page.getByText(text,{exact:true}).last()
    if(await el.count()&&await el.isVisible()){await el.click({timeout:3000});await page.waitForTimeout(1150);await display(key)}
  }
  await tab('Oscuro','oscuro')
  await tab('Demo interactiva','demo')
  if(width>500){
    const prompt=page.getByText('Prompt de adaptación',{exact:true}).last()
    if(await prompt.count())await prompt.click({timeout:3000}).catch(()=>{})
    console.log('FICHA',JSON.stringify(await page.evaluate(()=>document.body.innerText.slice(-2000))))
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
  await display('grilla')
  await tab('Glass Tabs','lente')
  await tab('Demo interactiva','lente-demo')
  if(width>500){
    console.log('REFERENCIA',JSON.stringify(await page.evaluate(()=>({
      components:Array.from(document.querySelectorAll('[id]')).map(e=>e.id).filter(x=>x.includes('widget')||x.includes('map')).slice(0,100),
      headings:Array.from(document.querySelectorAll('h1,h2,h3,h4')).map(e=>e.innerText.slice(0,65)).slice(0,125),
      text:document.body.innerText.slice(0,1100)
    }))))
    if(await block.count())console.log('EJEMPLO',JSON.stringify(await block.evaluate(el=>{
      const props=e=>{
        const s=getComputedStyle(e)
        return [e.className,s.fontFamily,s.fontSize,s.fontWeight,s.backgroundColor,s.color,s.border,s.borderRadius,s.boxShadow].join('|')
      }
      return {html:el.outerHTML.slice(0,2600),style:[props(el),...Array.from(el.querySelectorAll('*')).slice(0,22).map(props)]}
    })))
  }
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  await page.waitForTimeout(700)
  await display('inicio')
  await page.close()
 }
}finally{await browser.close()}
