// Read-only check of the native Hostinger PR preview. The GitHub token
// belongs to gh alone. No credentials, redirects or script execution here.
import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function previewOrigin(comments,sha){
  if(!/^[a-f0-9]{40}$/.test(sha))return
  for(const comment of comments){
    if(comment.user?.login!=='hostinger[bot]'||comment.user?.type!=='Bot'||
      comment.user?.id!==239733708||!comment.body?.startsWith('<!-- hostinger-pr-preview -->'))continue
    for(const line of comment.body.split('\n')){
      const row=/^\| \[[^\]]+\]\((https:\/\/[a-z0-9-]+\.hostingersite\.com)\/?\) \| `([a-f0-9]{7,40})` \|/.exec(line)
      if(row&&sha.startsWith(row[2]))return row[1]
    }
  }
}

// Distinguish the live site from a PR preview. The byte-for-byte check
// stays in hostinger.yml after merge. A missed snapshot never blocks QA.
async function liveVersion(){
  const origin='https://sailing.victorcordoba.com'
  // The ordinary address is what players see. Keep the extra query
  // separate in the logs so it cannot mask a stale canonical document.
  const token=String(process.env.PR_SHA||'').slice(0,12)
  for(const suffix of ['',...(/^[a-f0-9]{12}$/.test(token)?['?verify='+token]:[])]){
    const title=suffix?'Con parámetro de diagnóstico':'Producción antes de integrar'
    try{
      const options={redirect:'error',signal:AbortSignal.timeout(8000)}
      const [meta,home]=await Promise.all([fetch(origin+'/version.json'+suffix,options),fetch(origin+'/'+suffix,options)])
      if(!meta.ok||!home.ok)throw Error()
      const {version,build}=await meta.json()
      if(typeof version!=='string'||typeof build!=='string'||
        !/^\d+\.\d+\.\d+$/.test(version)||!/^[a-f0-9]{12}$/.test(build))throw Error()
      const html=await home.text()
      const entry=/\bsrc=["'](?:\.?\/)?assets\/(index-[\w-]+\.js)["']/.exec(html)?.[1]
      console.log(title,version,build,entry||'Sin módulo de entrada reconocido')
      for(const [name,request] of [['Portada',home],['Versión',meta]]){
        const flags=['age','last-modified','cache-control','x-hcdn-cache-status']
          .map(key=>[key,request.headers.get(key)]).filter(([,v])=>v)
        console.log(name,JSON.stringify(flags).slice(0,350))
      }
    }catch{
      console.log(title,'sin confirmar durante esta prueba')
    }
  }
}

async function verify(){
  await liveVersion()
  let input=''
  for await(const block of process.stdin)input+=block
  const origin=previewOrigin(JSON.parse(input),process.env.PR_SHA)
  if(!origin){
    console.log('Vista de la PR sin confirmar para este SHA')
    return
  }
  // Compare original bytes including the boot modules. The full geography
  // inventory is checked independently against the canonical production URL.
  const assets=(await readdir('dist/assets')).filter(name=>/^[\w.-]+\.(?:js|css)$/.test(name))
  if(!assets.some(name=>name.endsWith('.js')))throw Error('Falta el módulo de entrada')
  for(const file of ['version.json','index.html',...assets.map(name=>'assets/'+name)]){
    const response=await fetch(origin+'/'+(file==='index.html'?'':file),{
      redirect:'error',signal:AbortSignal.timeout(12000)
    })
    if(response.status!==200)throw Error(file+' · HTTP '+response.status)
    const local=await readFile('dist/'+file)
    if(!local.equals(Buffer.from(await response.arrayBuffer())))throw Error(file+' no coincide con dist')
  }
  const {version,build}=JSON.parse(await readFile('dist/version.json','utf8'))
  console.log('Vista HTTPS verificada',origin,version,build,'portada y recursos JS/CSS',assets.length)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await verify()
