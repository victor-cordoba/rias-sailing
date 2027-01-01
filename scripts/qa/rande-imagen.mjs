// The HUD can draw successfully while Chromium presents an empty compositor
// layer for the WebGPU canvas. Measure the displayed pixels, not the DOM.
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function inspectFrame(page,bytes,whole=false){
  return page.evaluate(async ({encoded,whole})=>{
    const source=Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))
    const frame=await createImageBitmap(new Blob([source],{type:'image/jpeg'}))
    const canvas=document.createElement('canvas')
    canvas.width=64
    canvas.height=30
    const g=canvas.getContext('2d',{willReadFrequently:true})
    // A submerged close-up can fill the central strip with the smooth
    // underside of a single wave. For that HUD-free shot take the whole frame.
    if(whole)g.drawImage(frame,0,0,64,30)
    else g.drawImage(frame,frame.width*.27,frame.height*.315,frame.width*.45,frame.height*.32,0,0,64,30)
    frame.close()
    const pixels=g.getImageData(0,0,64,30).data
    let n=0,sum=0,sq=0
    const colours=new Set()
    for(let i=0;i<pixels.length;i+=4){
      const y=pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722
      colours.add(((pixels[i]>>3)<<10)|((pixels[i+1]>>3)<<5)|(pixels[i+2]>>3))
      sum+=y
      sq+=y*y
      n++
    }
    return {colours:colours.size,contrast:+Math.sqrt(Math.max(0,sq/n-(sum/n)**2)).toFixed(2)}
  },{encoded:bytes.toString('base64'),whole})
}
// On the headless Vulkan/SwiftShader combination a compositor screenshot
// can lose only the canvas. Read it before presentation, keeping this check
// separate from the real WebGL 2 screenshot with the touch controls.
export async function rendered(page,path,url,whole=false){
  const bytes=Buffer.from(url.split(',')[1],'base64')
  const {colours,contrast}=await inspectFrame(page,bytes,whole)
  console.log(path,'lienzo 3D sin mandos',colours,contrast)
  await writeFile(path,bytes)
  assert.ok(colours>=12&&contrast>3,'Lienzo sin escena en '+path)
}
export async function photograph(page,path){
  if(process.env.WEBGPU==='1'){
    const url=await page.evaluate(async()=>{
      // Also invalidate a paused frame. The game's normal RAF is already
      // scheduled and runs before this callback.
      window.dispatchEvent(new Event('resize'))
      await new Promise(done=>requestAnimationFrame(done))
      return document.querySelector('body>canvas').toDataURL('image/jpeg',.94)
    })
    return rendered(page,path,url)
  }
  // A new deck, a changed sky or GPU warm-up can take several frames.
  for(let attempt=0;attempt<4;attempt++){
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const bytes=await page.screenshot({type:'jpeg',quality:94,timeout:90000})
    const {colours,contrast}=await inspectFrame(page,bytes)
    console.log(path,'colores',colours,'contraste',contrast)
    if(colours>=12&&contrast>3){
      await writeFile(path,bytes)
      return
    }
    if(!attempt)await writeFile(path.replace(/\.jpg$/,'-vacia.jpg'),bytes)
  }
  assert.fail('No se ve la escena de Rande en '+path)
}
