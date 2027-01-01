// Node no tiene la URL base de la página. Resolver solo las peticiones
// relativas de edificios que dispara el puerto en esta prueba de travesía.
// Todas las demás, incluidas las de otros servicios, conservan su transporte.
import assert from 'node:assert/strict'
import {readHomes} from '../../src/homes.ts'

export function localHarbour(port,tiles,read){
  const files=new Map(tiles.map(key=>['./geodata/casas-'+key+'.bin',key]))
  const requests=new Map(),materialised=new Set()
  function update(...args){
    const native=globalThis.fetch
    globalThis.fetch=(url,options)=>{
      const key=files.get(url)
      if(!key)return native(url,options)
      const data=read(url.slice('./geodata/'.length))
      requests.set(key,data)
      return data.then(buffer=>{
        const response=new Response(buffer)
        const bytes=response.arrayBuffer.bind(response)
        response.arrayBuffer=async()=>{
          const value=await bytes()
          materialised.add(key)
          return value
        }
        return response
      })
    }
    try{return port.update(...args)}
    finally{globalThis.fetch=native}
  }
  async function checkHomes(){
    let buildings=0
    for(const [key,pending] of requests){
      const rows=readHomes(await pending,key)
      buildings+=rows.length
    }
    await new Promise(done=>setImmediate(done))
    assert.deepEqual(materialised,new Set(requests.keys()),'El puerto no leyó todas las teselas')
    return {tiles:requests.size,buildings}
  }
  return {...port,update,checkHomes}
}
