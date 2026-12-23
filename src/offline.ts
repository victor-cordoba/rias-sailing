import {entryOf} from './fresh.ts'

// Copia completa del juego en el dispositivo, solo si quien juega la pide. Cada
// versión va en su propia caché y la portada se guarda la última: así nunca
// queda a medias ni mezcla archivos de dos versiones.
export type Pack={id:string,bytes:number,files:string[]}
export const shelf=(id:string)=>'ria-copia-'+id
export const ours=(name:string)=>/^ria-copia-\w+$/.test(name)
/** El contenido de estas direcciones no cambia: se aprovechan de otra copia. */
export const settled=(file:string)=>/^assets\/[^/]+-[\w-]{8}\.\w+$/.test(file)||/\?v=\w+$/.test(file)

export function validPack(data:unknown):data is Pack{
  const p=data as Pack
  return !!p&&/^\w+$/.test(p.id)&&p.bytes>0&&Array.isArray(p.files)&&p.files.length>0&&
    p.files.every(f=>typeof f==='string'&&!/^[/.]|:|\.\./.test(f))
}
export type Shelves=Pick<CacheStorage,'open'|'keys'|'delete'>

export async function complete(store:Shelves){
  for(const name of (await store.keys()).filter(ours).reverse())
    if(await (await store.open(name)).match('./'))return name
}
export async function download(pack:Pack,store:Shelves,get:typeof fetch,tell:(share:number)=>void=()=>{}){
  const old=(await store.keys()).filter(name=>ours(name)&&name!==shelf(pack.id))
  const next=await store.open(shelf(pack.id))
  const queue=[...pack.files]
  let done=0,failed:unknown
  async function worker(){
    for(let file=queue.shift();file&&!failed;file=queue.shift()){
      try{
        const url='./'+file
        let ready=settled(file)&&!!await next.match(url)
        if(!ready&&settled(file))for(const name of old){
          const copy=await (await store.open(name)).match(url)
          if(copy){await next.put(url,copy);ready=true;break}
        }
        if(!ready){
          const answer=await get(url,{cache:settled(file)?'default':'reload'})
          if(!answer.ok)throw new Error(answer.status+' '+file)
          await next.put(url,answer)
        }
        tell(++done/(pack.files.length+1))
      }catch(error){failed=error}
    }
  }
  await Promise.all([1,2,3,4].map(worker))
  if(failed)throw failed
  const page=await get('./',{cache:'reload'})
  const html=page.ok?await page.clone().text():''
  // Publicaron otra versión durante la descarga. Se intenta la próxima vez.
  if(!pack.files.includes(entryOf(html)??''))throw new Error('Otra versión')
  await next.put('./',new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}}))
  for(const name of old)await store.delete(name)
  tell(1)
}

export function offlineCopy(button:HTMLButtonElement,note:HTMLElement){
  const able=!!import.meta.env?.PROD&&'serviceWorker' in navigator&&'caches' in window&&window.isSecureContext
  if(!able){
    button.hidden=true
    note.textContent='Este navegador no puede guardar el juego'
    return
  }
  let busy=false,saved=false
  const show=(text:string)=>{note.textContent=text}
  function label(){
    button.disabled=busy
    button.textContent=saved?'Borrar la copia guardada':'Guardar para jugar sin red'
  }
  const look=async()=>{
    const answer=await fetch('./sin-red.json',{cache:'no-store'})
    const pack:unknown=answer.ok?await answer.json():undefined
    if(!validPack(pack))throw new Error('Lista no válida')
    return pack
  }
  async function save(quiet=false){
    busy=true
    label()
    try{
      const pack=await look()
      if(await complete(caches)!==shelf(pack.id)){
        const size=Math.round(pack.bytes/1e6)+' MB'
        await download(pack,caches,fetch.bind(window),share=>{
          show((quiet?'Actualizando la copia · ':'Guardando · ')+Math.floor(share*100)+' % de '+size)
        })
      }
      await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
      void navigator.storage?.persist?.()
      saved=true
      show('Guardado. Ya puedes jugar sin red')
    }catch{
      saved=!!await complete(caches).catch(()=>undefined)
      show(saved?'Copia guardada. Se actualizará cuando haya buena conexión':'No se ha podido guardar. Prueba con mejor conexión')
    }
    busy=false
    label()
  }
  async function drop(){
    busy=true
    label()
    for(const name of (await caches.keys()).filter(ours))await caches.delete(name)
    const scope=new URL('./',location.href).href
    for(const worker of await navigator.serviceWorker.getRegistrations())if(worker.scope===scope)await worker.unregister()
    saved=busy=false
    show('Copia borrada')
    label()
  }
  button.onclick=()=>{void (saved?drop():save())}
  label()
  void complete(caches).then(name=>{
    if(!name||busy)return
    saved=true
    label()
    show('Guardado. Ya puedes jugar sin red')
    // Al ritmo del juego: la copia se pone al día cuando ya ha arrancado.
    setTimeout(()=>{if(saved&&!busy&&navigator.onLine)void save(true)},20000)
  }).catch(()=>{})
}
