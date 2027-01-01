// Capa de agua sobre la consola de A Voadora. El reloj se detiene en
// pausa. La luz y el aire aceleran el secado incluso sin cambiar de cámara.
import * as T from 'three/webgpu'

export type Exposure={
  speed:number,sea:number,rain:number,sun:number,
  air:number,impact:number,sinceImpact:number
}
const unit=(x:number)=>Math.min(1,Math.max(0,x))
export function sprayFilm(){
  let water=0,salt=0,slide=0
  function reset(){water=salt=slide=0}
  function step(dt:number,e:Exposure){
    if(!Number.isFinite(dt)||dt<0){reset();return}
    if(dt===0)return
    // Saltos del reloj de la vista previa no reconstruyen una lluvia
    // ficticia. Un segundo de marcha lenta sí cuenta como tal.
    if(dt>2)return
    const way=unit((Math.abs(e.speed)-2)/14)
    const rain=unit(e.rain),sun=unit(e.sun)
    // El parabrisas intercepta la mayor parte del roción de proa. Al caer
    // entra un pulso por los costados, integrado sobre el último intervalo.
    const spray=e.air>.02?0:way*unit(e.sea/1.2)
    const age=Math.max(0,e.sinceImpact)
    const landing=.54*unit(e.impact)*(Math.exp(-5*Math.max(0,age-dt))-Math.exp(-5*age))
    const sea=dt*.041*spray+landing
    const fresh=dt*.185*rain
    const dry=dt*(.003+.01*sun+.007*way)
    const rate=sea+fresh+dry
    const before=water
    water+=(1-Math.exp(-rate))*((sea+fresh)/rate-water)
    // Cada lavado arrastra sal. La película de agua dulce no deja costra.
    const wash=sea*.3+fresh*1.45
    if(wash>0)salt+=(1-Math.exp(-wash))*(sea*.3/wash-salt)
    // Fase en vueltas de textura. El reguero se frena hasta detenerse
    // al quedar gotas sueltas, sin deslizar las marcas secas.
    slide=(slide+dt*.38*Math.max(0,(before+water)*.5-.22)**1.6)%1
  }
  return {step,reset,get water(){return water},get salt(){return salt},get slide(){return slide}}
}

// Baldosa de 21 cm. Las gotas grandes tienen un borde más curvo y una
// cola. RG recoge la pendiente, B el espesor y A la línea de escorrentía.
// Se filtran juntos al alejar el ojo para evitar destellos de un píxel.
let beads:T.DataTexture|undefined
export function dropletMap(){
  if(beads)return beads
  const n=256,h=new Float32Array(n*n),tracks=new Float32Array(n*n)
  const key=(x:number,y:number)=>(x&(n-1))+n*(y&(n-1))
  let seed=8861
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<570;i++){
    const x=random()*n,y=random()*n,r=.52+3.28*random()**5
    const trail=r>2.75&&random()>.42?r*(2+12*random()):0
    for(let j=Math.floor(y-r*1.5);j<=y+trail+r*1.5;j++){
      const dy=(j-y)/r
      for(let k=Math.floor(x-r*2);k<=x+2*r;k++){
        const dx=(k-x)/r
        const id=key(k,j)
        const bulge=1-dx*dx-(dy/(1+r*.086))**2
        if(bulge>0)h[id]=Math.max(h[id],Math.sqrt(bulge)*r/3.8)
        if(trail&&j>y&&j<y+trail){
          const run=(j-y)/trail
          const width=.19+.24*(1-run)
          const offset=(dx-.26*Math.sin(run*5))/width
          tracks[id]=Math.max(tracks[id],Math.max(0,1-offset*offset)*(1-run))
        }
      }
    }
  }
  const pixels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=key(x,y)
    pixels[4*k]=Math.round(128+126*(h[key(x-1,y)]-h[key(x+1,y)]))
    pixels[4*k+1]=Math.round(128+126*(h[key(x,y-1)]-h[key(x,y+1)]))
    pixels[4*k+2]=Math.round(h[k]*255)
    pixels[4*k+3]=Math.round(tracks[k]*255)
  }
  beads=new T.DataTexture(pixels,n,n)
  beads.name='A Voadora · gotas y regueros'
  beads.wrapS=beads.wrapT=T.RepeatWrapping
  beads.magFilter=T.LinearFilter
  beads.minFilter=T.LinearMipmapLinearFilter
  beads.generateMipmaps=true
  beads.needsUpdate=true
  return beads
}
