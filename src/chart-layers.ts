const charts={chart:'Carta',relief:'Relieve',aerial:'Ortofoto',simple:'Simplificado'}
type Layer=keyof typeof charts
const ids=Object.keys(charts) as Layer[]

export const layerTools=`
  <button type="button" id="chart-layers" aria-expanded="false" aria-controls="chart-layer-panel" title="Capas y leyenda">
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">
      <path d="m2 8 10-5 10 5-10 5z" fill="currentColor" fill-opacity=".16"/>
      <path d="m2 12 10 5 10-5M2 16l10 5 10-5"/>
    </svg>
    <span>Capas<span id="chart-layer-current">Carta</span></span>
  </button>
  <div role="group" id="chart-layer-panel" aria-labelledby="chart-layer-title" hidden>
    <div class="chart-layer-heading">
      <h3 id="chart-layer-title">Capas del mapa</h3>
      <button type="button" id="chart-layer-close" aria-label="Cerrar capas">×</button>
    </div>
    <div class="chart-layer-options" role="group" aria-label="Vista de la carta">
      ${ids.map(id=>`<button type="button" id="chart-layer-${id}" aria-pressed="${id==='chart'}">
        <canvas width="216" height="124" aria-hidden="true"></canvas>
        <span>${charts[id]}</span>
      </button>`).join('')}
    </div>
    <h4>Leyenda</h4>
    <ul class="chart-legend">
      <li><i class="key-track"></i>Tu recorrido</li>
      <li><i class="key-mark"></i>Marca</li>
      <li><i class="key-wind"></i>Viento</li>
      <li><i class="key-lee"></i>Abrigo del viento</li>
      <li><i class="key-hazard"></i>Obstáculos</li>
      <li><i class="key-swim"></i>Boyas de baño</li>
      <li><i class="key-shore"></i>Orilla cerrada</li>
      <li><i class="key-unknown"></i>Sin datos</li>
    </ul>
  </div>
  <button type="button" id="chart-travel" aria-pressed="false" title="Aparecer en otro punto de la ría" hidden>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
      <path d="M18 9c0 4.500-6 10-6 10S6 13.500 6 9a6 6 0 1 1 12 0Z"/><circle cx="12" cy="9" r="2"/><path d="M6 17.500c-2 .5-3 1.200-3 2 0 1.400 4 2.500 9 2.500s9-1.100 9-2.500c0-.8-1-1.500-3-2" stroke-linecap="round"/>
    </svg>
    <span>Teletransporte</span>
  </button>`

export function chartLayers(get:(id:string)=>HTMLElement,thumbnail:(layer:Layer)=>HTMLCanvasElement,
  count:()=>number,changed:()=>void){
  const trigger=get('layers'),panel=get('layer-panel')
  let active:Layer='chart',cached=-1
  const button=(id:Layer)=>get('layer-'+id)
  function dismiss(focus=true){
    if(panel.hidden)return false
    panel.hidden=true
    trigger.setAttribute('aria-expanded','false')
    if(focus)trigger.focus({preventScroll:true})
    return true
  }
  trigger.onclick=()=>{
    if(dismiss())return
    // Real crops of one area of the ría, sampled on demand. No new
    // downloads and no dependency on the simulation clock or boat zoom.
    if(count()!==cached){
      for(const id of ids){
        const canvas=button(id).querySelector('canvas')!
        const ctx=canvas.getContext('2d')!
        ctx.drawImage(thumbnail(id),0,0)
        if(id==='chart'){
          ctx.fillStyle='#16496537'
          for(let x=20;x<canvas.width;x+=38)ctx.fillRect(x,0,2,canvas.height)
          for(let y=12;y<canvas.height;y+=38)ctx.fillRect(0,y,canvas.width,2)
        }
      }
      cached=count()
    }
    panel.hidden=false
    trigger.setAttribute('aria-expanded','true')
    button(active).focus({preventScroll:true})
  }
  for(const id of ids){
    button(id).onclick=()=>{
      button(active).setAttribute('aria-pressed','false')
      active=id
      button(active).setAttribute('aria-pressed','true')
      get('layer-current').textContent=charts[id]
      dismiss()
      changed()
    }
  }
  get('layer-close').onclick=()=>dismiss()
  // Keep tab navigation and the outside click within the native dialog.
  const outside=(event:Event)=>{
    const target=event.target as Node
    if(!panel.hidden&&!panel.contains(target)&&!trigger.contains(target))dismiss(false)
  }
  get('panel').addEventListener('focusin',outside)
  get('panel').addEventListener('click',outside)
  return {get value(){return active},dismiss}
}
