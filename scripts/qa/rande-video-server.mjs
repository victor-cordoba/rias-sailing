import {createServer as httpServer} from 'node:http'
import {resolve} from 'node:path'
import {createServer} from 'vite'

// En Vite port:0 puede acabar en el puerto de desarrollo. Que el sistema
// elija un puerto local libre sin vigilar el árbol mientras dure la toma.
export async function localServer(cache){
  const vite=await createServer({root:resolve(process.env.RANDE_ROOT||process.cwd()),
    configFile:false,cacheDir:'node_modules/.vite-rande-'+cache,
    server:{middlewareMode:true,hmr:false,ws:false,watch:null}})
  const server=httpServer(vite.middlewares)
  const close=async()=>{
    server.closeAllConnections()
    await new Promise(done=>server.close(done))
    await vite.close()
  }
  try{
    await new Promise((ready,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ready))
    return {url:'http://127.0.0.1:'+server.address().port+'/',close}
  }catch(error){await close();throw error}
}
