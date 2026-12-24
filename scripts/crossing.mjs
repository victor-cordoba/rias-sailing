// Actual built app, touch viewport and its normal requestAnimationFrame loop.
// Never jump the boat or replace the simulation clock to make it arrive.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:736,height:414},hasTouch:true})
const ui=id=>page.locator('#'+id)
const shot=name=>page.screenshot({path:'mar-puertos-'+name+'.png'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
const waitGoal=async value=>{
  await page.waitForFunction(value=>{
    const info=document.getElementById('goal')?.textContent||''
    return info.includes(value)||/Colisión|Encallado|Varada|Abordaje|Límite/.test(info)
  },value,{timeout:420000})
  const goal=await ui('goal').textContent()
  assert.ok(goal.includes(value),goal)
  console.log('Escala',goal,await ui('hud').textContent())
}
async function reference(value,name,min,max){
  await ui('landmark').selectOption(value)
  await page.waitForFunction(([min,max,id])=>{
    if(document.getElementById('bearing').dataset.target!==id)return false
    const a=/Demora (\d+)°/.exec(document.getElementById('bearing').textContent)
    return a&&Number(a[1])>=min&&Number(a[1])<=max
  },[min,max,value])
  console.log('Referencia',name,await ui('bearing').textContent())
  await shot(name)
}
try{
  await page.goto('http://127.0.0.1:4173/?barco=j80')
  await waitGoal('Vigo')
  await ui('pause').tap()
  await ui('glass').tap()
  await reference('0','club',144,158)
  await reference('2','estacion',200,216)
  await reference('3','laxe',186,199)
  await page.touchscreen.tap(366,174)
  assert.equal(await ui('landmark').inputValue(),'')
  await ui('glass').tap()
  await page.locator('summary').tap()
  await ui('departure').tap()
  await ui('crossing').tap()
  await waitGoal('Ría · Cangas')
  await ui('rate').tap()
  assert.equal(await ui('rate').textContent(),'×64')
  assert.equal(await ui('wind-from').inputValue(),'32')
  await ui('rate').tap()
  assert.equal(await ui('rate').textContent(),'×128')
  assert.equal(await ui('rate').isDisabled(),true)
  await shot('avance')
  await waitGoal('Escala · Cangas')
  assert.match(await ui('result').textContent(),/Pulsa ▶ arriba para volver a Vigo/)
  assert.equal(await ui('pause').textContent(),'Seguir')
  await shot('cangas')
  await ui('glass').tap()
  const nearby=await ui('landmark').locator('optgroup').first().locator('option').evaluateAll(nodes=>nodes.map(n=>n.value))
  assert.deepEqual(nearby,['5','6','37','30','7'])
  await reference('5','dique',333,349)
  const optics=await ui('optics').boundingBox()
  assert.ok(optics.y>414*.60&&optics.x>736*.25&&optics.x+optics.width<736*.75)
  await reference('30','morro',26,42)
  await reference('6','lonja',252,268)
  // The changing angle of the light and the tide must not restart the
  // crossing or release the binoculars. Keep the waterline unobstructed.
  const bearing=await ui('bearing').textContent()
  assert.match(bearing,/0,13 M/)
  const water={}
  for(const [name,light,quality,tide] of [
    ['tarde','afternoon','1.5','0'],['ahorro','afternoon','1','0'],
    ['alta','afternoon','1.5','1.2'],['mediodia','noon','1.5','0']
  ]){
    await page.locator('summary').tap()
    await ui('image').tap()
    await ui('quality').selectOption(quality)
    await ui('weather').tap()
    await ui('light').selectOption(light)
    await ui('tide').selectOption(tide)
    await page.locator('summary').tap()
    await ui('scenic').tap()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const png=await shot('lonja-'+name)
    // In this fixed 736 × 414 view the strip is below the stone quay
    // and clear of credits and the exit button. Read the original PNG.
    water[name]=await page.evaluate(async data=>{
      const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
      const image=await createImageBitmap(new Blob([raw],{type:'image/png'}))
      const canvas=document.createElement('canvas')
      canvas.width=480;canvas.height=56
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,128,265,480,56,0,0,480,56)
      image.close()
      const rgba=ctx.getImageData(0,0,480,56).data
      let sum=0,bright=0,clipped=0,peak=0
      for(let k=0;k<rgba.length;k+=4){
        const y=rgba[k]*.213+rgba[k+1]*.715+rgba[k+2]*.072
        sum+=y
        if(y>=215)bright++
        peak=Math.max(peak,y)
        if(Math.max(rgba[k],rgba[k+1],rgba[k+2])===255)clipped++
      }
      return {mean:Math.round(sum/(480*56)*100)/100,bright,clipped,peak:Math.round(peak)}
    },png.toString('base64'))
    await ui('scenic').tap()
    assert.equal(await ui('bearing').textContent(),bearing)
    assert.equal(await ui('landmark').inputValue(),'6')
    assert.equal(await ui('pause').textContent(),'Seguir')
    assert.equal(await ui('rate').textContent(),'×128')
  }
  console.log('Abrigo de la lonja · nivel sRGB medio y píxeles claros',JSON.stringify(water))
  assert.ok(water.tarde.mean>10&&water.tarde.mean<245,'Agua ilegible')
  for(const [name,strip] of Object.entries(water)){
    assert.equal(strip.clipped,0,'Canal quemado en la lámina de agua · '+name)
  }
  assert.ok(water.tarde.peak>210&&water.tarde.bright>water.mediodia.bright,'Falta el reflejo del sol')
  assert.notEqual(water.tarde.mean,water.ahorro.mean)
  assert.notEqual(water.tarde.mean,water.mediodia.mean)
  await page.locator('summary').tap()
  await ui('weather').tap()
  await ui('light').selectOption('afternoon')
  await page.locator('summary').tap()
  await reference('7','rodeira',43,62)
  await ui('glass').tap()
  await ui('location').tap()
  assert.match(await ui('chart-target').textContent(),/Sur del dique/)
  await shot('carta')
  await ui('chart-close').tap()
  await ui('pause').tap()
  await waitGoal('Llegada · Vigo')
  assert.match(await ui('result').textContent(),/^0,000 mn/)
  await shot('vuelta')
  assert.equal(await ui('pause').textContent(),'Seguir')
  assert.equal(await ui('take').isVisible(),false)
  assert.equal(await ui('sheet').isEnabled(),true)
  assert.match(await ui('inlet').textContent(),/Continuar a San Simón/)
  // Follow real touch input through both new hand-offs. The existing
  // voyage suite exercises the leg from the estuary to the islands.
  await page.locator('summary').tap()
  // A stop opens the page with the next leg, without another tap.
  assert.equal(await ui('inlet').isVisible(),true)
  assert.ok((await ui('inlet').getAttribute('class')).includes('next-leg'))
  await shot('continuar')
  await ui('inlet').tap()
  await waitGoal('Entrada de Rande')
  assert.equal(await ui('wind-from').inputValue(),'165')
  assert.equal(await ui('place').inputValue(),'0')
  await ui('rate').tap()
  await ui('rate').tap()
  assert.equal(await ui('rate').textContent(),'×128')
  await waitGoal('Vano de Rande · 2/3')
  await shot('desde-vigo')
  await waitGoal('Llegada · San Simón')
  assert.equal(await ui('pause').textContent(),'Seguir')
  assert.match(await ui('passage').textContent(),/Continuar a Cíes/)
  await ui('location').tap()
  await shot('escala-simon')
  await ui('chart-close').tap()
  await page.locator('summary').tap()
  await ui('departure').tap()
  await ui('passage').tap()
  await waitGoal('Vano de Rande · 1/4')
  assert.equal(await ui('wind-from').inputValue(),'345')
  assert.equal(await ui('place').inputValue(),'4')
  assert.equal(await ui('pause').textContent(),'Pausa')
  await page.locator('summary').tap()
  await ui('departure').tap()
  await ui('crossing').tap()
  await waitGoal('Ría · Cangas')
  await ui('skipper').tap()
  await ui('reset').tap()
  await waitGoal('Ría · Cangas')
  await ui('take').tap()
  await waitGoal('Salida · Vigo')
  assert.equal(await ui('rate').isVisible(),false)
  // Keep the production bundle and switch from the phone crossing to a
  // tablet view for the close approach to each waterfront.
  await page.setViewportSize({width:1194,height:834})
  const level=async value=>{
    await page.locator('summary').tap()
    await ui('weather').tap()
    await ui('tide').selectOption(value)
    await page.locator('summary').tap()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  }
  for(const [value,place] of [['11','Marina · Vigo'],['12','Trasatlánticos · Vigo']]){
    await page.locator('summary').tap()
    await ui('departure').tap()
    await ui('place').selectOption(value)
    await waitGoal('Salida · '+place)
    await ui('pause').tap()
    assert.equal(await ui('course').locator('.digits-text').textContent(),value==='11'?'064':'285')
    await shot('zona-'+value)
    await ui('glass').tap()
    if(value==='11'){
      await reference('22','amarres',218,232)
      await reference('26','paseo',190,205)
      assert.equal(await ui('behind-land').isVisible(),false)
      await reference('25','dique-interior',108,120)
      await ui('location').tap()
      assert.match(await ui('chart-target').textContent(),/Vista · Dique interior del Náutico/)
      await shot('bocana')
      await ui('chart-close').tap()
      await reference('23','marina',107,121)
      assert.equal(await ui('behind-land').isVisible(),false)
      await level('1.2')
      await shot('marina-alta')
    }else{
      await reference('24','rotulo',136,150)
      assert.equal(await ui('behind-land').isVisible(),false)
      await level('1.2')
      await shot('rotulo-alta')
    }
    assert.equal(await ui('pause').textContent(),'Seguir')
    await level('0')
    await ui('glass').tap()
  }
  assert.deepEqual(errors,[])
  console.log('Vigo, Cangas, Rande y San Simón en dist · ida, escala, regreso, reinicio y toma de caña OK. Marina y Trasatlánticos en dos niveles OK')
}catch(error){
  console.error(error,errors,await ui('goal').textContent(),await ui('hud').textContent())
  await shot('fallo')
  throw error
}finally{await browser.close()}
