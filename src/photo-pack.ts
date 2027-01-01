// Photographs four times lighter on the graphics card. The files do not
// change: a worker turns each picture into the blocks an iPhone reads
// (astc.ts) before its first upload. Cards that do not know the format, and
// pictures with holes, keep their four bytes for each pixel.
import * as T from 'three/webgpu'
import type {Level} from './astc.ts'

type Picture=HTMLImageElement|ImageBitmap
/** A picture ready for the card: with its blocks, or as it was decoded. */
export type Sheet={picture:Picture,levels?:Level[]}
type Way={colour?:boolean,flip?:boolean}

let answer=(_:boolean)=>{}
const able=new Promise<boolean>(done=>{answer=done})
/** Called once, when the renderer knows its card. */
export function photosFor(renderer:T.WebGPURenderer){
  const tools=typeof Worker!=='undefined'&&typeof createImageBitmap!=='undefined'&&typeof OffscreenCanvas!=='undefined'
  answer(tools&&new URLSearchParams(location.search).get('texturas')!=='enteras'&&Boolean(renderer.hasFeature('texture-compression-astc')))
}

const hands:Worker[]=[],waiting=new Map<number,(levels?:Level[])=>void>()
let next=0,broken=false
function giveUp(){
  broken=true
  for(const done of waiting.values())done()
  waiting.clear()
}
function hand(k:number){
  if(!hands[k]){
    const worker=hands[k]=new Worker(new URL('./photo-pack.worker.ts',import.meta.url),{type:'module'})
    worker.onmessage=({data:{id,levels}}:MessageEvent<{id:number,levels?:Level[]}>)=>{
      waiting.get(id)?.(levels)
      waiting.delete(id)
    }
    worker.onerror=giveUp
  }
  return hands[k]
}

export async function packed(picture:Picture,{colour=true,flip=true}:Way={}):Promise<Sheet>{
  // Under a quarter of a megabyte it is not worth the trip.
  if(!await able||broken||picture.width*picture.height<65536)return {picture}
  try{
    const bitmap=await createImageBitmap(picture),id=next++
    const levels=await new Promise<Level[]|undefined>(done=>{
      const late=setTimeout(giveUp,20000)
      waiting.set(id,found=>{clearTimeout(late);done(found)})
      hand(id%2).postMessage({id,bitmap,colour,flip},[bitmap])
    })
    return {picture,levels}
  }catch{return {picture}}
}

const sheets=new WeakMap<T.Texture,Sheet>()
/** What a texture shows. The chart draws the same picture. */
export const sheetOf=(map:T.Texture):Sheet=>sheets.get(map)??{picture:map.image as HTMLImageElement}
/** Whether a texture already on the card can take a sheet: its format is fixed
 *  there, and the worker may have given up since it was painted. */
export const takes=(map:T.Texture,{levels}:Sheet)=>(map as {isCompressedTexture?:boolean}).isCompressedTexture===true===!!levels
/** Puts a sheet on a texture. Once on the card, only another of its size. */
export function show(map:T.Texture,sheet:Sheet){
  const {picture,levels}=sheet
  sheets.set(map,sheet)
  if(levels){
    map.source=new T.Source({width:levels[0].width,height:levels[0].height})
    Object.assign(map,{isCompressedTexture:true,mipmaps:levels,format:T.RGBA_ASTC_4x4_Format,generateMipmaps:false,flipY:false})
    // Once on the card, the copy of the page is only weight. Nothing may ask
    // for it again: these textures are lent and repainted, never disposed.
    const {source}=map
    map.onUpdate=()=>{
      source.dataReady=false
      for(const level of levels)level.data=new Uint8Array()
    }
  }else{
    // A new texture cloned from a packed one.
    if(!takes(map,sheet))Object.assign(map,{isCompressedTexture:false,mipmaps:[],format:T.RGBAFormat,generateMipmaps:true,flipY:true,onUpdate:null})
    map.source=new T.Source(picture)
  }
  map.needsUpdate=true
  return map
}

export type TilePrint={map:T.Texture,free:boolean}
/** Full-size terrain photographs lent to nearby tiles. A worker can return
 *  a plain image even on an ASTC device. The two formats cannot share storage,
 *  and a clone would inherit the previous map's format and spent mipmaps. */
export function tilePrinter(){
  const pools=new Map<string,TilePrint[]>()
  return (fresh:T.Texture|Sheet)=>{
    const sheet='picture' in fresh?fresh:sheetOf(fresh)
    const {width,height}=sheet.levels?.[0]??sheet.picture
    const key=width+'x'+height+(sheet.levels?'/astc/'+sheet.levels.length:'/rgba')
    let pool=pools.get(key)
    if(!pool)pools.set(key,pool=[])
    const spare=pool.find(p=>p.free)
    if(spare){
      spare.free=false
      show(spare.map,sheet)
      return spare
    }
    // The loader already made a texture for a new tile. On a return visit
    // only the photograph is kept, so start with a clean texture if needed.
    const map='picture' in fresh?show(new T.Texture(),sheet):fresh
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const print={map,free:false}
    pool.push(print)
    return print
  }
}

/** As the loader of three, for opaque photographs. `colour` is false for
 *  slopes and other numbers; `flip` is the flipY the texture will have. */
export class PhotoLoader extends T.TextureLoader{
  way:Way
  constructor(way:Way={}){super();this.way=way}
  override load(url:string,done?:(map:T.Texture)=>void,progress?:(e:ProgressEvent)=>void,fail?:(e:unknown)=>void){
    const map=new T.Texture()
    map.flipY=this.way.flip??true
    const {manager}=this,name='pack:'+url
    new T.ImageLoader(manager).setCrossOrigin(this.crossOrigin).setPath(this.path).load(url,image=>{
      // The scene counts arrivals to know that it must draw again.
      manager.itemStart(name)
      void packed(image,this.way).then(sheet=>{
        show(map,sheet)
        done?.(map)
      }).catch(fail).finally(()=>manager.itemEnd(name))
    },progress,fail)
    return map
  }
}

/** The textures of a model, before its first frame. */
export async function packModel(root:T.Object3D){
  const maps=new Map<T.Texture,boolean>()
  root.traverse(o=>{
    for(const m of [(o as T.Mesh).material].flat() as T.MeshPhysicalMaterial[]){
      if(!m||m.transparent||m.alphaTest>0)continue
      for(const map of [m.map,m.emissiveMap])if(map)maps.set(map,true)
      for(const map of [m.roughnessMap,m.metalnessMap,m.aoMap])if(map&&!maps.has(map))maps.set(map,false)
    }
  })
  await Promise.all([...maps].map(async([map,colour])=>{
    const sheet=await packed(map.image as ImageBitmap,{colour,flip:map.flipY})
    if(sheet.levels)show(map,sheet)
  }))
}
