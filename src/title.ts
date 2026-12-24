import type {PerspectiveCamera} from 'three/webgpu'

// El inicio: tres planos del barco propio con el nombre encima. No toca la
// partida, solo la mira: main.ts le presta una copia y la recupera al entrar.
export type Shot={bearing:number,reach:number,rise:number,look:number}
type Spot={x:number,z:number}

/** Instantes en los que cambia el rótulo, en segundos. */
export const beats={second:.55,name:1.1,loop:40}
/** El barrido tapa la pantalla entera en este punto y ahí vuelve la partida. */
export const covered=.44,landed=1.7

const mix=(a:number,b:number,k:number)=>a+(b-a)*k
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
const ease=(v:number)=>{const k=clamp(v);return k*k*(3-2*k)}
const settle=(v:number)=>1-(1-clamp(v))**4

/** Encuadre en el segundo t. Demoras desde el barco, con las Cíes al fondo. */
export function shot(t:number,calm=false):Shot{
  if(calm)return {bearing:80,reach:23.5,rise:1.05,look:6.6}
  if(t<beats.second)return {bearing:mix(-62,-50,t/beats.second),reach:10,rise:2.1,look:2.6}
  if(t<beats.name)return {bearing:mix(150,140,(t-beats.second)/beats.second),reach:15,rise:1.9,look:6.6}
  const lap=Math.floor(t/beats.loop),u=t-(lap?lap*beats.loop:beats.name)
  // Si nadie toca, cada vuelta es otro plano, siempre rodeando muy despacio.
  if(lap%2)return {bearing:mix(98,82,u/beats.loop),reach:31,rise:2.4,look:6.6}
  return {bearing:mix(62,80,lap?1:settle(u/5))+Math.min(12,u*.3),reach:mix(27,23.5,ease(u/5)),rise:1.05,look:6.6}
}

/** Giro que hay que dar al encuadre para no filmar desde tierra. */
export function clearSide(p:Spot,height:(x:number,z:number)=>number){
  for(const turn of [0,40,-40,80,-80,120,-120,180]){
    let open=true
    for(const bearing of [58,78,98])for(let r=6;r<=44;r+=4){
      const a=(bearing+turn)*Math.PI/180
      if(height(p.x+r*Math.sin(a),p.z-r*Math.cos(a))>.2)open=false
    }
    if(open)return turn
  }
  return 0
}

export function film(camera:PerspectiveCamera,s:Spot,level:number,t:number,out:number,turn:number,calm:boolean){
  const k=calm?(out>=0?1:0):ease((out-.25)/1.35)
  if(k>=1)return
  const {bearing,reach,rise,look}=shot(t,calm),a=(bearing+turn)*Math.PI/180
  // El mismo barco entre las dos bandas en un móvil de pie y en apaisado.
  const close=t<beats.name&&!calm,wide=camera.aspect>1
  const far=reach*Math.min(close?1.15:2,Math.max(1,.79/Math.tan(camera.fov*Math.PI/360)))
  const at=camera.position.clone(),facing=camera.quaternion.clone()
  camera.position.set(s.x+far*Math.sin(a),level+rise,s.z-far*Math.cos(a))
  camera.up.set(0,1,0)
  camera.lookAt(s.x,level+(wide&&!close?5.2:look),s.z)
  if(close)camera.rotateZ(.09)
  else if(!calm)camera.rotateZ(-.05*(1-ease(out)))
  if(k>0){
    camera.position.lerp(at,k)
    camera.quaternion.slerp(facing,k)
  }
}

const drawing=(name:string,kind:string)=>'<img class="'+kind+'" src="./regata-'+name+'.svg" alt="" draggable="false">'

/** Rótulo a pantalla completa. Zarpa con cualquier toque o tecla. */
export function titleCard(){
  const card=document.createElement('button')
  card.type='button'
  card.id='title'
  card.setAttribute('aria-label','O Capitán do Carallo. Conquista las Rías Baixas. Zarpar')
  card.innerHTML='<span class="estelas"><i></i><i></i><i></i></span>'+drawing('o','golpe una')+drawing('do','golpe dos')+
    '<span class="tira alta"><span>'+drawing('o','nota')+'<b>'+drawing('capitan','voz')+'</b></span></span>'+
    '<span class="tira baja"><span>'+drawing('do','nota')+'<b>'+drawing('carallo','voz')+'</b><em>Conquista las Rías Baixas</em></span></span>'+
    '<span class="zarpar">Toca para zarpar</span><span class="barrido"><i></i><i></i><i></i></span>'
  document.body.append(card)
  document.body.classList.add('titling')
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
  let t=calm?beats.name:0,out=-1
  const act=(name:string)=>{if(card.dataset.act!==name)card.dataset.act=name}
  const go=()=>{
    if(out>=0)return
    out=0
    act('fuera')
    window.removeEventListener('keydown',key,true)
  }
  function key(e:KeyboardEvent){
    if(e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab'||e.key==='Shift')return
    // La tecla que zarpa no debe mover además la caña o la escota.
    e.preventDefault()
    e.stopImmediatePropagation()
    go()
  }
  window.addEventListener('keydown',key,true)
  card.onclick=go
  act(calm?'nombre':'una')
  return {
    calm,
    get t(){return t},
    get out(){return out},
    get lap(){return Math.floor(t/beats.loop)},
    /** Avanza el rótulo. Un tirón al compilar no se come ningún plano. */
    tick(dt:number){
      if(out>=0){out+=dt;if(out>1.05)document.body.classList.remove('titling');return}
      t+=Math.min(dt,.05)
      act(t<beats.second?'una':t<beats.name?'dos':'nombre')
    },
    remove(){
      card.remove()
      document.body.classList.remove('titling')
    }
  }
}
export type TitleCard=ReturnType<typeof titleCard>
