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
  const block=page.locator('#widget-mapa').first()
  if(await block.count()) {
    await block.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await page.waitForTimeout(1200)
  }
  await display('mapa')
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
