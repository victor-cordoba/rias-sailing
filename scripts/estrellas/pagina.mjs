// What the simulated student and the recorder of the star lessons share: a
// phone-sized page whose clock is stepped from outside, a projection of its
// own to know where a star falls, and a finger that drags and steers.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {starAt} from '../../src/firmament.ts'
const rad=Math.PI/180
export async function openPage({width,height,gpu=false,dpr=1,step=250}){
  const hand={drags:0}
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/opt/pw-browsers/chromium',
    args:gpu?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
      '--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface']:
      ['--enable-unsafe-swiftshader','--disable-webgpu','--use-angle=swiftshader']})
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:dpr})
  page.setDefaultTimeout(240000)
  await page.addInitScript(()=>{
    const real=window.requestAnimationFrame.bind(window)
    // Three keeps a loop of its own beside the game's: both have to be stepped,
    // or the light of the night never reaches the materials.
    let held=[],clock=0
    window.requestAnimationFrame=cb=>{
      if(!window.stepped)return real(now=>{clock=now;cb(now)})
      held.push(cb)
      return 0
    }
    // With `blind` the frame runs whole but nothing is rasterised: long
    // stretches at the helm need the physics, not the picture.
    for(const [type,calls] of [['WebGL2RenderingContext',['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']],
      ['GPURenderPassEncoder',['draw','drawIndexed']]])for(const call of calls){
      const proto=window[type]?.prototype,draw=proto?.[call]
      if(draw)proto[call]=function(...a){if(!window.blind)return draw.apply(this,a)}
    }
    window.tick=ms=>{
      const due=held
      held=[]
      clock+=ms
      for(const cb of due)cb(clock)
    }
  })
  const run=async ms=>{for(let i=0;i<ms/step;i++)await page.evaluate(ms=>window.tick(ms),step)}
  const eye=async()=>{
    const [az,alt,fov,utc,heading]=(await page.$eval('#star-stage',s=>s.dataset.eye)).split(' ').map(Number)
    return {az,alt,fov,utc,heading}
  }
  /** Its own projection: where a direction falls on the screen. */
  const project=(e,v)=>{
    const a=e.az*rad,b=e.alt*rad
    const f=[Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)],r=[Math.cos(a),0,Math.sin(a)]
    const u=[-Math.sin(a)*Math.sin(b),Math.cos(b),Math.cos(a)*Math.sin(b)]
    const dot=w=>v.x*w[0]+v.y*w[1]+v.z*w[2],z=dot(f),k=height/2/Math.tan(e.fov*rad/2)
    return z>.05?{x:width/2+dot(r)/z*k,y:height/2-dot(u)/z*k}:{x:dot(r)>0?1e4:-1e4,y:height/2}
  }
  const box=sel=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {y:r.y,b:r.bottom}})
  /** Brings a star between the header and the card, as a finger would. */
  async function find(id){
    for(let i=0;i<14;i++){
      const e=await eye(),p=project(e,starAt(id,e.utc)),low=(await box('#star-card')).y-24,high=(await box('#star-stage>header')).b+16
      if(p.x>24&&p.x<width-24&&p.y>high&&p.y<low)return p
      hand.drags++
      const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
      const dx=clamp(width/2-p.x,120),dy=clamp((high+low)/2-p.y,110),cx=width/2,cy=(high+low)/2
      await page.mouse.move(cx-dx/2,cy-dy/2)
      await page.mouse.down()
      for(let k=1;k<=4;k++)await page.mouse.move(cx-dx/2+dx*k/4,cy-dy/2+dy*k/4)
      await page.mouse.up()
      // One frame to turn the eye and another to see it drawn.
      await run(step*2)
    }
    assert.fail('No se puede llevar '+id+' a la vista')
  }
  const phase=()=>page.$eval('#star-stage',s=>s.dataset.phase)
  const signed=a=>((a+180)%360+360)%360-180
  let down
  /** Holds one of the two buttons of the helm, or neither. */
  async function press(way){
    if(way===down)return
    if(down)await page.dispatchEvent(`#star-helm [data-turn="${down}"]`,'pointerup',{pointerId:1})
    down=way
    if(way)await page.evaluate(w=>{
      const b=document.querySelector(`#star-helm [data-turn="${w}"]`)
      b.setPointerCapture=()=>{}
      b.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,bubbles:true}))
    },way)
  }
  /** Degrees to turn to obey the order on the card, to starboard positive. */
  async function asked(){
    const e=await eye(),now=await phase()
    if(now==='sigue')return signed(starAt(await page.$eval('#star-stage',s=>s.dataset.star),e.utc).azimuth-e.heading)
    if(now!=='rumbo'&&now!=='comprueba')return 0
    const text=await page.textContent('#star-card .star-ask')
    const side=['por la proa','por la amura de estribor','por el través de estribor','por la aleta de estribor','por la popa','por la aleta de babor','por el través de babor','por la amura de babor'].findIndex(x=>text.includes(x))
    assert.ok(side>=0,text)
    return signed(starAt('polar',e.utc).azimuth-e.heading-side*45)
  }
  let before
  /** One look at the sky and one decision at the helm, `lapse` seconds on. */
  async function mind(lapse){
    const {heading}=await eye(),turning=before===undefined?0:signed(heading-before)/lapse,push=await asked()-turning*.8
    before=heading
    await press(Math.abs(push)<2.5?undefined:Math.sign(push))
  }
  const forget=()=>{before=undefined}
  return {browser,page,run,eye,project,box,find,phase,press,mind,forget,signed,hand}
}
