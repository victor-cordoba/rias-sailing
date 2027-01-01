// Executed in the browser after the navigation. Asking for a mesh from
// the test would conceal a missing request in the game, so observe the
// downloads before reading the corresponding cache. One check per pose.
export async function prepareSkipperCheck(){
  performance.setResourceTimingBufferSize(10000)
  const [{bodyFor,bodyPending},{fingersFor},{gasparFor,gasparPending}]=await Promise.all([
    import('/src/crew-body.ts'),import('/src/crew-fingers.ts'),import('/src/gaspar-crew.ts')])
  const arrived=new Set()
  function fingers(id){
    if(!arrived.has(id)){
      const path='/tripulacion/'+id+'-dedos.bin'
      if(!performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname.endsWith(path)))return false
      arrived.add(id)
    }
    return !!fingersFor(id)
  }
  window.skipperFrame=(scene,id,boat,onboard)=>{
    if(id==='gaspar')return {ready:!gasparPending()&&!!gasparFor()}
    if(bodyPending(id)||!bodyFor(id))return {ready:false}
    if(boat!=='oceanis')return {ready:boat!=='j80'||fingers(id)}
    let standing=0,wheel=0
    scene.traverseVisible(m=>{
      if(!m.isSkinnedMesh||!m.material.visible)return
      const n=Math.min(m.geometry.index?.count??0,m.geometry.drawRange.count)
      if(m.name==='De pie · '+id&&m.layers.isEnabled(onboard?7:0))standing=n
      if(m.name==='A la rueda'&&m.layers.isEnabled(0))wheel=n
    })
    const hands=fingers(id)
    return {ready:!!standing&&hands&&(onboard?wheel>0:wheel===0),hands,standing,wheel}
  }
  // Updating once starts the body. A later update requests the standing
  // pose. Run the same clock tick again after downloads, without drawing
  // the empty scene repeatedly or advancing the physics in the meantime.
  window.waitForSkipper=async (renderer,redraw,read)=>{
    const render=renderer.render,start=performance.now()
    try{
      renderer.render=()=>{}
      let state
      do{
        await new Promise(resolve=>requestAnimationFrame(resolve))
        redraw()
        state=read()
        if(state.ready)return state
      }while(performance.now()-start<60000)
      throw Error('El tripulante no está en posición '+JSON.stringify(state))
    }finally{renderer.render=render}
  }
}
