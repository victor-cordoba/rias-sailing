import {formats} from './cinema-camera.ts'

const paths={
  close:'M5 5l14 14M5 19L19 5',
  clean:'M3 9V4h5 M16 4h5v5 M21 15v5h-5 M8 20H3v-5',
  still:'M8 6l1.5-2h5L16 6h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M16.5 13a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0',
  play:'M7 4l12 8-12 8z',
  stop:'M8 5v14 M16 5v14',
  aperture:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 3l6 5h7M3 8l2 8 6 5m-1 1-2-8 4-7m4 14-6-5H3M21 16l-2-8-6-5m1-1 2 8-4 7',
  move:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  timeline:'M3 6h4v12H3zM17 6h4v12h-4zM7 12h10m-5-4 4 4-4 4',
  plus:'M5 12h14M12 5v14',
  trash:'M4 6h16 M6 6l1 15h10l1-15M10 10v7m4-7v7M9 6V3h6v3',
  undo:'M8 4L3 9l5 5M4 9h10a6 6 0 1 1 0 12H9',
  up:'M5 12l7-7 7 7M12 5v15',
  down:'M5 12l7 7 7-7M12 19V4',
  left:'M12 5l-7 7 7 7M5 12h15',
  right:'M12 5l7 7-7 7M19 12H4',
  rise:'M5 5h14M6 14l6-6 6 6M12 8v13',
  dip:'M5 19h14M6 10l6 6 6-6M12 16V3'
}
type Icon=keyof typeof paths
export const icon=(name:Icon)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
function key(id:string,label:string,name:Icon,text=''){
  return '<button type="button" id="cine-'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(name)+(text?'<span>'+text+'</span>':'')+'</button>'
}
function slider(id:string,title:string,min:number,max:number,step:number){
  return '<label>'+title+'<input id="cine-'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><output id="cine-'+id+'-value"></output></label>'
}
export function cinemaPanel(){
  const ui=document.createElement('dialog')
  ui.id='cine'
  ui.setAttribute('aria-label','Cinema Mode')
  ui.innerHTML=`
    <div id="cine-frame" tabindex="0" aria-label="Encuadre. Arrastra para mirar. Pellizca para cambiar la focal.">
      <div id="cine-guides" hidden></div>
    </div>
    <div class="cine-top">
      <div class="cine-group cine-identity"><b>Cinema Mode</b><time id="cine-time">00:00</time></div>
      <div class="cine-group cine-origin">
        <select id="cine-rig" aria-label="Anclaje de cámara">
          <option value="vista">Vista actual</option><option value="seguir">Seguir barco</option><option value="libre">Libre</option>
        </select>
        <select id="cine-format" aria-label="Formato">${formats.map(t=>'<option>'+t+'</option>').join('')}</select>
      </div>
      <div class="cine-group cine-export">
        ${key('clean','Ocultar mandos. Toca para volver','clean')}
        ${key('photo','Hacer foto','still','Foto')}
        ${key('close','Salir del modo cine','close')}
      </div>
    </div>
    <div id="cine-panels">
      <div id="cine-optics" hidden>
        ${slider('mm','Focal',8,180,.5)}${slider('fov','Campo',11,132,.25)}
        <div class="cine-row"><button id="cine-grid" aria-pressed="false">Tercios</button>
        <span id="cine-resolution"></span>${key('reset','Restablecer el encuadre','undo')}</div>
      </div>
      <div id="cine-motion" hidden>
        <div class="cine-row"><button id="cine-port">Través</button><button id="cine-bow">Proa</button><button id="cine-aerial">Dron</button><button id="cine-dive" title="Cámara submarina a proa">Inmersión</button></div>
        <div class="cine-row cine-navigation">
          ${key('left','Desplazar a la izquierda','left')}${key('up','Avanzar','up')}${key('down','Retroceder','down')}${key('right','Desplazar a la derecha','right')}
          ${key('rise','Subir','rise')}${key('dip','Bajar','dip')}
        </div>
        <small id="cine-height"></small>
      </div>
      <div id="cine-light" hidden>
        <label>Hora y cielo<select id="cine-weather"></select></label>
        ${slider('ev','Luz',-2,2,.1)}
        <small id="cine-weather-help"></small>
      </div>
      <div id="cine-path" hidden>
        <div class="cine-row">
          ${key('add','Guardar esta posición','plus','Marca')}
          <select id="cine-marks" aria-label="Recuperar posición"></select>
          ${key('delete','Borrar la posición seleccionada','trash')}
        </div>
        <div class="cine-row">
          ${key('go','Reproducir recorrido de cámara','play')}
          <input type="range" id="cine-scrub" aria-label="Posición en el recorrido" step=".001" min="0" max="1" value="0">
          <select id="cine-seconds" aria-label="Duración del recorrido">${[2,4,6,8,12,18,24,30,45,60,90].map(n=>'<option value="'+n+'">'+n+' s</option>').join('')}</select>
        </div>
        <small id="cine-path-help"></small>
      </div>
    </div>
    <div class="cine-bottom">
      <div class="cine-group cine-clock">
        ${key('play','Navegar','play')}
        <select id="cine-speed" aria-label="Velocidad del tiempo">
          <option value=".25">¼×</option><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option>
        </select>
      </div>
      <div class="cine-group cine-tabs">
        ${key('lens','Óptica','aperture','Óptica')}${key('move','Cámara','move','Cámara')}${key('sky','Luz','sun','Luz')}${key('route','Ruta','timeline','Ruta')}
      </div>
    </div>
    <section id="cine-review" aria-label="Revisar foto" hidden>
      <img id="cine-proof" alt="Fotografía del simulador sin mandos">
      <div class="cine-group">
        <a id="cine-save" download>Guardar PNG</a>
        <button id="cine-share" hidden>Compartir</button>
        <button id="cine-back">Volver</button>
      </div>
    </section>
    <p id="cine-note" role="status" hidden></p>
  `
  return ui
}
