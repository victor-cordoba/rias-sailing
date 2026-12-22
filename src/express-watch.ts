import * as T from 'three/webgpu'
import {batch} from './deck.ts'

// One moving batch per deckhand. Their feet stay at the deck height.
export function deckhand(parent:T.Group,x:number,y:number,z:number,color:number,quay:boolean){
  const g=new T.Group(),b=batch(g,.036,.67)
  const boots=0x152029,collar=0x282c31,cloth=0x293c55,strip=0xfefabf,skin=0xbf8264
  const aim=x<0?1:-1
  g.position.set(x,y,z)
  g.rotation.y=quay?1.59:aim*.64
  parent.add(g)
  function body(tone:number,...rings:[number,number,number,number?][]){
    b.loft(rings.map(([height,w,d,a=0])=>Array.from({length:12},(_,i)=>{
      const t=i*Math.PI/6
      return [w*Math.cos(t),height,a+d*Math.sin(t)]
    })),tone)
  }
  body(color,[.83,.197,.147],[.91,.235,.169],[1.12,.206,.141],[1.34,.262,.162],
    [1.42,.248,.137],[1.49,.11,.088])
  body(skin,[1.46,.079,.072],[1.54,.088,.077,.04],[1.59,.102,.123,.06],
    [1.71,.117,.117,.037],[1.78,.081,.1,.036])
  b.disc(0,1.45,0,.132,.065,collar)
  b.disc(0,1.69,.036,.137,.068,quay?0xffa922:boots)
  b.disc(0,1.682,.056,.157,.02,quay?0xffc049:boots)
  b.disc(0,1.753,.036,.111,.042,quay?0xffb431:boots)
  b.disc(0,1.006,0,.219,.065,strip)
  b.box(0,1.12,.161,.029,.49,.02,collar)
  for(const k of [-1,1]){
    const q=.145*k
    b.rod([q,.94,0],[q,.43,.046],.104,cloth)
    b.rod([q,.45,.046],[q*1.21,.087,-.027],.087,cloth)
    b.disc(q*1.21,.08,-.027,.095,.162,boots)
    b.box(q*1.21,.047,.02,.174,.094,.292,boots)
    b.rod([.144*k,1.429,.11],[.134*k,1.15,.15],.032,strip)
    const high=quay?k===-1:k===aim
    const mid:[number,number,number]=[.293*k,high?1.22:1.06,high?.239:.031]
    const end:[number,number,number]=[.255*k,high?1.25:.847,high?.489:.17]
    b.rod([k*.21,1.35,0],mid,.081,color)
    b.rod(mid,end,.07,color)
    b.disc(end[0],end[1]-.066,end[2],.065,.13,boots)
  }
  b.finish()
  return g
}

// A tarpaulin with compressed seams, two webbing straps and buckles.
// The origin and strap centres coincide with the two lifting slings.
export function parcel(){
  const g=new T.Group(),b=batch(g,.047,.51)
  const canvas=0xbc8e58,fold=0x8a6540,belt=0x35302d,steel=0xb1a596
  b.panel(0,-.48,0,.982,.966,.964,.076,canvas)
  b.box(0,-.475,0,.919,.044,.911,fold)
  b.box(0,.485,0,.972,.009,.031,fold)
  b.box(0,.495,.135,.229,.012,.16,0xf0dfbe)
  for(const k of [-1,1]){
    const x=k*.295
    b.box(x,.496,0,.072,.014,.985,belt)
    b.box(x,-.496,0,.072,.014,.985,belt)
    b.box(x,0,.488,.072,.994,.016,belt)
    b.box(x,0,-.488,.072,.994,.016,belt)
    b.box(x,.059,.495,.095,.142,.026,steel)
    b.box(x,.056,.512,.061,.069,.011,belt)
    b.box(k*.491,.26,0,.013,.013,.79,fold)
    for(let i=0;i<5;i++)b.box(x+k*.022,.504,-.372+i*.18,.004,.003,.124,fold)
  }
  b.finish()
  return g.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
}
