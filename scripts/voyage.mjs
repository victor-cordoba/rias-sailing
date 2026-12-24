// One Vite scene throughout the run. Pilot, contact, ferry and waves are
// the game's own modules. Time is advanced in 1/60 s steps, drawing samples
// instead of waiting two hours for the simulated trip. No API in dist.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,200))
    if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
  await page.route('**/travesia',route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><body></body>'}))
  await page.goto('http://127.0.0.1:'+(process.env.RIA_DEV_PORT||5173)+'/travesia')
  await page.evaluate(async()=>{
    const [{makeScene},{start,defaults,step,loadRatio},{departure,createGuide,breeze,beyondRodas,beyondFaro},{contact,rande}]=await Promise.all([
      import('/src/scene.ts'),import('/src/sim.ts'),import('/src/guide.ts'),import('/src/navigation.ts')])
    const env=await makeScene()
    const canvas=document.querySelector('canvas')
    canvas.addEventListener('webglcontextlost',()=>console.error('Contexto perdido'))
    const s={...start(),x:departure.x,z:departure.z},c={...defaults(),...breeze}
    let pilot=createGuide(),west=false,returning=false
    let tick=0,distance=0,first=true,byRafts=false,approached=false,under=false
    const disc=env.obstacles.at(-1)
    env.change('noon')
    // Separate sight study at the actual final pause off Rodas. Look from
    // outside and from the cockpit without advancing the clock or physics.
    window.clothStudy=(deck,cap)=>{
      const before=JSON.stringify(s)
      env.quality(cap)
      env.orient(deck?29:101,deck?34:-8)
      env.draw(s,c.tiller,deck,false,loadRatio(s,c),false)
      if(before!==JSON.stringify(s))throw Error('La cámara alteró la llegada')
      return {time:s.time,from:s.chopFrom,load:loadRatio(s,c),stats:env.stats()}
    }
    // A/B comparison at a fixed instant on the same WebGL 2 canvas.
    // Read pixels immediately, before the drawing buffer is discarded.
    window.ridgeStudy=async()=>{
      const {starts}=await import('/src/navigation.ts')
      const {landmarks}=await import('/src/landmarks.ts')
      const cape='Cantil · Oeste do Lago',lake='Lago dos Nenos · Oeste'
      const gl=canvas.getContext('webgl2')
      if(!gl)throw Error('Falta WebGL 2 para comparar los encuadres')
      const frame=(pose,enabled)=>{
        env.draw(pose,0,false,false,0,true,enabled)
        const bytes=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
        return {bytes,stats:env.stats()}
      }
      const results=[]
      for(const [origin,name,level] of [[cape,'Cantil do Lago',0],[cape,'Cantil do Lago',1.2],
          [cape,'Dique do Lago',0],[lake,'Dique do Lago',0]]){
        const fix=starts.find(p=>p.name===origin)
        if(!fix)throw Error('Falta salida '+origin)
        const pose={...start(),...fix}
        const target=landmarks.find(p=>p.name===name)
        if(!target)throw Error('Falta referencia '+name)
        env.aim(target)
        env.tide.set(level)
        const full=frame(pose,false),clipped=frame(pose,true)
        let changed=0,light=0,dark=255
        for(let i=0;i<full.bytes.length;i+=4){
          light=Math.max(light,full.bytes[i])
          dark=Math.min(dark,full.bytes[i])
          if(full.bytes[i]!==clipped.bytes[i]||full.bytes[i+1]!==clipped.bytes[i+1]||
            full.bytes[i+2]!==clipped.bytes[i+2])changed++
        }
        results.push({origin,name,level,changed,contrast:light-dark,full:full.stats,clipped:clipped.stats})
      }
      return results
    }
    // Inspect both return walls from open water. This is a camera study
    // after the passage, never a change to a departure or the player's track.
    window.marketStudy=async(v,cap)=>{
      const {marketPoint,marketHillside}=await import('/src/cangas.ts')
      const pose={...start(),...marketPoint(134,v)}
      const reason=contact(pose,env.land,env.obstacles)
      if(reason)throw Error('Vista de lonja · '+reason)
      env.change('afternoon')
      env.quality(cap)
      env.tide.set(0)
      env.orient()
      env.aim({name:'Esquina',...marketPoint(35,Math.sign(v)*49),y:6.4})
      env.draw(pose,0,false,false,0,true)
      // The passage ends at Rodas. Let the first frame request Cangas,
      // then wait for the local texture before comparing either corner.
      const since=performance.now()
      while(!env.photos.some(p=>p.image.src.endsWith('/4-3.webp'))){
        if(performance.now()-since>12000)throw Error('Falta la ortofoto de Cangas')
        await new Promise(resolve=>setTimeout(resolve,50))
      }
      env.draw(pose,0,false,false,0,true)
      return {houses:marketHillside(env.land).length,stats:env.stats()}
    }
    // Sample real geometry in the same renderer after all passage checks.
    // This fixture only runs through Vite, without adding controls to dist.
    window.trafficStudy=(across,along,cap=1.5)=>{
      const time=315,sail={...start(),time}
      env.change('noon')
      env.quality(cap)
      env.ferry(time,true,1,true)
      const {x,z,vx,vz}=env.obstacles.at(-2)
      const speed=Math.hypot(vx,vz)
      if(!(speed>0))throw Error('Falta el catamarán')
      sail.x=x+(across*vz+along*vx)/speed
      sail.z=z+(-across*vx+along*vz)/speed
      const reason=contact(sail,env.land,env.nearby(sail))
      if(reason)throw Error('Encuadre del ferri · '+reason)
      env.aim({x,z,y:3.4,name:'Catamarán'})
      env.draw(sail,0,false,false,0,true)
      return {x,z,speed,stats:env.stats()}
    }
    window.railStudy=async(kind,boat,t,cap,light)=>{
      const [{watches,leap},{starts}]=await Promise.all([import('/src/arroaces.ts'),import('/src/navigation.ts')])
      const {x,z}=starts[5],sail={...start(boat),x,z},wind=defaults()
      env.aim()
      env.orient(180)
      env.change(light)
      env.quality(cap)
      env.tide.set(cap===3?.8:0)
      env.ferry(0,true,1,true)
      const pod=watches(env.land,env.obstacles,()=>.37)
      pod.reset(kind)
      let visit
      for(let i=0;i<=Math.round(60*t);i++){
        step(sail,wind,1/60)
        visit=pod.update(sail,true)
      }
      if(visit?.kind!==kind)throw Error('No apareció '+kind)
      env.ferry(sail.time,true,sail.chop,true)
      const jump=leap(sail,visit,0)
      const before=JSON.stringify(sail)
      env.draw(sail,0,true,false,loadRatio(sail,wind),false,true,false,false,visit,true)
      if(before!==JSON.stringify(sail)||jump.depth<=0)throw Error('Posición al saltar')
      return {kind,boat,cap,t,cross:jump.cross,depth:jump.depth,stats:env.stats()}
    }
    window.feederStudy=(cap,level)=>{
      const pose={...start(),x:1187,z:-575,time:34}
      if(contact(pose,env.land,env.nearby(pose)))throw Error('Costado de Guixar obstruido')
      env.change('afternoon')
      env.quality(cap)
      env.tide.set(level)
      env.ferry(pose.time,true,1,true)
      env.aim({name:'Guixar',x:1435.73,z:-502.56,y:9})
      env.draw(pose,0,false,false,0,true)
      return env.stats()
    }
    window.cinemaStudy=(boat,cap,light)=>{
      const pose={...start(boat),time:21.5,heel:13}
      env.ferry(pose.time,true,pose.chop,true)
      env.aim()
      env.change(light)
      env.orient(102,1)
      env.quality(cap)
      env.tide.set(.4)
      const before=JSON.stringify(pose)
      env.draw(pose,0,false,false,loadRatio(pose,defaults()),false,true,true)
      if(JSON.stringify(pose)!==before)throw Error('El reflejo movió el casco')
      return env.stats()
    }
    window.runExpress=async()=>{
      const [{expressView},{race,advance,delivered,points,gates,gateX,pierX,callGaspar,helping}]=await Promise.all([
        import('/src/express-view.ts'),import('/src/express.ts')])
      const view=expressView(env.renderer),frames=new Map(),summary=[]
      for(const jet of [false,true]){
        const state=race(jet)
        state.phase='loading'
        function save(id,when){
          if(when&&!frames.has(id))frames.set(id,{...state})
        }
        for(let i=0;i<6500&&state.phase!=='finish';i++){
          const x=state.gate>gates?pierX:gateX(state.gate)
          advance(state,1/60,(x-state.x)*.12,true)
          if(!jet){
            save('guardia',state.loadTime>1.12)
            save('carga',state.loadTime>4.12)
            save('vuelo',state.shock>0)
            save('fuego',state.lock!==null&&state.shot>.23)
            save('calle',state.distance>2025)
            save('muelle',state.distance>3345)
            save('playa',state.distance>4168)
          }else{
            if(state.spy<0&&state.lock!==null&&!callGaspar(state))throw Error('SOS no disponible')
            save('espia',helping(state)&&state.rescue>.51)
            save('torpedos',helping(state)&&state.rescue>1.29)
            save('rescate',helping(state)&&state.rescue>2.19)
            save('moto',state.distance>1250)
          }
        }
        if(!delivered(state)||!points(state)||state.loaded!==gates)throw Error('Entrega fallida')
        summary.push({jet,time:state.time,hits:state.hits,cargo:state.cargo,score:points(state)})
        for(let i=0;i<67;i++)advance(state,1/60,0,false)
        save(jet?'rechupe':'descarga',true)
      }
      window.arcadeFrame=id=>view.draw(frames.get(id))
      window.endArcade=view.dispose
      return {summary,names:[...frames.keys()]}
    }
    window.sample=()=>{
      let name='',look=0,tilt=0,deck=false
      if(pilot.done&&west){
        const fix={...s}
        pilot=beyondFaro(s)
        returning=true
        Object.assign(c,pilot.tour.wind)
        if(JSON.stringify(fix)!==JSON.stringify(s))throw Error('Reinicio en el faro')
      }else if(pilot.done){
        const fix={...s}
        pilot=beyondRodas(s)
        west=true
        if(JSON.stringify(fix)!==JSON.stringify(s))throw Error('Reinicio en Rodas')
      }
      const leg=pilot.leg
      if(first){
        first=false
        name='san-simon'
        look=218-s.heading+14
      }else{
        for(let i=0;i<9000;i++){
          pilot.steer(s,c,env.nearby(s))
          step(s,c,1/60)
          tick++
          distance+=s.speed/60
          env.ferry(s.time,false)
          const reason=contact(s,env.land,env.nearby(s))
          if(reason||!Number.isFinite(s.x+s.z)||tick>720000)throw Error(reason||'Piloto fuera de tiempo o dominio')
          pilot.check(s)
          const d=Math.hypot(s.x-rande.x,s.z-rande.z)
          if(!byRafts&&d<=1070){
            byRafts=true
            name='bateas'
            look=166-s.heading+14
            break
          }
          if(!approached&&d<=370){
            approached=true
            name='aproximacion'
            look=243-s.heading+14
            tilt=6
            break
          }
          if(!under&&d<=52){
            under=true
            name='cruce'
            deck=true
            look=285-s.heading+5
            tilt=38
            break
          }
          if(leg!==pilot.leg){
            if(returning){
              name=['','retorno','freu-este','carracido','entrada','abrigo'][pilot.leg]
              deck=pilot.leg===2
              look=[0,42,92,323,341,275][pilot.leg]-s.heading+(deck?5:14)
              tilt=[0,10,1,2,1,1][pilot.leg]
            }else if(west){
              name=['','isletas','martino','freu','cantiles','atlantico'][pilot.leg]
              deck=pilot.leg===3
              look=[0,288,196,276,18,57][pilot.leg]-s.heading+(deck?5:14)
              tilt=[0,4,4,1,12,9][pilot.leg]
            }else{
              name=['','vano','salida','vigo','rodas'][pilot.leg]
              look=[0,175,95,176,279][pilot.leg]-s.heading+(pilot.leg===1?5:14)
              deck=pilot.leg===1
              tilt=deck?35:0
            }
            break
          }
          if(tick%9000===0)break
        }
      }
      env.tide.setWind(s.chopFrom)
      env.ferry(s.time,true,s.chop)
      if(contact(s,env.land,env.obstacles))throw Error('Contacto al dibujar')
      env.orient(look,tilt)
      const bearing=env.draw(s,c.tiller,deck,false,loadRatio(s,c),false)
      // Look at tile progression on either side of the channel as well
      // as under the boat. An entirely open tile may have no land mesh.
      const detail=env.detailAt(s.x,s.z)
      const randeStep=env.detailAt(rande.x,rande.z).step
      const vigoStep=env.detailAt(150,-60).step
      return {tick,name,leg:pilot.leg,done:returning&&pilot.done,x:Math.round(s.x),z:Math.round(s.z),
        heading:Math.round(s.heading),bearing:Math.round(bearing),tilt,deck,detail,randeStep,vigoStep,
        ferryX:Math.round(disc.x),miles:distance/1852,woods:env.stands(),backend:env.backend,stats:env.stats()}
    }
  })
  let prev
  const names=[],tiles=new Set(),levels=new Set(),traffic=new Set()
  for(let frame=0;frame<100;frame++){
    const state=await page.evaluate(()=>window.sample())
    if(prev){
      assert.ok(state.tick>prev.tick)
      assert.ok(Math.hypot(state.x-prev.x,state.z-prev.z)<630,'Salto entre muestras')
      assert.ok(state.detail.loaded>=prev.detail.loaded)
    }
    tiles.add(state.detail.tile)
    levels.add(state.randeStep)
    traffic.add(state.ferryX)
    if(state.name||prev?.detail.tile!==state.detail.tile||prev?.randeStep!==state.randeStep||prev?.vigoStep!==state.vigoStep)
      console.log('Muestra',JSON.stringify(state))
    prev=state
    if(state.name){
      if(['vano','rodas'].includes(state.name))assert.ok(state.woods>100,'Falta vegetación en '+state.name)
      if(state.name==='vano')assert.equal(state.randeStep,8,'Falta la malla local en el vano')
      if(state.name==='rodas'){
        assert.equal(state.detail.step,8,'Falta el relieve fino en Rodas')
        assert.ok(state.miles>13&&state.miles<14)
      }
      if(state.name==='vigo'){
        assert.equal(state.woods,0,'No enviar copas de Rodas ni Rande desde Vigo')
        assert.equal(state.vigoStep,8,'Falta la malla local del Náutico')
      }
      names.push(state.name)
      await page.screenshot({path:'mar-paseo-'+state.name+'.png'})
    }
    if(state.done)break
  }
  assert.deepEqual(names,['san-simon','bateas','aproximacion','cruce','vano','salida','vigo','rodas','isletas','martino','freu','cantiles','atlantico','retorno','freu-este','carracido','entrada','abrigo'])
  assert.ok(prev.done&&prev.miles>17.1&&prev.miles<17.3)
  assert.ok(tiles.size>=6&&prev.detail.loaded>=6)
  assert.deepEqual([...levels].sort((a,b)=>a-b),[8,64,128])
  assert.ok(traffic.size>10)
  for(const [view,deck,cap] of [
    ['rodas-ahorro',false,1],['rodas-vela',false,1.5],['panos',true,1.5]
  ]){
    const study=await page.evaluate(([deck,cap])=>window.clothStudy(deck,cap),[deck,cap])
    assert.ok(Math.abs(study.from-192)<.01)
    console.log('Paños en Rodas',view,JSON.stringify(study))
    await page.screenshot({path:'mar-paseo-'+view+'.png'})
  }
  assert.deepEqual(errors,[])
  console.log('Crucero en Chrome',prev.tick,'pasos',prev.miles.toFixed(3),'M',tiles.size,'teselas atravesadas',prev.detail.loaded,'texturas de detalle')
  for(const pair of await page.evaluate(()=>window.ridgeStudy())){
    console.log('Oclusión',JSON.stringify(pair))
    assert.ok(pair.contrast>50,'Lienzo vacío')
    assert.equal(pair.changed,0,'La oclusión cambió píxeles visibles')
    if(pair.name==='Cantil do Lago')assert.ok(parseInt(pair.clipped)<parseInt(pair.full))
  }
  for(const [name,v,cap] of [['norte',-128,1.5],['sur',128,1.5],['sur-ahorro',128,1]]){
    const data=await page.evaluate(([v,cap])=>window.marketStudy(v,cap),[v,cap])
    console.log('Esquina de la lonja',name,JSON.stringify(data))
    assert.ok(data.houses>=10,'Falta el caserío sobre la lonja')
    await page.screenshot({path:'mar-paseo-lonja-'+name+'.png'})
  }
  assert.deepEqual(errors,[])
  for(const [name,cross,along,cap] of [['costado',103,14,1.5],['estelas',-43,-82,1.5],['reflejo',103,14,3]]){
    const info=await page.evaluate(args=>window.trafficStudy(...args),[cross,along,cap])
    console.log('Catamarán',name,JSON.stringify(info))
    await page.screenshot({path:'mar-ferri-'+name+'.png'})
  }
  for(const args of [['arroaces','j80',3.03,1.5,'noon'],['gaspar','j80',3.03,3,'afternoon'],
      ['gaspar','oceanis',8.43,1.5,'noon'],['gaspar','ilca',8.43,3,'sunset']]){
    const view=await page.evaluate(params=>window.railStudy(...params),args)
    console.log('Avistamiento',JSON.stringify(view))
    assert.equal(view.cross,args[2]>8)
    await page.screenshot({path:'mar-proa-'+args[0]+'-'+args[1]+'.png'})
  }
  for(const [cap,level] of [[1.5,0],[3,1.2]]){
    const stats=await page.evaluate(args=>window.feederStudy(...args),[cap,level])
    console.log('Carguero de Guixar',cap,level,stats)
    await page.screenshot({path:'mar-guixar-'+cap+'.png'})
  }
  for(const boat of ['j80','oceanis','ilca'])for(const cap of [1.5,3]){
    const stats=await page.evaluate(args=>window.cinemaStudy(...args),[boat,cap,boat==='oceanis'?'sunset':'afternoon'])
    console.log('Reflejo',boat,cap,stats)
    await page.screenshot({path:'mar-reflejo-'+boat+'-'+cap+'.png'})
  }
  const arcade=await page.evaluate(()=>window.runExpress())
  assert.equal(arcade.names.length,13)
  console.log('Fariña Express · dos entregas',JSON.stringify(arcade.summary))
  for(const name of arcade.names){
    await page.evaluate(id=>window.arcadeFrame(id),name)
    await page.screenshot({path:'mar-augacero-'+name+'.png'})
  }
  await page.evaluate(()=>window.endArcade())
  assert.deepEqual(errors,[])
  await page.close()
  await tourWithTouch(browser)
}finally{await browser.close()}

