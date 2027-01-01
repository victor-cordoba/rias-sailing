import {packLevels,type Level} from './astc.ts'

// Takes a decoded picture and gives back its blocks, away from the thread
// that draws. Sides grow to the next multiple of four, which the format asks.
type Work={id:number,bitmap:ImageBitmap,colour:boolean,flip:boolean}
const scope=self as unknown as {onmessage:((e:MessageEvent<Work>)=>void)|null,postMessage:(data:unknown,move?:Transferable[])=>void}
scope.onmessage=({data:{id,bitmap,colour,flip}})=>{
  let levels:Level[]|undefined
  try{
    const width=Math.ceil(bitmap.width/4)*4,height=Math.ceil(bitmap.height/4)*4
    const pen=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})!
    if(flip)pen.setTransform(1,0,0,-1,0,height)
    pen.drawImage(bitmap,0,0,width,height)
    const {data}=pen.getImageData(0,0,width,height)
    let whole=true
    for(let k=3;k<data.length&&whole;k+=4)whole=data[k]===255
    if(whole)levels=packLevels(data,width,height,colour)
  }catch{ /* The picture goes to the card as it came. */ }
  bitmap.close()
  scope.postMessage({id,levels},levels?.map(l=>l.data.buffer))
}
