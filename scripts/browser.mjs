import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']
})
try {
  for(const [width,height] of [[390,844],[1194,834],[1440,900]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400})
    page.setDefaultTimeout(30000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
    try {
      await page.goto('http://127.0.0.1:5173/')
      await page.waitForFunction(()=>document.querySelector('#goal')?.textContent)
      console.log(width,await page.locator('#device').textContent())
      assert.match(await page.locator('#goal').textContent(),/Mejor/)
      await page.locator('#pause').click()
      await page.waitForTimeout(350)
      const position=await page.locator('#goal').textContent()
      await page.locator('#view').click()
      assert.equal(await page.locator('#view').textContent(),'Exterior')
      await page.locator('summary').click()
      await page.locator('#wind').press('ArrowRight')
      assert.equal(await page.locator('#kw').textContent(),'13 kn')
      await page.locator('summary').click()
      assert.equal(await page.locator('#goal').textContent(),position)
      const arc=await page.locator('#arc').boundingBox()
      const rope=await page.locator('#rope').boundingBox()
      const cdp=await page.context().newCDPSession(page)
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const helm={id:1,x:arc.x+12,y:arc.y+30}
      await touch('touchStart',[helm])
      await touch('touchStart',[helm,{id:2,x:rope.x+rope.width/2,y:rope.y+rope.height*.8}])
      await page.waitForFunction(()=>+document.querySelector('#tiller').value<0 && +document.querySelector('#sheet').value<30)
      await touch('touchEnd',[])
      await page.waitForFunction(()=>document.querySelector('#tiller').value==='0')
      await page.locator('#tack').click()
      await page.waitForFunction(()=>document.querySelector('#goal').textContent.includes('Caña'))
      assert.equal(await page.locator('#sheet').inputValue(),'33')
      assert.equal(await page.locator('#view').textContent(),'A bordo')
      await page.locator('#reset').click()
      await page.locator('#buoy').click()
      await page.waitForFunction(()=>document.querySelector('#goal').textContent.includes('Mejor'))
      assert.deepEqual(errors,[])
      console.log(width,'OK')
    } finally {
      console.log(errors,await page.locator('#status').textContent())
      await page.screenshot({path:'mar-'+width+'.png'})
      await page.close()
    }
  }
} finally {
  await browser.close()
}
