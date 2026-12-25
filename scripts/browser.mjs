import {writeFile} from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-webgpu', '--use-angle=swiftshader']
})

async function check(width, height, built = false, extra = false) {
  const label = (built ? 'dist' : 'dev') + '-' + width + 'x' + height
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 1400 })
  page.setDefaultTimeout(90000)
  const photos=[]
  page.on('request',request=>{
    if(request.url().includes('/geodata/'))photos.push(request.url())
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const ui = id => page.locator('#' + id)
  async function layer(mode){
    await ui('chart-layers').click()
    await ui('chart-layer-'+mode).click()
    assert.equal(await ui('chart-layer-'+mode).getAttribute('aria-pressed'),'true')
  }
  const capture = name => page.screenshot({ path: 'mar-' + label + '-' + name + '.png' })
  try {
    await page.goto('http://127.0.0.1:' + (built ? 4173 : process.env.RIA_DEV_PORT || 5173) + '/?barco=j80')
    await page.waitForFunction(() => document.querySelector('#goal')?.textContent.includes('Vigo'))
    await page.waitForFunction(()=>document.querySelector('#perf')?.textContent.match(/[1-9]\d* teselas/))
    if(!extra){
      await capture('vigo')
      assert.equal(await ui('school').isVisible(),false)
      await ui('skipper').click()
      assert.equal(await ui('open-drills').isVisible(),true)
      assert.equal(await ui('buoy').isVisible(),false)
      if(width===390)await capture('escuela')
      await ui('skipper').click()
      await page.locator('summary').click()
      if(width===1194||width===390)await capture('ajustes')
      await page.locator('summary').click()
      const seen=[]
      for(let i=0;i<7;i++){
        await ui('view').click()
        seen.push(await ui('view').textContent())
      }
      assert.deepEqual(seen,['A bordo','Caña','Amura','Tripulante','De cerca','Winche','Exterior'])
      // The list folds away 3.6 s after a tap, less than one tap takes in software.
      assert.equal(await page.evaluate(()=>{document.getElementById('view').click();return !document.getElementById('cameras').hidden}),true)
      await ui('boat-view').evaluate(n=>n.click())
      assert.equal(await ui('view').textContent(),'De cerca')
      await ui('pause').click()
      await landscape('barco')
      await ui('view').click()
      await ui('chase-view').evaluate(n=>n.click())
      await ui('pause').click()
      assert.match(await ui('wind-indicator').textContent(),/015°/)
      assert.ok(await ui('wind-indicator').locator('.dial svg').evaluate(n=>n.style.transform.includes('rotate')))
      await ui('skipper').click()
      await ui('reset').click()
      await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Vigo'))
    }
    async function level(value){
      await page.locator('summary').click()
      await ui('weather').click()
      await ui('tide').selectOption(value)
      await page.locator('summary').click()
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    }
    async function landscape(name){
      const tap=id=>width<1400?ui(id).tap():ui(id).click()
      const opening=await ui('sheet').inputValue()
      const bearing=await ui('bearing').textContent()
      await tap('scenic')
      assert.equal(await ui('lesson').isVisible(),false)
      assert.equal(await ui('arc').isVisible(),false)
      assert.equal(await ui('landmark').isVisible(),false)
      assert.equal(await ui('scenic').getAttribute('aria-label'),'Mostrar mandos')
      await page.keyboard.press('ArrowUp')
      await capture(name)
      if(width>=1400)await page.keyboard.press('Escape')
      else await tap('scenic')
      assert.equal(await ui('arc').isVisible(),true)
      assert.equal(await ui('pause').textContent(),'Seguir')
      assert.equal(await ui('sheet').inputValue(),opening)
      assert.equal(await ui('bearing').textContent(),bearing)
    }
    if(width===390){
      assert.equal(await ui('scenic').isVisible(),false)
      await ui('pause').tap()
      await landscape('paisaje-vigo')
      await level('0.8')
      await ui('location').tap()
      await page.waitForFunction(()=>document.getElementById('chart-tide').textContent.includes('+0,8 m'))
      await capture('marea-movil')
      const position=await ui('chart-position').textContent()
      await ui('chart-close').tap()
      await level('0')
      await ui('location').tap()
      await page.waitForFunction(()=>!document.getElementById('chart-tide').textContent)
      assert.equal(await ui('chart-position').textContent(),position)
      await ui('chart-close').tap()
      await ui('pause').tap()
    }
    const throughLens=async name=>{
      await ui('glass').click()
      await page.waitForFunction(()=>!document.querySelector('#bearing').hidden&&document.querySelector('#bearing').textContent.includes('Demora'))
      await capture(name)
      const inspectChart=async (target,value)=>{
        await ui('location').click()
        const info=await ui('chart-target').textContent()
        assert.ok(info.startsWith('Vista · '+target+' · ')&&info.includes('°')&&info.endsWith(' M'),info)
        assert.equal(await ui('chart-route').inputValue(),'')
        await capture('demora-'+value)
        await ui('chart-route').selectOption('1')
        assert.match(await ui('chart-target').textContent(),/Marca · .*Demora/)
        await ui('chart-close').click()
        assert.equal(await ui('landmark').inputValue(),value)
        await ui('location').click()
        assert.equal(await ui('chart-route').inputValue(),'1')
        await ui('chart-clear').click()
        assert.match(await ui('chart-target').textContent(),/Vista · /)
        await ui('chart-close').click()
      }
      if(name==='lente-3'){
        await ui('landmark').selectOption('29')
        await page.waitForFunction(()=>document.getElementById('bearing').dataset.target==='29')
        assert.match(await ui('bearing').textContent(),/Demora 27[0-2]°|Demora 26[89]°/)
        await capture('boyas-rodas')
        await ui('location').click()
        assert.match(await ui('chart-target').textContent(),/Vista · Boyas de baño · Rodas/)
        await capture('boyas-carta')
        await ui('chart-close').click()
        for(const [value,subject,a,b] of [['15','peirao',336,351],['16','faro',228,244]]){
          await ui('landmark').selectOption(value)
          await page.waitForFunction(([a,b])=>{
            const n=/Demora (\d+)°/.exec(document.getElementById('bearing').textContent)
            return n&&Number(n[1])>=a&&Number(n[1])<=b
          },[a,b])
          if(value==='16')await ui('behind-land').waitFor({state:'visible'})
          else assert.equal(await ui('behind-land').isVisible(),false)
          await capture(subject)
        }
        await ui('glass').click()
        await ui('skipper').click()
        await ui('reset').click()
        await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Rodas'))
        return
      }
      if(name==='lente-5'){
        for(const [value,landmark,lo,hi] of [
          ['12','monteagudo',272,286],['13','illa-faro',250,264],['14','san-martino',232,249]
        ]){
          await ui('landmark').selectOption(value)
          await page.waitForFunction(([lo,hi])=>{
            const a=/Demora (\d+)°/.exec(document.getElementById('bearing').textContent)
            return a&&Number(a[1])>=lo&&Number(a[1])<=hi
          },[lo,hi])
          await capture(landmark)
          if(value==='13')await inspectChart('Illa do Faro',value)
        }
        await ui('glass').click()
        await ui('skipper').click()
        await ui('reset').click()
        await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Boca'))
        return
      }
      if(width===390){
        await ui('landmark').selectOption('0')
        await page.waitForFunction(()=>/Demora 1[45]\d°/.test(document.querySelector('#bearing').textContent))
        const optics=await ui('optics').boundingBox()
        assert.ok(optics.x>=0&&optics.x+optics.width<=width,'El selector se sale de pantalla')
        await capture('club')
        await inspectChart('Náutico de Vigo','0')
      }
      await ui('glass').click()
      assert.equal(await ui('bearing').isVisible(),false)
    }
    async function shoreReview(indices){
      for(const i of indices){
        await page.locator('summary').click()
        await ui('departure').click()
        const label=await ui('place').locator('option').nth(i).textContent()
        await ui('place').selectOption(String(i))
        await page.waitForFunction(name=>document.querySelector('#goal').textContent.includes(name),label)
        // Let the changed index buffers and local orthophotos settle.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
        if(!extra||i!==3)await capture('zona-'+i)
        if(!extra&&[2,3,5].includes(i))await throughLens('lente-'+i)
        if(extra&&i===3){
          await ui('pause').tap()
          await ui('glass').tap()
          await ui('landmark').selectOption('9')
          await page.waitForFunction(()=>/Demora 2[67]\d°/.test(document.getElementById('bearing').textContent))
          await capture('rodas-base')
          await level('1.2')
          assert.equal(await ui('pause').textContent(),'Seguir')
          assert.equal(await ui('landmark').inputValue(),'9')
          await capture('rodas-alta')
          await ui('location').tap()
          await page.waitForFunction(()=>document.getElementById('chart-tide').textContent.includes('+1,2 m'))
          await capture('rodas-inundacion')
          await ui('chart-close').tap()
          await level('0')
          await ui('glass').tap()
        }
        if(i===10){
          await ui('pause').tap()
          await ui('glass').tap()
          for(const [value,name,lo,hi] of [['20','nosa',349,359],['21','peirao-carracido',268,278]]){
            await ui('landmark').selectOption(value)
            await page.waitForFunction(([lo,hi])=>{
              const a=/Demora (\d+)°/.exec(document.getElementById('bearing').textContent)
              return a&&Number(a[1])>=lo&&Number(a[1])<=hi
            },[lo,hi])
            assert.equal(await ui('behind-land').isVisible(),false)
            await capture(name)
          }
          await ui('location').tap()
          assert.match(await ui('chart-target').textContent(),/Vista · Peirao de Carracido/)
          await capture('carta-carracido')
          await ui('chart-close').tap()
          await ui('glass').tap()
        }
        if(i===9){
          const activate=id=>width<1400?ui(id).tap():ui(id).click()
          await activate('pause')
          await activate('glass')
          await ui('landmark').selectOption('19')
          const focused=()=>page.waitForFunction(()=>{
            const hud=document.getElementById('bearing')
            return hud.dataset.target==='19'&&/3× · Demora 07\d°/.test(hud.textContent)&&
              document.getElementById('perf').dataset.maps?.split(' ').includes('1-4.webp')
          })
          await focused()
          await capture('cantil-lago')
          await landscape('paisaje-cantil')
          assert.equal(await ui('landmark').inputValue(),'19')
          assert.equal(await ui('glass').getAttribute('aria-pressed'),'true')
          await level('1.2')
          assert.equal(await ui('pause').textContent(),'Seguir')
          assert.equal(await ui('landmark').inputValue(),'19')
          await focused()
          await capture('cantil-alta')
          await level('0')
          await focused()
          const stats=await ui('perf').textContent()
          assert.match(stats,/[1-9]\d*k triángulos · [1-9]\d* dibujos/)
          console.log('Cantil ·',width,height,await ui('bearing').textContent(),stats)
          await activate('glass')
        }
        if(i===8){
          await ui('pause').tap()
          await ui('glass').tap()
          await ui('landmark').selectOption('18')
          await page.waitForFunction(()=>/Demora 10\d°/.test(document.getElementById('bearing').textContent))
          await capture('dique-lago')
          assert.ok(photos.some(url=>url.endsWith('/1-4.webp')))
          const loaded=photos.slice()
          await ui('location').tap()
          await layer('aerial')
          const map=ui('chart-map')
          const box=await map.boundingBox()
          await page.evaluate(()=>document.fonts.load('800 40px Outfit').then(fonts=>fonts.length))
        const cdp=await page.context().newCDPSession(page)
          async function pinch(start,end){
            const touch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[-1,1].map((sign,i)=>({
              id:2+i,x:box.x+box.width*.5+sign*d,y:box.y+box.height*.5
            })):[]})
            await touch('touchStart',start)
            await touch('touchMove',(start+end)/2)
            await touch('touchMove',end)
            await touch('touchEnd')
          }
          const before=await map.getAttribute('aria-label')
          await pinch(124,62)
          await page.waitForFunction(old=>document.getElementById('chart-map').getAttribute('aria-label')!==old,before)
          await capture('lago-aerea')
          await pinch(62,124)
          await page.waitForFunction(old=>document.getElementById('chart-map').getAttribute('aria-label')===old,before)
          assert.match(await ui('chart-target').textContent(),/Vista · Dique do Lago/)
          assert.equal(await ui('chart-route').inputValue(),'')
          assert.deepEqual(photos,loaded,'La carta cargó imágenes adicionales')
          console.log('Lago · dos gestos, visual conservada y cero peticiones nuevas. '+before)
          await layer('chart')
          await ui('chart-close').tap()
          await ui('glass').tap()
        }
        if(i===7){
          await ui('glass').click()
          await ui('landmark').selectOption('17')
          await page.waitForFunction(()=>/Demora 2[12]\d°/.test(document.getElementById('bearing').textContent))
          await capture('praia-martino')
          await ui('glass').click()
        }
        if(i===6){
          await ui('glass').click()
          await ui('landmark').selectOption('16')
          await page.waitForFunction(()=>/Demora 0[56]\d°/.test(document.getElementById('bearing').textContent))
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          assert.equal(await ui('behind-land').isVisible(),false)
          await capture('faro-oeste')
          await ui('glass').click()
        }
        if(i===2){
          await ui('pause').click()
          await ui('glass').click()
          for(const [value,name,lo,hi] of [
            ['10','domaio',294,326],['11','pantalan',78,96],
            ['27','pilono-norte',74,82],['28','pilono-sur',110,119]
          ]){
            await ui('landmark').selectOption(value)
            await page.waitForFunction(([lo,hi,id])=>{
              const hud=document.getElementById('bearing')
              const a=/Demora (\d+)°/.exec(hud.textContent)
              return hud.dataset.target===id&&a&&Number(a[1])>=lo&&Number(a[1])<=hi
            },[lo,hi,value])
            await capture(name)
          }
          await ui('glass').click()
          await ui('pause').click()
          // Reset azimuth and pitch before the mist comparison.
          await ui('skipper').click()
          await ui('reset').click()
          // The note about the lee stays nine seconds of sailing, minutes in software.
          await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Rande'),null,{timeout:300000})
        }
        if(!extra&&[2,3,5].includes(i)){
          await page.locator('summary').click()
          await ui('weather').click()
          await ui('light').selectOption(i===2?'mist':i===3?'noon':'sunset')
          await page.locator('summary').click()
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
          await capture('luz-'+i)
          assert.equal(await page.locator('body').evaluate(b=>b.classList.contains('dusk')),i===5)
          await page.locator('summary').click()
          await ui('weather').click()
          await ui('light').selectOption('afternoon')
          await page.locator('summary').click()
        }
      }
    }
    // Spread the full-size tablet views across existing runners. Do not
    // reduce pixel counts, skip gestures or change deployment workflows.
    if(extra){
      await shoreReview(built?[9]:[3,9,10])
      assert.deepEqual(errors,[])
      console.log(label,'Comparativa de costa y nivel OK')
      return
    }
    const [glass,chart,helmArea,mainArea]=await Promise.all(['glass','location','arc','rope'].map(id=>ui(id).boundingBox()))
    const overlap=(a,b)=>a&&b&&Math.max(a.x,b.x)<Math.min(a.x+a.width,b.x+b.width)&&
      Math.max(a.y,b.y)<Math.min(a.y+a.height,b.y+b.height)
    for(const button of [glass,chart]){
      assert.ok(button&&button.x>=0&&button.x+button.width<=width)
      assert.ok(!overlap(button,helmArea)&&!overlap(button,mainArea),'Control tapado por la carta o los prismáticos')
    }
    if(width===390)await throughLens('lente-vigo')
    const location=ui('location')
    await page.waitForFunction(()=>document.querySelector('#location .place')?.textContent==='Vigo')
    assert.equal(await location.isVisible(),true)
    await location.click()
    assert.equal(await location.isVisible(),false)
    await ui('chart-route').selectOption('1')
    assert.match(await ui('chart-target').textContent(),/Demora/)
    await ui('chart-close').click()
    await page.waitForFunction(()=>document.querySelector('#location .place')?.textContent==='Cangas')
    if(width===1194)await capture('destino')
    await ui('location').click()
    await ui('chart-route').selectOption('2')
    await page.waitForFunction(()=>document.querySelector('#location .place').textContent==='Rande')
    if(width===390){
      await ui('chart-close').click()
      const text=await page.locator('#location .place').boundingBox()
      const distance=await page.locator('#location .nautical').boundingBox()
      assert.ok(text.x+text.width<=distance.x,'El destino debe quedar separado de la distancia')
      await capture('rande')
      await ui('location').click()
    }
    await ui('chart-map').press('Enter')
    assert.match(await ui('chart-target').textContent(), /Demora/)
    await ui('chart-minus').click()
    if(width===390 || width===1194)await capture('carta')
    if(width===1194){
      await layer('aerial')
      await ui('chart-plus').click()
      await capture('ortofoto')
      await ui('chart-minus').click()
    }
    for(const mode of ['aerial','relief','simple','chart'])await layer(mode)
    await ui('chart-plus').click()
    await ui('chart-close').click()
    if(width===1194){
      await shoreReview([1,2,3,4,6,7,8,5])
      await page.locator('summary').click()
      await ui('image').click()
      await ui('quality').selectOption('1')
      await page.locator('summary').click()
    }
    if(width===1194 && await ui('ria').getAttribute('aria-pressed')==='true'){
      await page.locator('summary').click()
      await ui('craft').click()
      await page.locator('[data-for=assist]').click()
      assert.equal(await ui('assist').inputValue(),'auto')
      assert.equal(await ui('sheet').isDisabled(),true)
      await page.locator('summary').click()
    }
    if(built){
      await ui('skipper').tap()
      await ui('open-tours').tap()
      await ui('atlantic').tap()
      await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Sur de Rodas'))
      await ui('pause').tap()
      await ui('location').tap()
      assert.match(await ui('chart-target').textContent(),/Paseo · Sur de Rodas/)
      await ui('chart-plus').tap()
      await ui('chart-plus').tap()
      await capture('freu')
      await ui('chart-minus').tap()
      await ui('chart-minus').tap()
      await ui('chart-close').tap()
      await ui('skipper').tap()
      await ui('reset').tap()
      await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Sur de Rodas'))
      assert.equal(await ui('place').inputValue(),'3')
      await ui('take').tap()
      await page.waitForFunction(()=>document.getElementById('goal').textContent.includes('Salida · Cíes'))
    }
    if(width===390||built){
      await ui('skipper').click()
      await ui('open-tours').click()
      await ui('passage').click()
      await page.waitForFunction(()=>document.querySelector('#goal').textContent.includes('Vano de Rande'))
      assert.equal(await ui('wind-from').inputValue(),'345')
      assert.equal(await ui('rate').textContent(),'×32')
      await ui('rate').click()
      assert.equal(await ui('rate').textContent(),'×64')
      await ui('pause').click()
      await page.waitForFunction(()=>document.querySelector('#clock-label').textContent==='En pausa')
      const elapsed=await ui('clock').textContent(),speed=await ui('log-speed').textContent()
      assert.match(elapsed,/^\d\d:\d\d:\d\d$/)
      const panel=await ui('playback').boundingBox()
      assert.ok(!overlap(panel,helmArea)&&!overlap(panel,mainArea),'El avance tapa los mandos')
      await ui('slower').click()
      assert.equal(await ui('rate').textContent(),'×32')
      await ui('rate').click()
      assert.equal(await ui('clock').textContent(),elapsed)
      assert.equal(await ui('log-speed').textContent(),speed)
      await capture('paseo')
      await ui('location').click()
      assert.match(await ui('chart-target').textContent(),/Paseo · Vano de Rande/)
      if(built)await capture('ruta')
      await ui('chart-close').click()
      if(built)await ui('take').click()
      else {
        const lever=await ui('arc').boundingBox()
        await page.touchscreen.tap(lever.x+22,lever.y+28)
      }
      assert.equal(await ui('take').isVisible(),false)
      assert.equal(await ui('playback').isVisible(),false)
      assert.equal(await ui('sheet').isEnabled(),true)
      assert.equal(await ui('pause').textContent(),'Seguir')
      await page.waitForFunction(()=>document.querySelector('#goal').textContent.includes('Salida · San Simón'))
      assert.equal(await ui('wind-from').inputValue(),'345')
    }
    await ui('skipper').click()
    await ui('open-drills').click()
    await ui('buoy').click()
    assert.equal(await ui('wind-from').inputValue(),'15')
    assert.equal(await ui('sheet').isEnabled(),true)
    await page.waitForFunction(() => document.querySelector('#goal')?.textContent.includes('Mejor'))
    await ui('pause').click()
    await page.waitForFunction(() => document.querySelector('#pause').textContent === 'Seguir')
    // Wait for a HUD refresh after the pause, even if WebGL takes longer than 350 ms.
    await ui('goal').evaluate(el => new Promise(resolve => {
      const observer = new MutationObserver(() => {
        observer.disconnect()
        resolve()
      })
      observer.observe(el, { childList: true })
    }))
    const position = await ui('goal').textContent()
    const backend = await ui('device').textContent()
    assert.match(backend, /WebGL 2/)
    await capture('exterior')
    await ui('view').click()
    assert.equal(await ui('view').textContent(), 'A bordo')
    await capture('banera')
    if(width===390||width===1194){
      await ui('view').click()
      assert.equal(await ui('view').textContent(),'Caña')
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      await capture('cana')
      const cdp=await page.context().newCDPSession(page)
      const deck=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:8,x,y:height*.7}]:[]})
      await deck('touchStart',width*.5)
      await deck('touchMove',width*.62)
      await page.waitForFunction(()=>+document.querySelector('#tiller').value>5)
      await capture('gobierno')
      await deck('touchEnd')
      await page.waitForFunction(()=>+document.querySelector('#tiller').value===0)
      await ui('view').click()
      assert.equal(await ui('view').textContent(),'Amura')
      await capture('amura')
      await ui('aboard-view').evaluate(n=>n.click())
      assert.equal(await ui('view').textContent(),'A bordo')
    }
    await page.locator('summary').click()
    await ui('weather').click()
    await ui('wind').press('ArrowRight')
    assert.equal(await ui('kw').textContent(), '13 kn')
    await page.locator('summary').click()
    assert.equal(await ui('goal').textContent(), position)

    if (width < 1400 && height > 520) {
      const arc = await ui('arc').boundingBox()
      const rope = await ui('rope').boundingBox()
      const cdp = await page.context().newCDPSession(page)
      const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      const helm = { id: 1, x: arc.x + arc.width / 2, y: arc.y + 30 }
      const sheet = { id: 2, x: rope.x + rope.width / 2, y: rope.y + rope.height * .5 }
      await touch('touchStart', [helm])
      const before=await ui('sheet').inputValue()
      await touch('touchStart', [helm, sheet])
      assert.equal(await ui('sheet').inputValue(),before,'El primer contacto no debe mover la escota')
      await touch('touchMove', [{ ...helm, x: arc.x + 12 }, { ...sheet, y: rope.y + rope.height * .8 }])
      await page.waitForFunction(() => +document.querySelector('#tiller').value < 0 &&
        +document.querySelector('#sheet').value < 30)
      const hauled=await ui('sheet').inputValue()
      if(width===1194)await capture('mandos')
      await touch('touchEnd', [])
      assert.equal(await ui('sheet').inputValue(),hauled,'Debe conservar el trimado al soltar')
      await page.waitForFunction(() => document.querySelector('#tiller').value === '0')
    } else {
      // Short landscape screens expose the accessible range controls.
      await ui('sheet').press('ArrowLeft')
      assert.equal(await ui('sheet').inputValue(), '32')
    }

    await ui('skipper').click()
    await ui('open-drills').click()
    await ui('tack').click()
    await page.waitForFunction(() => document.querySelector('#goal').textContent.includes('Caña'))
    assert.equal(await ui('sheet').inputValue(), '33')
    assert.equal(await ui('wind').inputValue(), '12')
    assert.equal(await ui('view').textContent(), 'Exterior')
    assert.equal(await ui('pause').textContent(), 'Pausa')
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => {
      return Number(document.querySelector('#course .digits').textContent)>285
    })
    await page.keyboard.up('ArrowLeft')
    assert.equal(await ui('tiller').inputValue(), '0')
    await ui('skipper').click()
    await ui('reset').click()
    await page.waitForFunction(() => document.querySelector('#course .digits').textContent==='285' &&
      document.querySelector('#goal').textContent.includes('Caña'))
    await ui('skipper').click()
    await ui('open-drills').click()
    await ui('buoy').click()
    await page.waitForFunction(() => document.querySelector('#goal').textContent.includes('Mejor'))
    assert.deepEqual(errors, [])
    if(!extra&&(width===390||width===1194||width===874||width===1440)){
      // Cold link, independent of the preceding exercise. The default
      // start without a query is exercised at the beginning of this run.
      // Hold the entry module for one screenshot of the real HTML and CSS.
      // This also covers a slow first visit without racing scene startup.
      const gate=Promise.withResolvers()
      await page.route('**/assets/*.js',async route=>{
        await gate.promise
        await route.continue()
      },{times:1})
      try{
        await page.goto('http://127.0.0.1:4173/?vista=lonja',{waitUntil:'commit'})
        await page.waitForFunction(()=>{
          const status=document.getElementById('status')
          return status&&getComputedStyle(document.getElementById('splash')).position==='fixed'&&
            Array.from(document.querySelectorAll('#splash img')).every(i=>i.naturalWidth>0)
        })
        assert.equal(await ui('status').textContent(),'Descargando fardos…')
        assert.equal(await ui('status').isVisible(),true)
        // The entry module is still held: only the first signal flag may fly.
        assert.equal(await page.locator('#hoist .up').count(),1)
        // page.screenshot waits for document.fonts.ready, which depends
        // on the blocked deferred module. Capture the painted frame now.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
        const cdp=await page.context().newCDPSession(page)
        try{
          const {data}=await cdp.send('Page.captureScreenshot',{format:'png'})
          await writeFile('mar-dist-'+width+'x'+height+'-arranque.png',Buffer.from(data,'base64'))
        }finally{await cdp.detach()}
      }finally{gate.resolve()}
      await page.waitForFunction(()=>document.querySelector('#bearing')?.dataset.target==='6'&&
        document.querySelector('#perf')?.dataset.maps?.includes('4-3.webp'))
      assert.equal(await ui('status').textContent(),'')
      assert.equal(await page.locator('#hoist .up').count(),7)
      assert.equal(await ui('place').inputValue(),'1')
      assert.equal(await ui('pause').textContent(),'Seguir')
      assert.equal(await ui('scenic').getAttribute('aria-label'),'Mostrar mandos')
      const press=id=>width<1400?ui(id).tap():ui(id).click()
      const snap=part=>page.screenshot({path:'mar-dist-'+width+'x'+height+'-lonja-'+part+'.png'})
      await snap('vista')
      await press('scenic')
      assert.match(await ui('bearing').textContent(),/0,13 M/)
      assert.equal(await ui('landmark').inputValue(),'6')
      assert.equal(await ui('arc').isVisible(),true)
      await snap('alcance')
      await ui('landmark').selectOption('')
      await page.waitForFunction(()=>document.getElementById('bearing').dataset.target==='')
      assert.doesNotMatch(await ui('bearing').textContent(),/ M/)
      await press('glass')
      await press('pause')
      assert.equal(await ui('pause').textContent(),'Pausa')
      assert.deepEqual(errors,[])
      console.log('Enlace de Cangas en dist',width,height,'· referencia, distancia, mirada libre y vuelta al timón OK')
    }
    console.log(label, backend, 'OK')
  } catch (error) {
    console.error(label, errors, await ui('status').textContent())
    await capture('fallo')
    throw error
  } finally {
    await page.close()
  }
}

try {
  const suite=process.argv[2]??'all'
  assert.ok(['all','mandos','tableta','islas'].includes(suite))
  if(suite==='all'||suite==='tableta')await check(1194, 834)
  if(suite==='all'||suite==='mandos'){
    await check(390, 844)
    await check(1440, 900)
    await check(874, 402, true)
  }
  if(suite==='all'||suite==='islas'){
    await check(1194,834,false,true)
    await check(874,402,true,true)
    await check(1440,900,true,true)
  }
} finally {
  await browser.close()
}
