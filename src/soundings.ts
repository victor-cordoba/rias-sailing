import {stamped} from './assets.ts'

// Measured bottom of the San Simón inlet, for the training chart only: 10 m
// multibeam grid of INTECMAR (Xunta de Galicia), 2012, brought to 16 m by
// scripts/mar/sansimon.py. Metres under the port datum of Vigo; negative
// dries out. The boat still reads fondo.webp, a model that is deeper here.
export const surveyArea={x:5280,z:-12096,cell:16,columns:272,rows:480}
/** `measured` is false where the survey was carried on to the shore. */
export type Sounding={depth:number,measured:boolean}
export type Survey=(x:number,z:number)=>Sounding|undefined

export async function readSurvey(packed:ArrayBuffer):Promise<Survey>{
  const {x:west,z:north,cell,columns,rows}=surveyArea,size=columns*rows
  const data=new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  if(data.length!==2*size)throw new Error('Sonda de San Simón dañada')
  return (x,z)=>{
    const i=Math.floor((x-west)/cell),j=Math.floor((z-north)/cell)
    if(i<0||j<0||i>=columns||j>=rows)return
    const k=j*columns+i,kind=data[size+k]
    return kind?{depth:(data[k]-40)/5,measured:kind===1}:undefined
  }
}
export async function loadSurvey(){
  const answer=await fetch(stamped('./geodata/sansimon.bin'))
  if(!answer.ok)throw new Error('Sin sonda de San Simón')
  return readSurvey(await answer.arrayBuffer())
}