// Complement sampled Vite frames with actual touch events in the built app.
// Use a small drawing buffer on SwiftShader, the normal 60 Hz time step and
// the fastest player-selectable rate. Do not mock the clock or any waypoint.
async function tourWithTouch(browser){
  const page=await browser.newPage({viewport:{width:736,height:414},hasTouch:true,deviceScaleFactor:.6})
  page.setDefaultTimeout(90000)
  const ui=id=>page.locator('#'+id)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
  async function wait(value){
    await page.waitForFunction(text=>{
      const goal=document.getElementById('goal')?.textContent||''
      return goal.includes(text)||/Colisión|Encallado|Varada|Abordaje|Límite/.test(goal)
    },value,{timeout:660000})
    const goal=await ui('goal').textContent()
    assert.ok(goal.includes(value),goal)
    console.log('Paseo táctil',goal,await ui('hud').textContent())
  }
  async function fast(){
    assert.equal(await ui('rate').textContent(),'×32')
    await ui('rate').tap()
    await ui('rate').tap()
    assert.equal(await ui('rate').textContent(),'×128')
  }
  async function shot(name){
    await page.screenshot({path:'mar-paseo-'+name+'.png',scale:'css'})
  }
  try{
    await page.goto('http://127.0.0.1:4173/?barco=j80')
    await wait('Salida · Vigo')
    await page.locator('summary').tap()
    await ui('departure').tap()
    await ui('passage').tap()
    await wait('Vano de Rande')
    await fast()
    await wait('Llegada · Rodas')
    assert.equal(await ui('pause').textContent(),'Seguir')
    assert.equal(await ui('atlantic').textContent(),'Continuar al faro')
    await shot('escala')
    await page.locator('summary').tap()
    await ui('departure').tap()
    await ui('atlantic').tap()
    await wait('Sur de Rodas')
    assert.equal(await ui('place').inputValue(),'3')
    assert.equal(await ui('pause').textContent(),'Pausa')
    await fast()
    await wait('Llegada · Faro')
    assert.equal(await ui('pause').textContent(),'Seguir')
    await ui('location').tap()
    await shot('derrota')
    await ui('chart-close').tap()
    assert.match(await ui('homeward').textContent(),/Volver a Rodas/)
    await page.locator('summary').tap()
    await ui('departure').tap()
    await ui('homeward').tap()
    await wait('Costa de granito')
    assert.equal(await ui('place').inputValue(),'6')
    assert.equal(await ui('wind-from').inputValue(),'192')
    await fast()
    await wait('Llegada · Rodas')
    assert.equal(await ui('pause').textContent(),'Seguir')
    assert.match(await ui('atlantic').textContent(),/Continuar al faro/)
    assert.match(await ui('to-vigo').textContent(),/Volver a Vigo/)
    await shot('vuelta')
    await ui('location').tap()
    await shot('derrota-completa')
    await ui('chart-close').tap()
    await ui('skipper').tap()
    await ui('reset').tap()
    await wait('Costa de granito')
    assert.equal(await ui('place').inputValue(),'6')
    await ui('take').tap()
    await wait('Salida · Atlántico')
    await page.locator('summary').tap()
    await ui('departure').tap()
    await ui('to-vigo').tap()
    await wait('Náutico de Vigo · 1/1')
    assert.equal(await ui('wind-from').inputValue(),'165')
    assert.equal(await ui('place').inputValue(),'3')
    await ui('take').tap()
    await wait('Salida · Cíes · Rodas')
    assert.deepEqual(errors,[])
    console.log('Rodas en dist · llegada, continuación, faro, regreso, reinicio del tramo y caña OK')
  }catch(error){
    console.error('Continuación',errors,await ui('goal').textContent())
    await shot('fallo')
    throw error
  }finally{await page.close()}
}
