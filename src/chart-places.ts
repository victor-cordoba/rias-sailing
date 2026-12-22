import {coruxoWatch,coruxoMark} from './coruxo-site.ts'
import {vaoWatch,vaoMark} from './vao-site.ts'
import {torallaWatch,westWatch,tower} from './toralla-site.ts'
import {samilMark,samilWatch} from './samil-site.ts'
import {museumWatch,gallery} from './alcabre-site.ts'
import {bouzasWatch,terminal} from './bouzas-site.ts'
import {sanSimon,islesWatch} from './simon-site.ts'

type Place={name:string,x:number,z:number}

export const localName=(title:string)=>title.replace('Illa de Toralla','Toralla').replace('Baiona · La Pinta','La Pinta').replace('Puente de Rande','Rande').replace('Boca de la ría','Boca').replace('Lago dos Nenos','O Lago').replace('Trasatlánticos','Muelle').split(' · ')[0]

// The launch picker, navigation target and position readout always use the
// point in open water. The maps put the name on the feature we are looking at.
export function chartPlace(site:Place,detail=false,mini=false){
  if(site===westWatch||site===islesWatch&&!mini)return
  const point=site===coruxoWatch?coruxoMark:site===vaoWatch?vaoMark:site===torallaWatch?tower:site===samilWatch?samilMark:site===museumWatch?gallery:
    site===bouzasWatch?terminal:site===islesWatch?sanSimon:site
  const name=site===islesWatch?'As illas':detail&&site.name==='San Simón'?'Ensenada de San Simón':
    (detail||mini)&&site.name==='Cíes · Rodas'?'Rodas':localName(site.name)
  return {name,x:point.x,z:point.z}
}
