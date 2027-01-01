import {far} from './world.ts'

/** Name of the waters, for the charts. */
export function region(x:number,z:number){
  if(far)return far.sea
  if(z>11000)return 'Baiona'
  if(z>-9000)return 'Ría de Vigo'
  if(z<-51712)return x<-28600?'Carnota':'Ría de Muros e Noia'
  if(x<-26000)return z<-43000?'Costa do Barbanza':'Corrubedo'
  return z>-24000&&x>-21000?'Ría de Pontevedra':'Ría de Arousa'
}
