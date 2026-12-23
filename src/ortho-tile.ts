import {stamped} from './assets.ts'
import type {Texture} from 'three/webgpu'

// Preserve the exact PNOA pixels across CDNs that re-encode .jpg responses.
// Only the transport suffix changes. The payload is still a normal JPEG.
const jpegTiles=new Set(['3-4','4-4','4-5'])

export function tileName(id:string){
  return id+(jpegTiles.has(id)?'.bin':'.webp')
}

type Loader={loadAsync:(url:string)=>Promise<Texture>}

export async function loadOrtho(loader:Loader,id:string){
  const url='./geodata/'+tileName(id)
  if(!jpegTiles.has(id))return loader.loadAsync(url)

  const response=await fetch(stamped(url))
  if(!response.ok)throw Error('HTTP '+response.status+' en '+url)
  const bytes=new Uint8Array(await response.arrayBuffer())
  if(bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)
    throw Error('Ortofoto incompleta en '+url)
  // Retain the decoded image for the chart. Release its temporary URL even
  // if decoding fails. No data URI or base64 copy in memory or in the HUD.
  const src=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))
  try{
    return await loader.loadAsync(src)
  }finally{
    URL.revokeObjectURL(src)
  }
}
