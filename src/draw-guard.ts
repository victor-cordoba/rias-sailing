import type {WebGPURenderer} from 'three/webgpu'

// Con WebGPU, un solo objeto mal preparado anula el fotograma entero: la imagen
// se queda quieta aunque el juego siga. Aquí ese objeto se deja sin pintar.
type Pipeline=object
type Descriptor={label?:string}
export type Device={
  createRenderPipeline(d:Descriptor):Pipeline
  createRenderPipelineAsync(d:Descriptor):Promise<Pipeline>
  pushErrorScope(filter:'validation'):void
  popErrorScope():Promise<{message:string}|null>
}
type Item={pipeline:object}
export type Backend={
  device:Device
  get(key:object):{pipeline?:Pipeline}
  draw(item:Item,info:unknown):void
}

export function guardBackend(backend:Backend,report:(message:string)=>void){
  const {device}=backend,broken=new WeakSet<Pipeline>()
  const create=device.createRenderPipeline.bind(device),later=device.createRenderPipelineAsync.bind(device)
  const reject=(pipeline:Pipeline,label='',reason:unknown)=>{
    broken.add(pipeline)
    report('Objeto sin pintar · '+label+' · '+(reason instanceof Error?reason.message:String(reason)))
  }
  device.createRenderPipeline=d=>{
    device.pushErrorScope('validation')
    const pipeline=create(d)
    device.popErrorScope().then(e=>{if(e)reject(pipeline,d.label,e.message)}).catch(()=>{})
    return pipeline
  }
  // Three espera siempre a esta promesa: si falla, su preparación no acabaría nunca.
  device.createRenderPipelineAsync=d=>later(d).catch(e=>{
    const pipeline={}
    reject(pipeline,d.label,e)
    return pipeline
  })
  const draw=backend.draw.bind(backend)
  backend.draw=(item,info)=>{
    const {pipeline}=backend.get(item.pipeline)
    // Sin preparar todavía, o rechazado por la tarjeta gráfica.
    if(!pipeline||broken.has(pipeline))return
    try{draw(item,info)}catch(e){report('Objeto sin pintar · '+(e instanceof Error?e.message:String(e)))}
  }
}

// Cuenta solo los fallos seguidos. Uno suelto no merece reiniciar nada.
export function streak(limit:number,gap=400){
  let count=0,last=-Infinity
  return (now:number)=>{
    if(now-last<4)return false
    count=now-last<gap?count+1:1
    last=now
    return count===limit
  }
}

const key='ria-motor'
export function wantsWebGL(search=location.search){
  if(new URLSearchParams(search).get('motor')==='webgl')return true
  try{return sessionStorage.getItem(key)==='webgl'}catch{return false}
}

// Último recurso: si la imagen no se recupera, vuelve a abrir con WebGL.
function reopen(){
  try{
    if(sessionStorage.getItem(key)==='webgl')return
    sessionStorage.setItem(key,'webgl')
  }catch{return}
  location.reload()
}

export function guardRenderer(renderer:WebGPURenderer,redraw:()=>void){
  const seen=new Set<string>()
  const report=(message:string)=>{
    redraw()
    if(seen.has(message)||seen.size>=20)return
    seen.add(message)
    console.error(message)
  }
  if(!('isWebGPUBackend' in renderer.backend))return
  const backend=renderer.backend as unknown as Backend
  guardBackend(backend,report)
  const stuck=streak(90)
  ;(backend.device as unknown as EventTarget).addEventListener('uncapturederror',()=>{
    if(stuck(performance.now()))reopen()
  })
  const lost=renderer.onDeviceLost
  renderer.onDeviceLost=info=>{
    lost.call(renderer,info)
    if((info as {reason?:string|null}).reason!=='destroyed')reopen()
  }
}
