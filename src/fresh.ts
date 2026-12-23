// Una portada guardada por el navegador puede pedir los módulos de otra versión.
export const entryOf=(html:string)=>/\bassets\/index-[\w-]+\.js\b/.exec(html)?.[0]

export function outdated(running:string|undefined,html:string){
  const latest=entryOf(html)
  return running&&latest&&latest!==running?latest:undefined
}

// Solo recarga con la portada en pantalla y una vez por versión.
export async function freshStart(){
  const running=entryOf(document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src??'')
  if(!running)return
  try{
    const page=await fetch(location.pathname,{cache:'reload'})
    if(!page.ok)return
    const latest=outdated(running,await page.text())
    if(!latest||document.getElementById('splash')?.hidden)return
    if(sessionStorage.getItem('ria-version')===latest)return
    sessionStorage.setItem('ria-version',latest)
    location.reload()
  }catch{}
}
