import {cinemaEntry} from './cinema-entry.ts'
import {nextShot,shotName,type Shot} from './cameras.ts'
import './instruments.css'
import './cockpit.css'
import './settings.css'
import {settingsControls} from './settings'
import {nominalSwell,setSwellShare,swellShare} from './swell.ts'
import {nightName} from './firmament-tour.ts'
import {areaAt,areas,controlsFor,easeWind,nowIn,readReport,reportFile,seaFor,strongest,wordsFor,type Report} from './real-weather.ts'
import {picture} from './places'
import './tours.css'
import './dashboard.css'
import './engine-lever.css'
import './title.css'
import {freshStart} from './fresh'
import {offlineCopy} from './offline'
import {crewOrder,mate,shipmate,skipperId} from './skipper'
import {sequence} from './express'
import {rescuePress,rescueCue} from './capsize.ts'
import {racePanel} from './race-panel'
import {compare,ghostAt,ghostKey,logbook,readGhost,trail} from './logbook'
import {replayBar} from './replay'
import {departureProblem} from './chart-travel'
import {breeze,countdown,lineUp,raceAir,raceLog,score as scoreRace,raceWind,startBoat,type Regatta} from './regatta'
import {compassRose} from './compass'
import {changeRate,dashboard} from './dashboard'
import {bearingLabel,flowLabel} from './wind-dial'
import {lengthNM,openingView,sightGroups,visualFix} from './chart-sight'
import {landmarks,behindLand} from './landmarks'
import {vigoBaiona,rodasBaiona,continueAt,remainingTour,milesLeft,toVigo,returnToVigo,inlet,beyondVigo,beyondSimon,crossing,createGuide,tourId,tours as itineraries,islands,atlantic,homeward,beyondRodas,beyondFaro,type Tour} from './guide'
import {coach} from './assistance'
import {fend,launched,launchWords} from './launch'
import {launchCard,launchPad,tarp} from './launch-pad'
import {launchSound} from './launch-audio'
import {contact,departureState,firstStart,solidContact,starts} from './navigation'
import {nearSpan} from './toralla-site'
import {nearLagaresBridge} from './lagares-site'
import {beachAt} from './beach-profile'
import {keelDraft,rudderLift,sandy,underKeel} from './samil-bank'
import {impactHistory,pushOff,refloat,resolveContact,type Strike} from './contact-response'
import {resolveRig} from './rig-contact'
import {installChart} from './chart'
import {exercise,approach} from './mission'
import {beating,beatStart,gybing,gybeStart,trimming,trimStart} from './lessons'
import {installCourse,isLesson,type LessonId} from './course'
import {installPer} from './per-screen'
import {installCrossings} from './per-cruces-screen'
import {installStars} from './estrellas-screen'
import {lookPast} from './estrellas-view'
import {sky as starSky} from './estrellas-cielo'
import {otherBoat} from './per-cruces-view'
import {installSignals} from './per-marcas-screen'
import {daylightFleet} from './per-marcas-view'
import {installNight} from './noche-screen'
import {nightView} from './noche-view'
import {nightPassage,passageStart} from './noche-travesia'
import {installAstrolabe} from './astrolabio-screen'
import {installFirmament} from './firmament-screen'
import {installChartLessons} from './carta-screen'
import {depthAt} from './shoals'
import {deckStart,deckTack,haul,leeSide,runOut,sideName,type Side} from './deck-work'
import {deckTouch} from './deck-touch'
import {cleatAt} from './deck-gear'
import {wires,catClearance} from './trapeze.ts'
import {fleet,boatId,steeringSign,wheelDelta} from './fleet'
import {lens} from './lens'
import {watches,previewVisit,leap,type Visit} from './arroaces'
import {shove as orcaShove,swim as orcaSwim} from './orca-visit'
import {lookout,type Adrift} from './castaways.ts'
import {GameSound,showSound,speakerIcon} from './audio-output'
import {SeascapeAudio} from './seascape-audio'
import {gusting} from './storm.ts'
import {weights} from './hiking'
import {detent,idle,leverWords} from './engine'
import {engineLever} from './engine-lever'
import {anchorWords,laySecond,layStern,letGo as dropAnchor,refusal,rodeNames,secondRefusal,roller,sternRefusal,windlass,type Rode} from './anchor.ts'
import {awake,forecast,hoursIn,keepWatch,morning,night,readWatch,turnIn,watchWords,type Watch} from './night-watch.ts'
import {easeStream,floodAt,readTurn,streamNow,type Turn} from './tidal-stream.ts'
import {groundAt} from './seabed.ts'
import {felt,landWind,leeWords,openWater,settle} from './lee.ts'
import {breezeNote,breezeWords,joined,still as noBreeze,thermal,waft} from './thermal.ts'
import {breakRudder,canMend,dark,flood,holeHull,kinds,mend,workHalyard} from './faults'
import {drift,left as fogLeft,rollIn,thickness,type Bank} from './fog-bank'
import {mishaps,previewMishap} from './mishaps'
import {overboardDrill,overboardStart} from './overboard'
import {harbourStay,keepStay,moored,readStay} from './harbour-stay'
import {berthStart,docking,fendered,heads,lineOrder,type Place,type Way} from './berth'
import {kiteWords} from './kite-trim'
import {kiteLocker} from './kite-locker'
import {sailChooser} from './sail-locker'
import {isRigged} from './dinghy-sail-art'
import {hoisted,planOf,plans,reefs,rigWords} from './reef'
import {apparent,signed,backSail,inIrons,loadRatio,waterSpeed,knot} from './sim'

void freshStart()

function drag(id:string,move:(x:number,y:number,height:number)=>void,end=()=>{}){
  const el=document.getElementById(id)!
  let owner:number|undefined
  const track=(e:PointerEvent)=>{
    if(owner!==e.pointerId)return
    const r=el.getBoundingClientRect()
    move(e.clientX-r.left-r.width/2,(e.clientY-r.top)/r.height,r.height)
  }
  el.onpointerdown=e=>{
    if(owner!==undefined)return
    owner=e.pointerId
    el.setPointerCapture(owner)
    track(e)
  }
  function release(){
    if(owner===undefined)return
    if(el.hasPointerCapture(owner))el.releasePointerCapture(owner)
    owner=undefined
    end()
  }
  el.onpointermove=track
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
    if(owner===e.pointerId)release()
  }
  window.addEventListener('blur',release)
  return release
}
import {far,galicia} from './world'
import {worldMenu,zonesScreen} from './world-ui'
import {arriving} from './arrival'
import {boardAgain,pack,unpack,voyageKey} from './saved'
import {press} from './press'
import {pace as keepPace,shares} from './pace'
import {bench,type Leg} from './bench'
import {passageWind,randeRequest,randeStart} from './bajo-rande.ts'
import {makeScene} from './scene'
import {idleHomes} from './homes.ts'
import {hoist,painted} from './hoist'
import {clearSide,covered,film as roll,landed,titleCard,type TitleCard} from './title'
import {start,defaults,step} from './sim'
import {createWelcome} from './welcome'
const get=(id:string)=>document.getElementById(id) as HTMLInputElement
async function launch(){
  hoist(2)
  await painted()
  const {renderer,scene,pilotControl,listener,waveContact,lookUnderBridge,viewfinder,seaGrid,seen,heavens,draw,onScreen,film,viewState,aim,tide,changeHullView,windInView,eyeHeight,canvas,helmView,loaded,stats,change,backend,land,obstacles,quality,finer,orient,ferry,nearby,photos,adrift,mist}=await makeScene()
  const watch=watches(land,obstacles),fauna=get('fauna')
  let visit:Visit|undefined
  const search=new URLSearchParams(location.search)
  const drifting=lookout(land,obstacles,Math.random,search.get('avistamiento')==='barca'&&!search.has('vista'))
  let lost:Adrift|undefined
  // Averías al azar y niebla súbita, solo en navegación libre.
  const trouble=mishaps(),upsets=get('mishaps'),staged=!search.has('vista')?previewMishap(search.get('averia')):undefined
  let bank:Bank|undefined,cleared=-Infinity,struck=-Infinity
  const calmSea=()=>{bank=undefined;cleared=struck=-Infinity;trouble.reset()}
  const crew=get('crew')
  let stored:string|null=null
  try{stored=localStorage.getItem('ria-tripulante')}catch{}
  crew.value=skipperId(search.get('tripulante')??stored)
  crew.onchange=()=>{
    try{localStorage.setItem('ria-tripulante',crew.value)}catch{}
  }
  // Who goes second when the boat carries two. Nobody, until somebody is picked.
  let partner:string|null=search.get('segundo')
  try{partner??=localStorage.getItem('ria-segundo')}catch{}
  if(partner)shipmate(crewOrder.find(id=>id===partner))
  // A choice from another day, only if the list still offers it.
  function recall(id:string,key:string){
    const list=get(id) as unknown as HTMLSelectElement
    try{
      const value=localStorage.getItem(key)
      if([...list.options].some(o=>o.value===value))list.value=value!
    }catch{}
  }
  const guest=!search.has('vista')?previewVisit(search.get('avistamiento')):undefined
  try{if(localStorage.getItem('ria-fauna')==='off'&&!guest)fauna.value='off'}catch{}
  fauna.onchange=()=>{
    try{localStorage.setItem('ria-fauna',fauna.value)}catch{}
    if(fauna.value==='off'){
      watch.reset()
      visit=undefined
      lastUi=-500
    }
  }
  try{if(localStorage.getItem('ria-averias')==='off'&&!staged)upsets.value='off'}catch{}
  upsets.addEventListener('change',()=>{
    try{localStorage.setItem('ria-averias',upsets.value)}catch{}
  })
  const journey=document.querySelector<HTMLProgressElement>('#tour-progress')!
  const updateChart=installChart(land,obstacles,photos,{check:checkDeparture,move:moveTo,start:startFrom,zones:id=>openZones(id)})
  const settings=document.querySelector<HTMLDetailsElement>('#settings')!
  const school=get('school'),skipper=get('skipper')
  const instruments=dashboard(windInView)
  const rose=compassRose()
  function schoolMenu(open:boolean){
    school.hidden=!open
    if(open)schoolView()
    skipper.setAttribute('aria-expanded',String(open))
    if(open){settings.open=false;rose.show(false)}
  }
  skipper.onclick=()=>schoolMenu(school.hidden)
  // One view at a time: the main choices, the loose drills, where to berth, or the sky.
  function schoolView(view?:'drills'|'berth'|'skies'){
    if(view)school.dataset.view=view;else delete school.dataset.view
    get('open-drills').setAttribute('aria-expanded',String(view==='drills'||view==='berth'))
    get('open-skies').setAttribute('aria-expanded',String(view==='skies'))
    school.scrollTop=0
    if(view)get(view+'-back').focus({preventScroll:true})
  }
  get('open-drills').onclick=()=>schoolView('drills')
  get('drills-back').onclick=()=>schoolView()
  get('open-skies').onclick=()=>schoolView('skies')
  get('skies-back').onclick=()=>schoolView()
  get('berth-back').onclick=()=>schoolView('drills')
  const routes=get('routes'),toursScreen=document.querySelector<HTMLDialogElement>('#tours-screen')!
  function openTours(){
    settings.open=false
    schoolMenu(false)
    rose.show(false)
    for(const image of routes.querySelectorAll<HTMLImageElement>('img[data-photo]')){
      image.src=picture(image.dataset.photo!).src
      delete image.dataset.photo
    }
    toursScreen.showModal()
    toursScreen.querySelector('.tours-body')!.scrollTop=0
  }
  for(const id of ['tours','open-tours','next-leg'])get(id).onclick=openTours
  get('tours-close').onclick=()=>toursScreen.close()
  toursScreen.addEventListener('click',e=>{if(e.target===toursScreen)toursScreen.close()})
  // The game listens to the arrows and the space bar behind it.
  toursScreen.onkeydown=toursScreen.onkeyup=e=>e.stopPropagation()
  const scroll=settings.querySelector<HTMLElement>('.settings-body')!
  const summary=settings.querySelector('summary')!
  // 'image' holds the page called Juego: picture, sound and the app itself.
  const pages=['craft','departure','weather','image']
  let page='craft',refreshSettings=()=>{}
  function showPage(active:string){
    page=active
    for(const id of pages){
      get(id+'-panel').hidden=id!==active
      get(id).setAttribute('aria-pressed',String(id===active))
    }
    refreshSettings()
    scroll.scrollTop=0
  }
  for(const id of pages)get(id).onclick=()=>showPage(id)
  get('technical').onclick=()=>{
    const info=get('diagnostics')
    info.hidden=!info.hidden
    get('technical').setAttribute('aria-expanded',String(!info.hidden))
    if(!info.hidden)info.scrollIntoView({block:'nearest'})
  }
  get('dismiss').onclick=()=>{settings.open=false;summary.focus()}
  // Initialise before native disclosure. An asynchronous toggle can race
  // the next tap on touch screens, especially at a stop on a guided tour.
  summary.onclick=e=>{
    if(settings.open)return
    e.preventDefault()
    schoolMenu(false)
    rose.show(false)
    settings.open=true
    showPage(page)
    soundTools()
  }
  document.addEventListener('pointerdown',e=>{
    const node=e.target as Node
    if(!school.contains(node)&&!skipper.contains(node))schoolMenu(false)
    if(!settings.contains(node))settings.open=false
  })
  const glass=get('glass'),lensBearing=get('bearing')
  const marks=document.querySelector<HTMLSelectElement>('#landmark')!
  const freeLook=marks.options[0]
  const obstruction=get('behind-land')
  let lastSight=-500
  function focusReference(){
    obstruction.hidden=true
    lastSight=-500
    aim(marks.value===''?undefined:landmarks[+marks.value])
  }
  marks.onchange=focusReference
  canvas.addEventListener('freeview',()=>{marks.value='';obstruction.hidden=true})
  let magnified=false,inspecting=false,closeUp=false,rigView=false,railView=false,portrait=false
  function magnify(value:boolean){
    if(value&&(inspecting||closeUp||railView))inspection(false)
    if(value){
      marks.replaceChildren(freeLook)
      for(const {label,items} of sightGroups(s)){
        if(!items.length)continue
        const group=document.createElement('optgroup')
        group.label=label
        for(const {target,id} of items)group.append(new Option(target.name,String(id)))
        marks.append(group)
      }
    }
    marks.value=''
    obstruction.hidden=true
    aim()
    magnified=value
    glass.setAttribute('aria-pressed',String(value))
    document.body.classList.toggle('glass',value)
    lensBearing.hidden=!value
    lensBearing.textContent=''
    delete lensBearing.dataset.target
  }
  glass.onclick=()=>magnify(!magnified)
  const landscape=document.querySelector<HTMLButtonElement>('#scenic')!
  let scenic=false
  function showLandscape(open:boolean){
    scenic=open
    document.body.classList.toggle('scenic',open)
    landscape.title=open?'Mostrar mandos':'Ver paisaje sin mandos'
    landscape.setAttribute('aria-label',landscape.title)
    landscape.querySelector('span')!.textContent=open?'Mandos':'Paisaje'
  }
  landscape.onclick=()=>{
    if(!paused||inspecting)return
    if(!scenic){releaseHelm();releaseSheet()}
    showLandscape(!scenic)
  }
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(settings.open){settings.open=false;settings.querySelector('summary')!.focus();return}
    if(!get('rose').hidden){rose.show(false);get('course').focus();return}
    if(!school.hidden){schoolMenu(false);skipper.focus();return}
    if(scenic)showLandscape(false)
    else magnify(false)
  })
  const place=document.querySelector<HTMLSelectElement>('#place')!
  for(const [i,p] of starts.entries())place.add(new Option(p.name,String(i)))
  type Point={x:number,z:number}
  let custom:typeof starts[number]|undefined
  const chartPlace=new Option('Salida en carta','chart')
  let cruise=true,extraTraffic=false,practising=false
  let lastStrike:Strike|undefined,hitTime=-Infinity,lastPush=-Infinity,rigTime=-Infinity
  const impacts=impactHistory()
  let shownLoss=-1
  const health=document.querySelectorAll<HTMLMeterElement>('.hull-health meter')
  function hullReadout(damage:number){
    if(shownLoss===damage)return
    shownLoss=damage
    const remaining=100-damage
    for(const bar of health){
      bar.value=remaining
      bar.parentElement!.style.setProperty('--health',remaining<30?'#ff7467':remaining<65?'#ffbe54':'#56deae')
    }
    get('hull-left').textContent=get('hull-percent').textContent=remaining+' %'
    get('hull-loss').textContent=damage?'Daño '+damage+' %':'Sin daños'
    get('repair-tip').hidden=get('hull-status').hidden=get('condition').hidden=damage===0
  }
  const previousPose={x:0,z:0,heading:0}
  // Under the storm the wind that was chosen blows in squalls: the boat,
  // the sea and the rain feel the gust, and the setting keeps its value.
  const stormy=()=>get('light').value==='storm'
  function gusty<R>(run:()=>R){
    if(!stormy())return run()
    const chosen=c.wind
    c.wind=gusting(chosen,s.time)
    try{return run()}finally{c.wind=chosen}
  }
  // The chip of the night says which moon is on show.
  const nightOption=document.querySelector<HTMLOptionElement>('#light option[value=night]')!
  function nameNight(){nightOption.text=nightName(heavens.dated())}
  get('light').onchange=()=>{
    const light=get('light').value
    document.body.classList.toggle('dusk',['dawn','sunset','night','storm'].includes(light))
    change(light)
  }
  // Below the last share, Equilibrada and above also borrow the lighter sea.
  const rhythm=keepPace(shares.length)
  function applyQuality(level:number){
    const cap=+get('quality').value
    if(level<shares.length)quality(cap,shares[level])
    else quality(1,Math.min(1,shares[level-1]*cap))
    get('resolution').textContent=level?'Resolución al '+Math.round(100*shares[Math.min(level,shares.length-1)])+' % para ir fluido':'Resolución completa'
  }
  get('quality').onchange=()=>{
    rhythm.reset(0)
    applyQuality(0)
    try{localStorage.setItem('ria-calidad',get('quality').value)}catch{}
  }
  if(search.get('calidad')==='cine')get('quality').value='3'
  else if(!search.has('medir'))recall('quality','ria-calidad')
  applyQuality(0)
  // Automated captures compare pixels on a software renderer. Only there
  // the size stays fixed, unless the test itself asks for the adjustment.
  const adapts=!search.has('medir')&&(!navigator.webdriver||search.get('resolucion')==='auto')
  get('tide').onchange=()=>{
    tide.set(+get('tide').value)
    liftClear(0)
    lastSight=lastUi=-500
  }
  let mission:ReturnType<typeof exercise>|ReturnType<typeof deckTack>|ReturnType<typeof docking>|ReturnType<typeof nightPassage>|ReturnType<typeof overboardDrill>
    |ReturnType<typeof trimming>|ReturnType<typeof gybing>|ReturnType<typeof beating>=exercise('buoy')
  const scoreboard=racePanel()
  let race:Regatta|undefined
  let freeTrim=get('assist').value
  function enterRace(next?:Regatta){
    if(next&&!race)freeTrim=get('assist').value
    if(next)get('assist').value='manual'
    else if(race)get('assist').value=freeTrim
    race=next
    document.body.classList.toggle('racing',!!race)
    scoreboard.reset()
  }
  const selectBoat=document.querySelector<HTMLSelectElement>('#boat')!
  for(const [id,item] of Object.entries(fleet))selectBoat.add(new Option(item.name+' · '+item.kind,id))
  selectBoat.add(new Option('A Voadora · La única a motor, para volar por la ría',launchCard))
  worldMenu()
  refreshSettings=settingsControls()
  tarp()
  let preferred=boatId(new URLSearchParams(location.search).get('barco'))
  // The motor launch, by the top of her lever. She borrows the J/80 as her envelope.
  let motoring=new URLSearchParams(location.search).get('barco')===launchCard?1:undefined as number|undefined
  const s=start(),c=defaults()
  const output=new GameSound(),audio=new SeascapeAudio(output)
  const sound=get('audio'),volume=get('volume'),testSound=get('sound-test')
  const signal=get('sound-signal')
  sound.innerHTML=speakerIcon
  function soundTools(){
    showSound(sound,output)
    get('sound-panel').hidden=testSound.hidden=!output.enabled
    const value=Math.round(output.level*100)
    if(+volume.value!==value)volume.value=String(value)
    const state=output.starting?'Activando…':output.failed?'Audio bloqueado. Vuelve a tocar el altavoz.':
      !output.enabled?'Mar, viento y gaviotas':!output.running?'Interrumpido. Toca para reanudar.':
      !value?'Volumen a cero':paused?'En pausa · ▶ para navegar':'Mar, viento y gaviotas'
    if(get('sound-state').textContent!==state)get('sound-state').textContent=state
    if(get('sound-level').textContent!==value+' %')get('sound-level').textContent=value+' %'
    if(settings.open&&!get('image-panel').hidden&&output.enabled){
      const peak=output.peak()
      signal.style.setProperty('--peak',String(Math.min(1,Math.sqrt(peak*3))))
      signal.dataset.signal=String(peak>0)
    }
  }
  async function enableSound(){
    await output.enable()
    soundTools()
    if(output.enabled)volume.scrollIntoView({block:'nearest'})
  }
  sound.onclick=()=>{
    if(output.starting)return
    if(output.running&&output.level){output.disable();soundTools()}
    else void enableSound()
  }
  testSound.onclick=()=>void enableSound()
  volume.oninput=()=>{output.setLevel(+volume.value/100);soundTools()}
  function liftClear(dt:number){
    if(!lastStrike?.bank||!refloat(s,lastStrike,land,nearby(s),tide.level,dt,c))return
    lastStrike=undefined
    lastUi=lastSight=-500
    get('recover').hidden=true
  }
  function trimBoard(){
    s.board=+get('board').value/100
    s.kicked=0
    liftClear(0)
    const label=s.board===1?'Bajada':s.board===0?'Subida':Math.round(s.board*100)+' % bajada'
    get('travel').textContent=label
    const depth=keelDraft('ilca',s.board).toFixed(2).replace('.',',')+' m'
    get('board').setAttribute('aria-valuetext',label+' · Punta a '+depth)
    get('board-tip').textContent='La punta queda a '+depth+' bajo la flotación. Al subir la orza abates más al través. Si toca la arena, sube sola.'
  }
  get('board').oninput=trimBoard
  const harness=get('harness'),quickHarness=get('wire-switch')
  const wireLabels={auto:'Auto',deck:'A bordo',one:'Proel',both:'Doble'}
  function trimWire(value:string){
    s.trapeze=wires.find(mode=>mode===value)??'auto'
    harness.value=quickHarness.value=s.trapeze
    get('wire-mode').textContent='Trapecio · '+wireLabels[s.trapeze]
    lastUi=-500
  }
  // The same pad moves the only sailor of the ILCA.
  const weightList=get('weight')
  const weightLabels={auto:'Auto',in:'Dentro',seat:'Sentado',out:'Colgado'}
  function trimWeight(value:string){
    s.weight=weights.find(mode=>mode===value)??'auto'
    weightList.value=quickHarness.value=s.weight
    get('wire-mode').textContent='Peso · '+weightLabels[s.weight]
    lastUi=-500
  }
  offlineCopy(get('offline') as unknown as HTMLButtonElement,get('offline-note'))
  weightList.onchange=()=>trimWeight(weightList.value)
  // The J/80 in free sailing and in the race. Tours and drills keep to two sails.
  const kitePad=get('kite-pad')
  kiteLocker(document.querySelector<HTMLElement>('#kite-locker .kites')!,()=>{lastUi=-500})
  const showSails=sailChooser(document.querySelector<HTMLElement>('#sail-locker .kites')!,()=>{lastUi=-500})
  const kiteRoom=()=>s.boat==='j80'&&!s.launch&&!s.engine&&(cruise&&!guide||!!race)&&!practising
  kitePad.onclick=()=>{
    s.kite.up=!s.kite.up&&kiteRoom()
    lastUi=-500
  }
  function kiteReadout(){
    const room=kiteRoom()
    if(!room)s.kite.up=false
    kitePad.hidden=!room
    if(!room)return
    const twa=Math.abs(signed(c.from-s.heading)),awa=Math.abs(apparent(s,c).angle)
    get('kite-order').textContent=(s.kite.up?'Arriar':'Izar')+' spinnaker'
    get('kite-state').textContent=kiteWords(s.kite,twa,awa)
    kitePad.setAttribute('aria-pressed',String(s.kite.up))
  }
  // Main and jib together, on the same pad as the trapeze of the small boats.
  // Tours, races and drills go with everything up.
  const sailRoom=()=>reefs(s.boat)&&!s.launch&&cruise&&!guide&&!race&&!practising
  function trimSails(value:string){
    // Nobody hoists with the lines on.
    if(!moored(s))s.rig.plan=planOf(value)
    lastUi=-500
  }
  function sailReadout(){
    if(!reefs(s.boat))return
    const room=sailRoom()&&!moored(s)
    if(!room&&!s.berth&&s.rig.plan!=='full')s.rig=hoisted()
    get('wire-pad').hidden=!room
    if(!room)return
    if(quickHarness.dataset.list!=='sails'){
      quickHarness.replaceChildren(...Object.entries(plans).map(([id,p])=>new Option(p.label,id)))
      quickHarness.setAttribute('aria-label','Izar, arriar o tomar rizos')
      quickHarness.dataset.list='sails'
    }
    if(quickHarness.value!==s.rig.plan)quickHarness.value=s.rig.plan
    const air=apparent(s,c)
    get('wire-mode').textContent='Velas · '+plans[s.rig.plan].label
    get('wire-level').textContent=s.fault==='halyard'?'Driza de mayor rota':rigWords(s.rig,air.angle,c.wind,s.heel,fleet[s.boat].maxHeel)
  }
  // Engine: in the docking lesson, and whenever the sails are down or on
  // their way up, since the main needs the bow close to the wind.
  const gas=get('gas'),lever=engineLever(gas)
  // Chain or rope for the next anchor, and the night at anchor if there is one.
  let rode:Rode=shelved('ria-fondeo')==='rope'?'rope':'chain',aft=false
  let vigil:Watch|undefined,dawn:{until:number,title:string,hint:string}|undefined
  const free=()=>cruise&&!guide&&!race&&!practising&&!s.launch
  const sternward=():[number,number,number]=>{const end=roller(s,true);return [end.x,end.z,tide.level]}
  function motorReadout(){
    const setting=s.rig.plan==='down'||s.rig.main<plans[s.rig.plan].main-.005
    const room=!!s.berth||sailRoom()&&(setting||!!s.anchor)
    if(!room&&s.engine){
      s.engine=undefined
      gas.value='0'
    }
    if(room&&!s.engine)s.engine={...idle(),lever:detent(+gas.value/100)}
    get('engine-pad').hidden=!room
    if(!room)return
    lever.draw()
    get('engine-state').textContent=leverWords(s.engine)
    gas.setAttribute('aria-valuetext',leverWords(s.engine))
    const order=s.berth&&lineOrder(s)
    const ground=s.berth||s.anchor||s.rig.plan!=='down'?undefined:groundAt(s.x,s.z,tide.level),wait=ground&&refusal(s,ground,rode)
    get('chain').hidden=!s.anchor
    const kedge=s.anchor?.second,last=!!s.anchor&&s.anchor.goal-5<s.anchor.depth+1
    const line=s.anchor?.rode==='rope'?'cabo':'cadena'
    get('heave').textContent=kedge?.astern?'Levar popa':kedge?'Levar 2.ª':last?'Levar':'Cobrar'
    get('heave').setAttribute('aria-label',kedge?'Levar '+(kedge.astern?'el ancla de popa':'la segunda ancla'):last?'Levar el ancla':'Cobrar cinco metros de '+line)
    get('veer').setAttribute('aria-label','Largar cinco metros de '+line)
    get('chain').setAttribute('aria-label',kedge?'Cabos de las dos anclas':line==='cabo'?'Cabo del ancla':'Cadena del ancla')
    get('lay').hidden=!ground
    if(ground){
      get('rode').textContent='Con '+rodeNames[rode]
      get('lead').textContent=aft?'Por popa':'Por proa'
    }
    // Second anchor and night vigil: only in free sailing, once she lies to the first.
    const settled=!!s.anchor?.goal&&free()
    get('moor').hidden=!settled
    if(settled){
      const no=kedge?undefined:secondRefusal(s,c,groundAt(s.x,s.z,tide.level)),tired=vigil?undefined:awake(s)
      get('second').hidden=get('aft').hidden=!!kedge||!!vigil||!!s.anchor!.astern
      const aftNo=get('aft').hidden?undefined:sternRefusal(s,c,groundAt(...sternward()))
      get('aft').classList.toggle('off',!!aftNo)
      get('aft').textContent=aftNo?'De popa: '+aftNo[0].toLowerCase()+aftNo.slice(1):'Ancla de popa'
      get('second').classList.toggle('off',!!no)
      get('second').textContent=no??'Segunda ancla'
      get('sleep').classList.toggle('off',!!tired)
      get('sleep').textContent=vigil?'Despertar':'Pasar la noche'
      get('sleep').setAttribute('aria-label',vigil?'Despertar':tired?'Pasar la noche · '+tired:'Pasar la noche al ancla')
    }
    get('line-order').hidden=!order&&!ground
    get('line-order').classList.toggle('off',!!wait)
    if(order||ground)get('line-order').textContent=order?order.label:wait??'Fondear'
  }
  // The generic handler of every slider claims oninput further down.
  gas.addEventListener('input',()=>{
    if(s.engine)s.engine.lever=detent(+gas.value/100)
    lastUi=-500
  })
  gas.onchange=()=>{if(!detent(+gas.value/100))gas.value='0'}
  press(get('line-order'),()=>{
    if(!paused&&s.berth)lineOrder(s)?.run()
    else if(!paused&&!s.anchor&&s.rig.plan==='down'){
      const ground=groundAt(s.x,s.z,tide.level)
      if(!refusal(s,ground,rode))dropAnchor(s,ground,rode,aft)
    }
    lastUi=-500
  })
  press(get('lead'),()=>{
    aft=!aft
    lastUi=-500
  })
  press(get('aft'),()=>{
    const ground=groundAt(...sternward())
    if(!paused&&free()&&s.anchor&&!s.anchor.second&&!s.anchor.astern&&!sternRefusal(s,c,ground))layStern(s,ground)
    lastUi=-500
  })
  press(get('rode'),()=>{
    rode=rode==='rope'?'chain':'rope'
    try{localStorage.setItem('ria-fondeo',rode)}catch{}
    lastUi=-500
  })
  for(const [id,metres] of [['heave',-5],['veer',5]] as const)press(get(id),()=>{
    if(!paused)windlass(s,metres)
    // Hands on the windlass: the night is over.
    vigil=undefined
    lastUi=-500
  })
  press(get('second'),()=>{
    const ground=groundAt(s.x,s.z,tide.level)
    if(!paused&&free()&&s.anchor&&!s.anchor.second&&!secondRefusal(s,c,ground))laySecond(s,c,ground)
    lastUi=-500
  })
  press(get('sleep'),()=>{
    if(vigil)vigil=undefined
    else if(!paused&&free()&&!awake(s)){
      vigil=turnIn(s,+get('wind').value,+get('wind-from').value)
      dawn=undefined
    }
    lastUi=-500
  })
  if(!galicia){
    get('stream').value='off'
    get('stream').disabled=true
  }
  // Tidal stream at the anchorage, only sailing free and only in the Rías. It
  // turns with the clock of the night.
  let inflow:{x:number,z:number,at:ReturnType<typeof floodAt>}|undefined
  function tideRuns(dt:number){
    const turn=galicia&&free()&&s.anchor?get('stream').value as Turn:'off'
    if(turn==='off'&&!c.stream)return
    if(!inflow||Math.hypot(s.x-inflow.x,s.z-inflow.z)>120)inflow={x:s.x,z:s.z,at:floodAt(land,s.x,s.z)}
    c.stream=s.anchor?easeStream(c.stream,turn==='off'?undefined:streamNow(inflow.at,turn,hoursIn(vigil)),dt):undefined
  }
  // The night moves the same controls the player would: wind, direction and sky.
  function setting(id:string,value:string){
    const control=get(id) as HTMLInputElement
    if(control.value===value)return
    control.value=value
    if(id==='light')control.dispatchEvent(new Event('change'))
    else sync()
  }
  function nightfall(){
    if(!vigil)return
    const now=forecast(vigil)
    setting('light',now.light)
    setting('wind',String(now.wind))
    setting('wind-from',String(now.from))
    if(!now.done)return
    dawn={until:s.time+12,...morning(vigil)}
    vigil=undefined
  }
  // Real weather: today's MeteoGalicia forecast moves the same controls, hour
  // by hour, while the player sails free. The file is a daily summary that the
  // server leaves beside the game; the key never reaches the browser.
  recall('real-weather','ria-tiempo-real')
  let report:Report|undefined,reportDay='',reportBusy=false,realChecked=-Infinity
  let realSea:number|undefined,seaEased=0,realArea:string|undefined,realGap=20000
  // Where the report was last applied: from there the wind changes little by little.
  let realAt:{x:number,z:number}|undefined
  const realNote=get('real-now')
  const wantsReal=()=>galicia&&get('real-weather').value==='on'
  const following=()=>wantsReal()&&!!report&&free()&&!vigil
  function realSay(text:string){
    if(realNote.textContent!==text)realNote.textContent=text
    realNote.hidden=!text
  }
  function realOff(why:string){
    get('real-weather').value='off'
    heavens.clock()
    nameNight()
    assistance()
    realSay(why)
  }
  async function realFetch(){
    const day=new Date().toISOString().slice(0,13)
    if(reportBusy||report&&reportDay===day)return
    reportBusy=true
    try{
      const answer=await fetch(reportFile+'?h='+day.replace(/\D/g,''),{cache:'no-cache'})
      const read=answer.ok?readReport(await answer.json()):undefined
      if(read)report=read
    }catch{}
    // A failed refresh keeps the last report until the next hour.
    if(report)reportDay=day
    reportBusy=false
    if(!wantsReal())return
    if(!report)return realOff('Ahora no se puede leer el parte de MeteoGalicia. Sigues con el tiempo que tenías.')
    realChecked=-Infinity
    realWeather(performance.now())
  }
  function realWeather(now:number){
    if(!wantsReal())return
    const near=!!realAt&&Math.hypot(s.x-realAt.x,s.z-realAt.z)<2000
    if(now-realChecked<realGap&&(near||!realAt))return
    realChecked=now
    realGap=20000
    if(!report||reportDay!==new Date().toISOString().slice(0,13)){
      realFetch()
      if(!report)return
    }
    const at=Date.now(),area=areaAt(report,s.x,s.z,realArea),current=nowIn(area,at)
    if(!current)return realOff('El parte de MeteoGalicia no llega hasta esta hora. Sigues con el tiempo que tenías.')
    realArea=area.id
    const swell=seaFor(report,area,at)
    realSea=swell===null?undefined:swell/nominalSwell
    const words=wordsFor(current,area.port)
    realSay('Ahora en '+areas[area.id].name+': '+words[0].toLowerCase()+words.slice(1)+'.'+(current.knots>strongest+.5?' El juego llega hasta '+strongest+' nudos.':''))
    assistance()
    // Tours, races, lessons and a night at anchor keep their own weather.
    if(!following()){
      realAt=undefined
      return
    }
    const want=controlsFor(current,at),shown={wind:+get('wind').value,from:+get('wind-from').value}
    // Sailing into another zone, or into the next hour, the wind comes round slowly.
    const air=near?easeWind(shown,want):want
    if(air.wind!==want.wind||air.from!==want.from)realGap=3000
    realAt={x:s.x,z:s.z}
    heavens.clock(at)
    nameNight()
    setting('light',want.light)
    setting('wind',String(air.wind))
    setting('wind-from',String(air.from))
    const level=get('tide') as unknown as HTMLSelectElement
    if(want.tide&&level.value!==want.tide){
      level.value=want.tide
      level.dispatchEvent(new Event('change'))
    }
  }
  get('real-weather').onchange=()=>{
    try{localStorage.setItem('ria-tiempo-real',get('real-weather').value)}catch{}
    realChecked=-Infinity
    realAt=undefined
    if(wantsReal()){
      realSay('Leyendo el parte de MeteoGalicia…')
      realWeather(performance.now())
    }else{
      realSay('')
      heavens.clock()
      nameNight()
      assistance()
    }
  }
  // Two winches: hold to haul, tap to let the turns go.
  // Repetición: coloca cada muestra en el barco y al salir devuelve el de verdad.
  const log=logbook()
  let real:{s:typeof s,c:typeof c,rivals:{s:typeof s,tiller:number}[]}|undefined
  const replay=replayBar(log,{
    show(at){log.read(at,s,c,race);invalidate()},
    leave(){
      if(!real)return
      Object.assign(s,real.s)
      Object.assign(c,real.c)
      real.rivals.forEach((r,i)=>{
        if(!race)return
        Object.assign(race.rivals[i].s,r.s)
        race.rivals[i].c.tiller=r.tiller
      })
      real=undefined
      previous=performance.now()
      lastUi=-500
      invalidate()
    }
  })
  function watchBack(){
    if(replay.active)return
    schoolMenu(false)
    settings.open=false
    get('replay-short').hidden=replay.ready
    if(!replay.ready){
      schoolMenu(true)
      return
    }
    keep()
    release()
    magnify(false)
    if(scenic)showLandscape(false)
    paused=true
    pauseTools()
    real={s:{...s},c:{...c},rivals:race?.rivals.map(r=>({s:{...r.s},tiller:r.c.tiller}))??[]}
    if(onboard||closeUp)showBoat(false)
    replay.open(race?.player.leg===4?log.length:30)
  }
  get('watch').onclick=get('race-watch').onclick=watchBack
  // La mejor regata de este dispositivo navega al lado como barco fantasma.
  const run=trail()
  let best=readGhost(shelved(ghostKey)),verdictLine=''
  function shelved(key:string){try{return localStorage.getItem(key)}catch{return null}}
  function raceDone(finish:number){
    const next=run.finished(finish)
    verdictLine=next||best?compare(finish,best):''
    if(!next||best&&best.finish<=finish)return
    best=next
    try{localStorage.setItem(ghostKey,JSON.stringify(next))}catch{}
  }
  const ghost=()=>race&&best&&get('ghost').value==='on'&&(race.player.leg<4||replay.active)?ghostAt(best,s.time):undefined
  const letGo:Record<Side,boolean>={port:false,starboard:false}
  let hauling:Side|undefined
  const deckHands=deckTouch(get('deck-pads'),{
    free(side){letGo[side]=true},
    haul(side){if(side)letGo[side]=false;hauling=side},
    bitten:side=>!!s.deck&&s.deck[side]>=.05
  })
  function deckWork(dt:number){
    if(!s.deck)return
    const wind=apparent(s,c).angle
    if(hauling&&!letGo[hauling])haul(s.deck,hauling,wind,dt)
    runOut(s.deck,letGo,dt)
  }
  function deckReadout(){
    get('deck-pads').hidden=!s.deck
    if(!s.deck)return
    const lee=leeSide(apparent(s,c).angle),order='task' in mission.score?mission.score.task:''
    for(const side of ['port','starboard'] as const){
      const pull=s.deck[side],mine=order.includes(sideName(side))
      deckHands.show(side,pull,pull<.05?'suelta':side!==lee&&pull>.4?'acuartela':pull>.8?'cazada':'a medias',
        mine&&order.includes('mordaza')?'Suelta':mine&&order.includes('Tira')?'Tira y aguanta':'')
    }
  }
  function quickList(from:HTMLElement,label:string){
    quickHarness.replaceChildren(...Array.from(from.children,option=>option.cloneNode(true)))
    quickHarness.setAttribute('aria-label',label)
    quickHarness.dataset.list='body'
  }
  harness.onchange=()=>trimWire(harness.value)
  quickHarness.onchange=()=>reefs(s.boat)?trimSails(quickHarness.value):s.boat==='ilca'?trimWeight(quickHarness.value):trimWire(quickHarness.value)
  const helmTitle=()=>fleet[s.boat].wheel?'Rueda':'Caña'
  function boatDetails(){
    const model=fleet[s.boat]
    hullReadout(s.damage)
    selectBoat.value=s.launch?launchCard:s.boat
    pad.show(inspecting&&s.launch?pilotControl():undefined)
    get('foil').hidden=s.boat!=='ilca'
    get('kite-locker').hidden=s.boat!=='j80'
    get('sail-locker').hidden=!isRigged(s.boat)
    showSails(s.boat)
    get('trapeze').hidden=s.boat!=='cat16'
    get('wire-pad').hidden=reefs(s.boat)&&!sailRoom()
    if(s.boat==='cat16'){quickList(harness,'Cambiar trapecio');trimWire(harness.value)}
    if(s.boat==='ilca'){quickList(weightList,'Mover el peso');trimWeight(weightList.value)}
    trimBoard()
    const metres=(n:number)=>n.toFixed(2).replace('.',',')
    get('boat-info').textContent='Casco '+metres(model.length)+' × '+metres(model.beam)+' m · '+
      (model.wheel?'Doble rueda':s.boat==='ilca'?'Solo mayor':s.boat==='cat16'?'Dos patines · Dos timones':'Caña')+
      (!cruise||guide?' · Cambiar inicia navegación libre':'')
    if(s.launch)get('boat-info').textContent='Semirrígida de 9,30 m con cuatro fuerabordas. Volante, palanca y velocidad máxima: de paseo, a fondo o volando. Elige un velero para volver a la vela.'
    document.body.classList.toggle('wheeled',model.wheel)
    get('drill').querySelector('small')!.textContent=s.boat==='cat16'?'Vuelca el Cat 16 y ponlo derecho':'Vuelca un ILCA y ponlo derecho'
    paintCameras()
    get('helm-name').textContent=helmTitle()
    get('tiller').setAttribute('aria-label',helmTitle())
    get('take').textContent=model.wheel?'Tomar la rueda':'Tomar la caña'
  }
  let paused=false,onboard=false,elapsed=0,previous=performance.now(),lastUi=-500
  const pad=launchPad(s,()=>!!arcade||opening||paused||settings.open||document.body.classList.contains('scenic')||!get('chart-panel').hidden,gear=>{motoring=gear;keep()})
  const outboards=launchSound(output)
  const welcome=createWelcome()
  get('device').textContent=backend+' · Modelo experimental'
  let guide:ReturnType<typeof createGuide>|undefined
  let rate=1,arrived:Tour|undefined,stopover=false
  const auto=()=>!s.capsize&&(!!guide||!!s.deck||!!s.berth||(cruise||!!race)&&get('assist').value==='auto')
  const trimButton=get('quick-trim')
  function assistance(){
    get('assist').disabled=!!guide
    get('wind').disabled=get('wind-from').disabled=!!race||following()
    get('light').disabled=get('tide').disabled=following()
    get('race-wind').hidden=!race
    get('sheet').disabled=auto()
    trimButton.hidden=!cruise&&!race
    trimButton.disabled=!!guide
    trimButton.setAttribute('aria-pressed',String(auto()))
    trimButton.title=guide?'El piloto trima la mayor':auto()?'Volver al trimado manual':'Activar mayor automática'
    get('playback').hidden=get('take').hidden=!guide
    rateTools()
    for(const id of ['ria','open-course','buoy','tack','deck','dock','mob'])get(id).hidden=!!guide
    document.body.classList.toggle('auto',auto())
  }
  function changeAssist(){
    assistance()
    if(auto())get('sheet').value=String(coach(s,c).sheet)
    sync()
    lastUi=-500
  }
  get('assist').onchange=changeAssist
  press(trimButton,()=>{
    if(guide||!cruise&&!race)return
    get('assist').value=auto()?'manual':'auto'
    changeAssist()
  })
  // The sliders hold the wind out on open water. The boat sails in what the
  // land leaves of it, on tours and races too. Drills keep a steady wind. The
  // breeze of the hour only blows when sailing free: a night at anchor has its
  // own weather, and the real forecast already counts it.
  let lee=openWater(),leeTime=0,leeSaid='',leeUntil=0
  let warm=noBreeze()
  const relief=()=>get('relief-wind').value==='on'
  const sheltering=()=>cruise&&!race&&!practising&&relief()
  const warming=()=>free()&&!vigil&&!wantsReal()&&get('thermal').value==='on'
  const raceBreeze=raceAir(land,relief)
  const chosen=()=>({wind:+get('wind').value,from:+get('wind-from').value})
  const blowing=()=>{const {wind,from}=chosen();return warming()?joined(wind,from,warm):{wind,from}}
  function breathe(dt:number){
    if(!sheltering()&&!warming()){
      if(lee.factor!==1||lee.shift||lee.shelter||lee.funnel||warm.x||warm.z){lee=openWater();warm=noBreeze();Object.assign(c,chosen())}
      return
    }
    leeTime+=dt
    if(leeTime<.25)return
    warm=warming()?waft(warm,thermal(land,s.x,s.z,get('light').value,chosen().wind,galicia?235:undefined),leeTime):noBreeze()
    const {wind,from}=blowing()
    lee=sheltering()?settle(lee,landWind(land,s.x,s.z,from,s.time),leeTime):openWater()
    leeTime=0
    Object.assign(c,felt(wind,from,lee))
  }
  // Said once on entering each kind of water, then out of the way.
  function leeNote(){
    const air=blowing()
    const words=(sheltering()?leeWords(lee,air.wind,air.from):undefined)??breezeWords(warm,get('light').value)
    // A restart takes the clock back: the last note must not outlive it.
    if(leeUntil>s.time+9){leeSaid='';leeUntil=0}
    if((words?.title??'')!==leeSaid&&s.time>leeUntil+(words?0:20)){
      leeSaid=words?.title??''
      if(words)leeUntil=s.time+9
    }
    return words&&s.time<leeUntil?words:undefined
  }
  recall('relief-wind','ria-abrigo')
  recall('thermal','ria-brisa')
  recall('ghost','ria-fantasma')
  get('relief-wind').onchange=()=>{
    lee=openWater()
    sync()
    lastUi=-500
    try{localStorage.setItem('ria-abrigo',get('relief-wind').value)}catch{}
  }
  get('thermal').onchange=()=>{
    warm=noBreeze()
    sync()
    lastUi=-500
    try{localStorage.setItem('ria-brisa',get('thermal').value)}catch{}
  }
  get('ghost').onchange=()=>{try{localStorage.setItem('ria-fantasma',get('ghost').value)}catch{}}
  function sync(){
    const control=+get('tiller').value/100
    c.tiller=control*steeringSign(s.boat)
    c.sheet=+get('sheet').value
    if(race){
      const open=raceWind(s.time)
      Object.assign(c,race.air(s,s.time))
      get('wind').value=String(open.wind)
      get('wind-from').value=String(open.from)
    }else{
      const {wind,from}=blowing()
      Object.assign(c,sheltering()?felt(wind,from,lee):{wind,from})
    }
    get('t').textContent=c.tiller===0?'Centro':Math.round(Math.abs(c.tiller)*100)+'% '+(control<0?'Bab.':'Estr.')
    get('wheel').style.transform='rotate('+control*2.36+'rad)'
    get('lever').style.transform='rotate('+c.tiller*.76+'rad)'
    get('rope').style.setProperty('--hauled',(88-c.sheet)*2.6+'px')
    get('grip').style.top=(17+65*(1-c.sheet/88))+'%'
    get('m').textContent=c.sheet+'°'
    const open=race?raceWind(s.time):chosen()
    get('kw').textContent=Number(open.wind.toFixed(1)).toLocaleString('es-ES')+' kn'
    get('df').textContent=bearingLabel(open.from)
    if(settings.open)refreshSettings()
    get('wind-report').textContent=open.wind?'Viento del '+bearingLabel(open.from)+' · Sopla hacia '+flowLabel(open.from)+(warming()?breezeNote(warm,get('light').value):''):'Viento real en calma'
  }
  // Releasing the pilot keeps the hull, sails, view, wind and track intact.
  // Never spend leftover accelerated time with the player's hand on the helm.
  function takeOver(){
    if(!guide)return
    stopover=false
    guide=undefined
    boatDetails()
    rate=1
    elapsed=0
    previous=performance.now()
    get('sheet').value=String(c.sheet)
    get('tiller').value='0'
    assistance()
    sync()
    lastUi=-500
  }
  get('take').onclick=takeOver
  function rateTools(){
    get('rate').textContent='×'+rate
    for(const [key,step] of [['rate',1],['slower',-1]] as const){
      const button=get(key),next=changeRate(rate,step)
      button.disabled=next===rate
      button.title=button.disabled?(step===1?'Avance máximo':'Tiempo normal'):
        (step===1?'Acelerar':'Ralentizar')+' el paseo a ×'+next
      button.setAttribute('aria-label','Tiempo ×'+rate+' · '+button.title)
    }
  }
  function pace(step:-1|1){
    if(!guide)return
    rate=changeRate(rate,step)
    previous=performance.now()
    rateTools()
  }
  get('rate').onclick=()=>pace(1)
  get('slower').onclick=()=>pace(-1)
  for(const el of document.querySelectorAll<HTMLInputElement>('input:not(#volume):not(#board)')) el.oninput=()=>{
    const value=el.value
    takeOver()
    el.value=value
    sync()
  }
  const steer=(n:number)=>{
    if(n)takeOver()
    get('tiller').value=String(n*steeringSign(s.boat))
    sync()
  }
  get('arc').addEventListener('pointerdown',takeOver)
  const center=()=>steer(0)
  for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])get('tiller').addEventListener(event,center)
  let previousGrip:number|undefined,turn=0
  const releaseHelm=drag('arc',(x,y,h)=>{
    if(!fleet[s.boat].wheel){
      steer(Math.round(100*Math.atan2(x,Math.max(1,(.84-y)*h))/.76))
      return
    }
    // Unwrap a finger's rotation around the hub even across ±180 degrees.
    const up=(.5-y)*h
    if(Math.hypot(x,up)<h*.08)return
    const a=Math.atan2(x,up)
    if(previousGrip!==undefined){
      turn=Math.max(-2.36,Math.min(2.36,turn+wheelDelta(previousGrip,a)))
      steer(-Math.round(100*turn/2.36))
    }
    previousGrip=a
  },()=>{previousGrip=undefined;turn=0;center()})
  // A touch on its own cannot change the trim. Haul in successive strokes.
  let purchase:{y:number,sheet:number}|undefined
  const releaseSheet=drag('rope',(_,y)=>{
    if(auto())return
    if(!purchase)purchase={y,sheet:c.sheet}
    const angle=purchase.sheet-(y-purchase.y)*96
    get('sheet').value=String(Math.round(angle))
    if(angle<0||angle>88)purchase={y,sheet:+get('sheet').value}
    sync()
  },()=>{purchase=undefined})
  function release(){releaseHelm();releaseSheet();center()}
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',()=>{
    release()
    previous=performance.now()
  })
  window.addEventListener('keydown',e=>{
    if(arcade||opening||scenic||s.capsize||settings.open||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')steer((e.key==='ArrowLeft'?-100:100)*steeringSign(s.boat))
    // With the engine on, up and down move its lever and N goes to neutral.
    if(s.engine){if(!e.key.match(/^Arrow[LR]/))lever.key(e)}
    else if(!auto()&&(e.key==='ArrowUp'||e.key==='ArrowDown')){get('sheet').value=String(c.sheet+(e.key==='ArrowUp'?-2:2));sync()}
  })
  window.addEventListener('keyup',e=>{if(!get('chart-panel').hidden)return;if(['ArrowLeft','ArrowRight'].includes(e.key))center()})
  const swim=get('rescue-action')
  function stopStroke(){rescuePress(s,false)}
  function pressStroke(){if(!paused)rescuePress(s,true)}
  swim.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    swim.setPointerCapture(e.pointerId)
    pressStroke()
  }
  swim.onpointerup=swim.onpointercancel=swim.onlostpointercapture=stopStroke
  swim.onkeydown=e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)pressStroke()}
  }
  swim.onkeyup=stopStroke
  swim.onclick=e=>{if(e.detail===0){pressStroke();stopStroke()}}
  window.addEventListener('blur',stopStroke)
  document.addEventListener('visibilitychange',stopStroke)
  function rescueTools(){
    const r=s.capsize
    document.body.classList.toggle('overboard',!!r)
    get('rescue').hidden=!r
    if(!r)return
    const [title,hint,action]=rescueCue(r,s.boat)
    if(get('rescue-title').textContent!==title){
      get('rescue-title').textContent=title
      get('rescue-tip').textContent=hint
    }
    swim.hidden=get('rescue-note').hidden=!action
    swim.disabled=paused
    swim.textContent=action
    swim.dataset.stage=r.phase
  }
  function pauseTools(){
    rescueTools()
    landscape.hidden=!paused||inspecting
    if(landscape.hidden&&scenic)showLandscape(false)
    get('pause').classList.toggle('resume',paused)
    get('pause').title=paused?'Seguir':'Pausa'
    get('pause').textContent=paused?'Seguir':'Pausa'
  }
  function inspection(open:boolean){
    closeUp=rigView=railView=portrait=false
    inspecting=open
    pauseTools()
    document.body.classList.toggle('inspect',open)
    helmView(open,steer)
    paintCameras()
  }
  function showRail(open:boolean){
    magnify(false)
    onboard=true
    inspection(false)
    railView=open
    paintCameras()
    orient()
    settings.open=false
  }
  function showBoat(open:boolean,fitting=false,crewView=false){
    magnify(false)
    onboard=false
    inspection(false)
    closeUp=open
    rigView=open&&fitting
    portrait=open&&crewView
    orient(portrait?-15:rigView?-27:open?53:s.launch?0:14)
    paintCameras()
    document.querySelector('details')!.open=false
  }
  // The round button of the top bar goes through every camera in turn. Its
  // list stays open for a moment, to jump straight to any of them.
  let cinema:ReturnType<typeof cinemaEntry>|undefined
  const cameraList=get('cameras')
  const shot=():Shot=>inspecting?'helm':railView?'bow':portrait?'crew':rigView?'rig':closeUp?'boat':onboard?'aboard':'chase'
  const viewLabel=(id:Shot)=>s.launch&&id==='helm'?'Patrón':shotName(id,s.boat)
  function paintCameras(){
    const now=shot(),name=viewLabel(now)
    get('view').textContent=name
    get('view').title='Cambiar de cámara'
    get('view').setAttribute('aria-label','Cambiar de cámara · Ahora, '+name)
    get('view').classList.toggle('changed',now!=='chase')
    for(const button of cameraList.querySelectorAll<HTMLButtonElement>('button[data-shot]')){
      const id=button.dataset.shot as Shot
      button.textContent=viewLabel(id)
      button.setAttribute('aria-pressed',String(id===now))
    }
  }
  function look(to:Shot){
    if(to==='chase')showBoat(false)
    else if(to==='bow')showRail(true)
    else if(to==='aboard'||to==='helm'){
      magnify(false)
      if(to==='helm')release()
      onboard=true
      inspection(to==='helm')
      orient()
      settings.open=false
    }else showBoat(true,to==='rig',to==='crew')
  }
  let listTimer=0
  function listCameras(open:boolean){
    clearTimeout(listTimer)
    if(open)cinema?.check()
    cameraList.hidden=!open
    get('view').setAttribute('aria-expanded',String(open))
    // En pausa dura más, para componer la foto. Al final se recoge: debajo
    // quedan la carta y el botón de quitar los mandos.
    if(open)listTimer=window.setTimeout(()=>{
      if(cameraList.contains(document.activeElement)&&cameraList.querySelector(':focus-visible'))listCameras(true)
      else listCameras(false)
    },paused?12000:3600)
  }
  for(const button of cameraList.querySelectorAll<HTMLButtonElement>('button[data-shot]'))button.onclick=()=>{
    look(button.dataset.shot as Shot)
    listCameras(true)
  }
  get('view').onclick=()=>{
    schoolMenu(false)
    let to=nextShot(shot())
    // The replay has nobody to hand the tiller to.
    while(to==='helm'&&replay.active||s.launch&&to==='rig')to=nextShot(to)
    look(to)
    listCameras(true)
  }
  canvas.addEventListener('pointerdown',()=>listCameras(false))
  settings.addEventListener('toggle',()=>{if(settings.open)listCameras(false)})
  get('pause').onclick=()=>{
    if(replay.active){replay.toggle();return}
    paused=!paused
    if(paused)stopStroke()
    if(!cameraList.hidden)listCameras(paused)
    if(!paused){clearArrival();stopover=false}
    previous=performance.now()
    pauseTools()
  }
  const routeLabels=Array.from(routes.querySelectorAll('button'),b=>[b,b.querySelector('strong')!.textContent??''] as const)
  function clearArrival(){
    arrived=undefined
    get('next-leg').hidden=true
    for(const [button,label] of routeLabels){
      button.querySelector('strong')!.textContent=label
      button.classList.remove('next-leg')
    }
  }
  function continuation(id:string,label:string){
    const button=get(id)
    button.querySelector('strong')!.textContent=label
    button.classList.add('next-leg')
    get('next-leg').hidden=false
  }
  function setPractice(active:boolean){
    practising=active
    get('tack').querySelector('strong')!.textContent=active?'Terminar práctica':'Practicar virada'
    get('tack').setAttribute('aria-pressed',String(active))
    get('ria').setAttribute('aria-pressed',String(!active))
  }
  // A move from a lesson or a race enables the full fleet. Test that
  // exact pose at the new clock time, restoring the current scene on cancel.
  function checkDeparture(p:Point,id=s.boat,time=s.time,heading=s.heading,board=s.board){
    const changed=!extraTraffic||time!==s.time
    if(changed)ferry(time,false,s.chop,true,c)
    try{
      const issue=changed?departureProblem(p,id,land,tide.level,obstacles,[],board):''
      return issue||contact({...start(id),...p,heading,board},land,obstacles,tide.level)
    }finally{
      if(changed)ferry(cruise?s.time:-1,false,s.chop,extraTraffic,c)
    }
  }
  function moveTo(p:Point){
    release()
    if(guide)takeOver()
    enterRace()
    cruise=extraTraffic=true
    clearArrival()
    stopover=false
    setPractice(false)
    for(const id of ['regatta','buoy'])get(id).setAttribute('aria-pressed','false')
    if(!s.launch)preferred=s.boat
    custom={name:chartPlace.text,x:p.x,z:p.z,look:s.heading,course:s.heading}
    chartPlace.dataset.x=String(p.x)
    chartPlace.dataset.z=String(p.z)
    if(!chartPlace.parentElement)place.add(chartPlace)
    chartPlace.selected=true
    // Travel is neither a repair nor a clock reset. Keep the sea phase,
    // the sailor's settings and the integrity history of each boat.
    Object.assign(s,p,{risk:0,capsize:undefined,yaw:0,speed:0,sway:0,heel:0,leeway:0,aback:0,jibBack:0,
      pitchHit:0,rollHit:0,grounded:false,aground:undefined,kicked:0})
    lastStrike=undefined
    lastPush=hitTime=-Infinity
    get('recover').hidden=true
    visit=undefined
    watch.reset()
    calmSea()
    magnify(false)
    inspection(false)
    orient()
    rate=1
    elapsed=0
    previous=performance.now()
    lastUi=lastSight=-500
    boatDetails()
    assistance()
    sync()
    ferry(s.time,true,s.chop,true,c)
    updateChart(s,c,true,undefined,tide.level,s.heading)
  }
  function startFrom(site:number){
    place.value=String(site)
    reset('ria')
  }
  const openZones=zonesScreen({start(name){
      const chart=get('chart-panel') as unknown as HTMLDialogElement
      if(chart.open)get('chart-close').click()
      startFrom(starts.findIndex(p=>p.name===name))
    },boat:()=>({boat:s.launch?preferred:s.boat,launch:s.launch?.gear})})
  for(const id of ['open-zones','change-zone'])get(id).onclick=()=>{
    settings.open=false
    schoolMenu(false)
    openZones()
  }
  get('choose-place').onclick=()=>{
    settings.open=false
    updateChart.openTravel()
  }
  let mending=false
  const stepped=()=>['deck','dock','mob','noche'].includes(mission.score.mode)||isLesson(mission.score.mode)
  const course=installCourse(id=>reset(id))
  get('open-course').onclick=()=>{
    schoolMenu(false)
    course.open()
  }
  // PER training: the game waits on the view that orbits the boat.
  let perWasPaused=false
  const per=installPer({onScreen,orient,boat:()=>s.boat,windward:()=>s.boom<0?1:-1,
    setBoat(id){selectBoat.value=id;selectBoat.onchange!(new Event('change'))},
    enter(){
      if(!cruise||guide)reset('ria')
      perWasPaused=paused
      paused=true
      stopStroke()
      pauseTools()
      showBoat(true)
    },
    leave(){
      showBoat(false)
      paused=perWasPaused
      previous=performance.now()
      pauseTools()
    }})
  get('open-per').onclick=()=>{
    schoolMenu(false)
    per.open()
  }
  // PER crossings: both boats are placed by hand on a stopped game, and
  // the player's boat and wind come back as they were.
  let perKept:{s:typeof s,c:typeof c,paused:boolean}|undefined
  const perOther=otherBoat(scene,seaGrid,()=>tide.level),perFleet=daylightFleet(scene,seaGrid,()=>tide.level,perOther)
  const perAudio=()=>output.running&&output.level?output.graph:undefined
  const stage={
    enter(){
      if(!cruise||guide)reset('ria')
      perKept={s:{...s},c:{...c},paused}
      paused=true
      stopStroke()
      pauseTools()
      showBoat(false)
    },
    leave(){
      if(perKept){
        Object.assign(s,perKept.s)
        Object.assign(c,perKept.c)
        paused=perKept.paused
      }
      perKept=undefined
      orient(14)
      previous=performance.now()
      pauseTools()
    }}
  const crossings=installCrossings({state:()=>s,input:()=>c,orient,seen,back:()=>per.open(),
    other:(pose,from,wind)=>perOther.show(pose,s,from,wind),vessel:(list,buoys)=>perFleet.draw(list,s,buoys),audio:perAudio,...stage})
  // PER day shapes and sound signals, on the same stopped game.
  const signals=installSignals({state:()=>s,input:()=>c,fleet:perFleet,film,back:()=>per.open(),
    audio:perAudio,listen:()=>output.enable(),sky:()=>get('light').value,
    setSky(light){
      get('light').value=light
      get('light').dispatchEvent(new Event('change'))
    },...stage})
  // Night sailing: lessons on the same stopped game, and a passage that is sailed.
  const dimmed={full:1,now:-1}
  const nocturne=installNight({state:()=>s,input:()=>c,film,ground:land,
    enter(){stage.enter();finer(true)},
    leave(){stage.leave();finer(false)},
    view:nightView(scene,seaGrid,()=>tide.level),
    dim(share){
      // Each change of hour writes its own exposure: dim that one, once.
      if(renderer.toneMappingExposure!==dimmed.now)dimmed.full=renderer.toneMappingExposure
      renderer.toneMappingExposure=dimmed.now=dimmed.full*share
    },
    sky:()=>get('light').value,
    setSky(light){
      get('light').value=light
      get('light').dispatchEvent(new Event('change'))
    },
    sail:()=>reset('noche'),
    passage:()=>!cruise&&!race&&mission.score.mode==='noche'?mission as ReturnType<typeof nightPassage>:undefined})
  get('open-noche').onclick=()=>{
    schoolMenu(false)
    nocturne.open()
  }
  // Steering by the stars: a stopped game under the real night, with the
  // boat, the light and the camera given back as they were.
  let starKept:typeof perKept
  const starLessons=installStars({state:()=>s,input:()=>c,sky:starSky,
    show:heavens.show,spot:heavens.spot,under:heavens.under,
    // The eye stands astern of the boat, on the far side of what it looks at.
    look:(az,alt,fov)=>film((camera,at,level)=>lookPast(camera,at,level,az,alt,fov)),
    enter(){
      if(!cruise||guide)reset('ria')
      starKept={s:{...s},c:{...c},paused}
      finer(true)
      paused=true
      stopStroke()
      pauseTools()
      showBoat(false)
    },
    leave(){
      film()
      finer(false)
      heavens.hide()
      if(starKept){
        Object.assign(s,starKept.s)
        Object.assign(c,starKept.c)
        paused=starKept.paused
      }
      starKept=undefined
      orient(14)
      previous=performance.now()
      pauseTools()
    }})
  get('open-stars').onclick=()=>{
    schoolMenu(false)
    starLessons.open()
  }
  // Astrolabe: the same stopped game, seen from the helm and with the sky of the sight.
  const astrolabe=installAstrolabe({state:()=>s,input:()=>c,scene,film,back:()=>per.open(),
    sky(sight){
      const night=sight?.body==='polar',name=sight?'noon':get('light').value
      document.body.classList.toggle('dusk',night||['dawn','sunset','night','storm'].includes(name))
      if(night)return heavens.show(sight.utc,sight.at.lat,sight.at.lon)
      heavens.hide()
      change(name)
    },
    enter(){
      if(!cruise||guide)reset('ria')
      perKept={s:{...s},c:{...c},paused}
      paused=true
      stopStroke()
      pauseTools()
      look('helm')
      finer(true)
    },
    leave(){
      finer(false)
      if(perKept){
        Object.assign(s,perKept.s)
        Object.assign(c,perKept.c)
        paused=perKept.paused
      }
      perKept=undefined
      showBoat(false)
      previous=performance.now()
      pauseTools()
    }})
  // The sky screen: the game stops, the boat hides and the night is the real one.
  let skyWasPaused=true
  const firmament=installFirmament({...heavens,
    enter(){
      if(!cruise||guide)reset('ria')
      skyWasPaused=paused
      paused=true
      finer(true)
      stopStroke()
      pauseTools()
      showBoat(false)
    },
    leave(){
      paused=skyWasPaused
      finer(false)
      orient(14)
      previous=performance.now()
      pauseTools()
    }})
  get('open-sky').onclick=()=>{
    schoolMenu(false)
    firmament.open()
  }
  // PER chart work: the game rests under the chart, and at sea the boat is
  // sailed by hand through the binoculars.
  let chartKept:{s:typeof s,c:typeof c,paused:boolean,power:number}|undefined
  const chartLessons=installChartLessons({height:land,depth:depthAt,state:()=>s,input:()=>c,sight:()=>sight,seen,glass:magnify,back:()=>per.open(),
    enter(){
      if(!cruise||guide)reset('ria')
      chartKept={s:{...s},c:{...c},paused,power:lens.power}
      paused=true
      stopStroke()
      pauseTools()
      showBoat(false)
    },
    leave(){
      if(chartKept){
        Object.assign(s,chartKept.s)
        Object.assign(c,chartKept.c)
        paused=chartKept.paused
        lens.set(chartKept.power)
      }
      chartKept=undefined
      showBoat(false)
      previous=performance.now()
      pauseTools()
    }})
  let pier:ReturnType<typeof fendered>|undefined
  const stay=harbourStay()
  function reset(mode:'buoy'|'tack'|'deck'|'dock'|'mob'|'ria'|'regatta'|'noche'|LessonId,guided?:Tour){
    schoolMenu(false)
    rose.show(false)
    replay.close()
    log.clear()
    run.clear()
    verdictLine=''
    const site=starts[place.selectedIndex]??custom!
    if(mode==='ria'&&site===custom&&checkDeparture(site,preferred,0,site.course,1)){
      settings.open=false
      updateChart.openTravel('Salida ocupada · Elige otro punto')
      return
    }
    cruise=mode==='ria'
    setPractice(false)
    enterRace(mode==='regatta'?lineUp(undefined,raceBreeze):undefined)
    guide=undefined
    clearArrival()
    stopover=false
    impacts.reset()
    lastStrike=undefined
    lastPush=hitTime=-Infinity
    get('recover').hidden=true
    release()
    const windFrom=+get('wind-from').defaultValue
    mission=mode==='dock'?docking():mode==='noche'?nightPassage():mode==='mob'?overboardDrill():mode==='deck'?deckTack():mode==='sail'?trimming():mode==='gybe'?gybing():
      mode==='beat'?beating(windFrom):exercise(mode==='tack'?'tack':'buoy')
    for(const id of ['ria','buoy','tack','deck','dock','mob','regatta'])get(id).setAttribute('aria-pressed',String(id===mode))
    get('open-course').setAttribute('aria-pressed',String(isLesson(mode)))
    get('course-next').hidden=true
    get('result').textContent=''
    get('goal').textContent=''
    settings.open=false
    if(toursScreen.open)toursScreen.close()
    magnify(false)
    paused=onboard=false
    inspection(false)
    listCameras(false)
    elapsed=0
    previous=performance.now()
    lastUi=-500
    welcome.clear()
    Object.assign(s,race?startBoat():cruise?departureState(guided||motoring!==undefined?'j80':preferred,site):start(),mode==='deck'?deckStart(+get('wind-from').defaultValue):mode==='dock'?berthStart(+get('wind-from').defaultValue,...berthChoice()):
      mode==='mob'?overboardStart(+get('wind-from').defaultValue,preferred==='oceanis'?preferred:'j80'):
      mode==='noche'?passageStart():mode==='sail'?trimStart(windFrom):mode==='gybe'?gybeStart(windFrom):mode==='beat'?beatStart(windFrom):{})
    if(cruise&&!guided&&motoring!==undefined)s.launch=launched(motoring)
    stay.clear(s)
    pier=s.berth&&fendered(s.berth)
    mending=false
    letGo.port=letGo.starboard=false
    hauling=undefined
    const showGuest=guest&&cruise&&!guided&&site===starts[5]&&fauna.value==='on'
    watch.reset(showGuest?guest:undefined)
    calmSea()
    if(staged&&cruise&&!guided)trouble.reset(staged)
    visit=undefined
    extraTraffic=cruise&&!guided
    ferry(cruise?0:-1,true,1,extraTraffic)
    if(cruise&&contact(s,land,obstacles,tide.level))throw Error('Salida obstruida en '+site.name)
    // The orcas keep abeam or astern: from outside, on their side.
    if(showGuest&&guest==='orcas')orient(-22)
    else if(showGuest&&guest==='orcas-ataque')orient(-66)
    else if(showGuest){
      showRail(true)
      orient(180)
    }
    else orient(s.launch?0:race?12:guided?14:cruise?site.look-s.heading+12:0)
    for(const el of document.querySelectorAll<HTMLInputElement>('input:not(#volume)'))el.value=el.defaultValue
    // The controls are back to their defaults: the report goes in again at once.
    realAt=undefined
    realChecked=-Infinity
    guide=guided?createGuide(guided):undefined
    // From the cockpit, with a winch at either hand and the jib ahead.
    if(mode==='deck')look('helm')
    if(s.engine){
      get('wind').value='7'
      // Stern to she starts stopped, and the helm looks aft over the transom.
      const stern=s.berth?.way==='stern'
      gas.value=stern?'0':'28'
      orient(stern?198:18)
    }
    boatDetails()
    rate=guided?32:1
    if(guided||race){
      const wind=guided?.wind??breeze
      get('wind').value=String(wind.wind)
      get('wind-from').value=String(wind.from)
      // The race starts close-hauled, with the mainsheet already hardened.
      if(race)get('sheet').value='13'
    }
    assistance()
    sync()
    updateChart(s,c,true,guide,tide.level,s.heading,race)
  }
  selectBoat.onchange=()=>{
    const motor=selectBoat.value===launchCard,id=motor?'j80':boatId(selectBoat.value)
    if(motor&&s.launch)return
    if(!cruise||guide){
      if(!motor)preferred=id
      motoring=motor?1:undefined
      reset('ria')
      return
    }
    // Check the new envelope before replacing the hull. A larger yacht
    // alongside a pier may not fit. Preserve the voyage in either case.
    if(moored(s)){
      selectBoat.value=s.boat
      get('boat-info').textContent='Larga los cabos antes de cambiar de barco.'
      return
    }
    if(s.capsize||s.grounded||(motor?solidContact({...s,boat:id},land,obstacles):contact({...s,boat:id},land,obstacles,tide.level))){
      selectBoat.value=s.boat
      get('boat-info').textContent=s.grounded?'Desencalla antes de cambiar de barco.':'No hay espacio para este casco. Aléjate del obstáculo.'
      return
    }
    release()
    helmView(inspecting,steer)
    if(arrived)clearArrival()
    if(!inspecting&&!closeUp&&!railView)changeHullView(s.boat,id,onboard&&!motor&&!s.launch)
    if(!motor)preferred=id
    motoring=motor?1:undefined
    if(s.boat!==id){
      impacts.select(s,id)
      lastStrike=undefined
      lastPush=hitTime=-Infinity
      get('recover').hidden=true
    }
    s.risk=s.leeway=s.aback=s.jibBack=0
    if(motor||s.launch){
      // Aboard or back to the sails: same place, same sea and same damage.
      if(motor&&(inspecting||rigView))look('chase')
      if(motor&&!closeUp&&!railView)orient(0)
      if(practising)setPractice(false)
      const {x,z,heading,time,chop,chopFrom,damage,board}=s
      Object.assign(s,start(id),{x,z,heading,time,chop,chopFrom,damage,board,speed:motor?s.speed:Math.min(2,Math.max(0,s.speed)),launch:motor?launched():undefined})
      mending=false
      visit=lost=undefined
      watch.reset()
      calmSea()
      log.clear()
    }
    boatDetails()
    sync()
    lastUi=lastSight=-500
    settings.open=false
    if(toursScreen.open)toursScreen.close()
    get('next-leg').hidden=true
  }
  function sail(tour:Tour){
    place.selectedIndex=starts.indexOf(tour.start)
    reset('ria',tour)
  }
  const atVigo=()=>arrived===crossing||arrived===toVigo||arrived===vigoBaiona
  get('inlet').onclick=()=>paused&&atVigo()?resumeTour(beyondVigo(s)):sail(inlet)
  get('passage').onclick=()=>paused&&arrived===inlet?resumeTour(beyondSimon(s)):sail(islands)
  get('crossing').onclick=()=>sail(crossing)
  const atRodas=()=>arrived===islands||arrived===homeward||arrived===rodasBaiona
  get('vigo-baiona').onclick=()=>paused&&atVigo()?resumeTour(continueAt(s,vigoBaiona)):sail(vigoBaiona)
  get('rodas-baiona').onclick=()=>paused&&atRodas()?resumeTour(continueAt(s,rodasBaiona)):sail(rodasBaiona)
  get('to-vigo').onclick=()=>paused&&atRodas()?resumeTour(returnToVigo(s)):sail(toVigo)
  get('atlantic').onclick=()=>paused&&atRodas()?resumeTour(beyondRodas(s)):sail(atlantic)
  get('homeward').onclick=()=>paused&&arrived===atlantic?resumeTour(beyondFaro(s)):sail(homeward)
  function resumeTour(next:ReturnType<typeof createGuide>){
    if(toursScreen.open)toursScreen.close()
    guide=next
    const tour=next.tour
    // Only an explicit reset restarts the exercise from this new origin.
    place.selectedIndex=starts.indexOf(tour.start)
    clearArrival()
    rate=32
    elapsed=0
    paused=false
    pauseTools()
    get('wind').value=String(tour.wind.wind)
    get('wind-from').value=String(tour.wind.from)
    document.querySelector('details')!.open=false
    assistance()
    sync()
    updateChart(s,c,false,guide,tide.level)
    lastUi=-500
    previous=performance.now()
  }
  const recover=get('recover')
  recover.onclick=()=>{
    if((paused&&!s.grounded)||guide)return
    if(recover.dataset.action==='push'&&lastStrike&&(s.grounded||s.time-hitTime<4&&s.time-lastPush>=1.5)){
      if(lastStrike.bank&&s.grounded){
        lastStrike.bank.towing=true
        lastStrike.bank.blocked=false
      }else{
        pushOff(s,lastStrike)
        lastStrike=undefined
      }
      if(paused){paused=false;previous=performance.now();pauseTools()}
      lastPush=s.time
    }else if(recover.dataset.action==='back'&&backSail(s,c)){
      if(!auto()){
        // The crew frees the boom before pushing it on the dinghy.
        get('sheet').value=String(s.boat==='ilca'?33:Math.min(27,c.sheet))
        sync()
      }
    }else if(recover.dataset.action==='mend'){
      mending=!mending&&canMend(s)
      s.mending=0
    }else if(recover.dataset.action==='trim'){
      get('sheet').value=String(coach(s,c).sheet)
      sync()
    }else if(recover.dataset.action==='wind'){
      settings.open=true
      showPage('weather')
    }
    recover.hidden=true
    lastUi=-500
  }
  get('race-restart').onclick=get('regatta').onclick=()=>reset('regatta')
  get('reset').onclick=()=>reset(race?'regatta':cruise?'ria':mission.score.mode,guide?.tour??arrived)
  get('ria').onclick=()=>practising?practiceTack():reset('ria')
  place.onchange=()=>reset('ria')
  get('buoy').onclick=()=>reset('buoy')
  function practiceTack(){
    if(!cruise||s.launch){reset('tack');return}
    schoolMenu(false)
    if(arrived)clearArrival()
    setPractice(!practising)
    mission=exercise('tack')
    if(practising)mission.update(s,c)
    lastUi=-500
  }
  get('tack').onclick=practiceTack
  get('deck').onclick=()=>reset('deck')
  // Where and how to berth: the visitors' heads of two harbours or the pontoon
  // of the school, each with the manoeuvres that fit there. The hidden list
  // keeps the choice; the menu shows it as buttons, Monte Real first.
  const berthPick=get('berth') as unknown as HTMLSelectElement
  const wayWords:Record<Way,string>={port:'Por babor',starboard:'Por estribor',stern:'De popa'}
  const berths:readonly (readonly [Place,string,string,readonly Way[]])[]=[
    ['baiona','Monte Real de Baiona','Amarre de visitantes del club',heads.baiona.ways],
    ['vigo','Náutico de Vigo','Amarre de visitantes, en plena ciudad',heads.vigo.ways],
    ['school','Pantalán de prácticas','Sin vecinos, para ensayar tranquilo',['port','starboard','stern']]]
  for(const [place,name,,ways] of berths)
    for(const way of ways)berthPick.add(new Option(name+' · '+wayWords[way].toLowerCase(),place+':'+way))
  const berthPlaces=get('berth-places'),berthWays=get('berth-ways')
  function berthChoice(){
    const [place,way]=berthPick.value.split(':') as [Place,Way]
    return [way,place] as const
  }
  function berthButtons(){
    const [way,place]=berthChoice()
    for(const b of berthPlaces.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.place===place))
    berthWays.replaceChildren(...berths.find(b=>b[0]===place)![3].map(w=>{
      const b=document.createElement('button')
      b.type='button'
      b.textContent=wayWords[w]
      b.setAttribute('aria-pressed',String(w===way))
      b.onclick=()=>{berthPick.value=place+':'+w;berthButtons()}
      return b
    }))
  }
  for(const [place,name,note,ways] of berths){
    const b=document.createElement('button'),text=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small')
    b.type='button'
    b.dataset.place=place
    b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21ZM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z"/></svg>'
    strong.textContent=name
    small.textContent=note
    text.append(strong,small)
    b.append(text)
    // Keep the way of entering when the new place offers it.
    b.onclick=()=>{const way=berthChoice()[0];berthPick.value=place+':'+(ways.includes(way)?way:ways[0]);berthButtons()}
    berthPlaces.append(b)
  }
  berthButtons()
  get('dock').onclick=()=>{berthButtons();schoolView('berth')}
  get('berth-go').onclick=()=>reset('dock')
  get('mob').onclick=()=>reset('mob')
  function capsizeDrill(){
    const cat=s.boat==='cat16'
    preferred=cat?'cat16':'ilca'
    place.selectedIndex=0
    reset('ria')
    get('assist').value='manual'
    get('wind').value=cat?'25':'19'
    get('sheet').value=cat?'22':'5'
    changeAssist()
    orient()
  }
  function tryCat(){
    if(s.boat!=='cat16')return
    get('assist').value='auto'
    get('wind').value='20'
    get('wind-from').value=String(Math.round(s.heading+90)%360)
    trimWire('both')
    sync()
    changeAssist()
    showBoat(true)
    orient(-118,1)
  }
  get('try-cat').onclick=tryCat
  get('drill').onclick=capsizeDrill
  if(far){
    // Each departure puts the controls back to their defaults.
    get('wind').defaultValue=get('wind').value=String(far.wind.knots)
    get('wind-from').defaultValue=get('wind-from').value=String(far.wind.from)
    sync()
  }
  const key=new URLSearchParams(location.search).get('vista')
  const view=openingView(key)
  const randeLink=randeRequest(search,galicia)
  if(randeLink){preferred='oceanis';place.selectedIndex=randeLink.place}
  if(view)place.selectedIndex=view.place
  else if(guest)place.selectedIndex=5
  else if(staged)place.selectedIndex=5
  else if(search.get('avistamiento')==='barca')place.selectedIndex=5
  if(!view&&search.get('modo')==='vuelco')capsizeDrill()
  else if(!view&&search.get('modo')==='atraque'){
    // ?modo=atraque&amarre=baiona:stern opens the docking lesson on that berth.
    const wanted=search.get('amarre')
    if(wanted&&[...berthPick.options].some(o=>o.value===wanted)){berthPick.value=wanted;berthButtons()}
    reset('dock')
  }
  else reset(search.get('modo')==='regata'&&!view?'regatta':'ria')
  if(randeLink){
    const underway=randeStart(tide.level)
    if(!contact(underway,land,obstacles,tide.level)){
      Object.assign(s,underway)
      get('wind').value=String(passageWind.wind)
      get('wind-from').value=String(passageWind.from)
      get('sheet').value=String(passageWind.sheet)
      get('light').value='sunset'
      get('light').dispatchEvent(new Event('change'))
      sync()
      look('helm')
      if(randeLink.gaze)lookUnderBridge()
      updateChart(s,c,true,undefined,tide.level,s.heading)
    }
  }
  if(!view&&search.get('trapecio')==='doble')tryCat()
  // Los enlaces con parámetros abren siempre lo que indican y no tocan la travesía.
  const keeps=!location.search
  let kept=0
  function keep(){
    if(!keeps||title||arcade||replay.active)return
    // A finished race has nothing to go back to.
    if(race?.player.leg===4){try{localStorage.removeItem(voyageKey)}catch{}return}
    if(!cruise&&!race||practising||s.capsize||s.grounded)return
    const id=guide&&tourId(guide.tour)
    if(guide&&!id)return
    kept=performance.now()
    try{
      localStorage.setItem(voyageKey,JSON.stringify(pack(s,race?c:{...c,...chosen()},{place:place.selectedIndex,tide:get('tide').value,stream:readTurn(get('stream').value),
        light:get('light').value,assist:race?freeTrim:get('assist').value,launch:s.launch?.gear,marks:cruise&&!guide?updateChart.marks():undefined,
        tour:guide&&id?{id,leg:guide.leg}:undefined,race:race&&raceLog(race),night:vigil,berth:keepStay(s)})))
    }catch{}
  }
  /** Devuelve si había una partida que seguir. */
  function resume(){
    let text:string|null=null
    try{text=localStorage.getItem(voyageKey)}catch{}
    const voyage=unpack(text)
    if(!voyage)return false
    if(starts[voyage.place])place.selectedIndex=voyage.place
    const choose=(id:string,value:string)=>{
      const list=document.getElementById(id) as HTMLSelectElement
      if(list.value===value||![...list.options].some(o=>o.value===value))return
      list.value=value
      list.dispatchEvent(new Event('change'))
    }
    choose('tide',voyage.tide)
    // Anchored before there was a stream: she wakes up as she was.
    if(galicia)choose('stream',readTurn(voyage.stream)??(voyage.anchor?'off':'flood'))
    const back=boardAgain(voyage)
    if(voyage.race||voyage.tour){
      if(voyage.race){
        get('assist').value=voyage.assist==='auto'?'auto':'manual'
        reset('regatta')
        enterRace(lineUp(voyage.race,raceBreeze))
      }else{
        const tour=itineraries[voyage.tour!.id]
        place.selectedIndex=starts.indexOf(tour.start)
        reset('ria',tour)
        guide=createGuide(tour,voyage.tour!.leg)
      }
      Object.assign(s,back)
      choose('light',voyage.light)
      ferry(race?-1:back.time,true,back.chop)
      get('sheet').value=String(voyage.trim.sheet)
      // Leave the helm waiting: nobody should find the race already running.
      // The notice goes as soon as the clock runs, to free the race signals.
      paused=true
      welcome.greet(true)
      pauseTools()
      assistance()
      boatDetails()
      sync()
      updateChart(s,c,true,guide,tide.level,s.heading,race)
      return true
    }
    ferry(back.time,true,back.chop,true,c)
    // El tráfico o la costa pueden ocupar ahora ese sitio.
    motoring=voyage.launch
    if(back.launch?solidContact(back,land,obstacles):contact(back,land,obstacles,tide.level)){
      preferred=voyage.boat
      reset('ria')
      return true
    }
    preferred=back.boat
    Object.assign(s,back)
    choose('light',voyage.light)
    get('wind').value=String(voyage.trim.wind)
    get('wind-from').value=String(voyage.trim.from)
    get('board').value=String(Math.round(back.board*100))
    get('assist').value=voyage.assist==='auto'?'auto':'manual'
    get('sheet').value=String(voyage.trim.sheet)
    harness.value=back.trapeze
    weightList.value=back.weight
    welcome.greet()
    vigil=s.anchor?readWatch(voyage.night):undefined
    s.berth=readStay(voyage.berth,s)
    orient()
    boatDetails()
    assistance()
    sync()
    updateChart(s,c,true,undefined,tide.level,s.heading)
    updateChart.follow(voyage.marks)
    return true
  }
  if(view||key==='barco'||key==='aparejo'||key==='tripulante'){
    paused=true
    pauseTools()
    if(view){
      magnify(true)
      marks.value=String(view.mark)
      focusReference()
    }else showBoat(true,key==='aparejo',key==='tripulante')
    showLandscape(true)
  }
  // The main simulation stays paused in memory. Only the event scene renders.
  let arcade:((dt:number)=>void)|undefined,opening=false
  const secret=sequence()
  const play=get('play-express'),error=get('express-error')
  async function openExpress(){
    if(arcade||opening)return
    opening=true
    settings.open=false
    schoolMenu(false)
    rose.show(false)
    if(scenic)showLandscape(false)
    release()
    paused=true
    pauseTools()
    error.hidden=true
    play.disabled=true
    try{
      const [{expressGame},rocks]=await Promise.all([import('./express-game'),
        import('./martino-stone').then(m=>m.scannedRocks()).then(r=>r.pieces).catch(()=>undefined)])
      if(!paused)return
      arcade=expressGame(renderer,output,()=>{
        arcade=undefined
        document.body.classList.remove('express')
        skipper.focus({preventScroll:true})
        previous=sampleStart=performance.now()
        frames=0
      },rocks)
      document.body.classList.add('express')
    }catch(e){
      console.error(e)
      error.hidden=false
      schoolMenu(true)
    }finally{
      opening=false
      play.disabled=false
      if(!error.hidden)play.focus({preventScroll:true})
    }
  }
  play.onclick=()=>void openExpress()
  // The line-up on the pontoon borrows the renderer in the same way, and
  // hands the boat back exactly as it was.
  async function openCrew(){
    if(arcade||opening)return
    opening=true
    const waiting=paused,failure=get('crew-error')
    settings.open=false
    schoolMenu(false)
    rose.show(false)
    if(scenic)showLandscape(false)
    release()
    paused=true
    pauseTools()
    failure.hidden=true
    const resume=()=>{
      paused=waiting
      pauseTools()
      previous=sampleStart=performance.now()
      frames=0
      invalidate()
    }
    try{
      const {crewSelect}=await import('./crew-select')
      // Two sail the Cat 16, and somebody has to fall in the overboard drill.
      const pair=s.boat==='cat16'||mission.score.mode==='mob'
      arcade=crewSelect(renderer,skipperId(crew.value),(chosen,second)=>{
        arcade=undefined
        document.body.classList.remove('crewing')
        if(second){
          shipmate(second)
          try{localStorage.setItem('ria-segundo',second)}catch{}
        }
        if(chosen){
          crew.value=chosen
          crew.dispatchEvent(new Event('change'))
        }
        resume()
        skipper.focus({preventScroll:true})
      },shown=>audio.show(shown==='gaspar'),pair?mate(skipperId(crew.value)):undefined)
      document.body.classList.add('crewing')
    }catch(e){
      console.error(e)
      resume()
      failure.hidden=false
      schoolMenu(true)
    }finally{
      opening=false
    }
  }
  get('pick-crew').onclick=get('meet-crew').onclick=()=>void openCrew()
  if(key==='tripulacion')void openCrew()
  document.addEventListener('click',e=>{
    if(arcade||opening)return
    const node=e.target as Node
    const key=skipper.contains(node)?'c':get('course').contains(node)?'b':'-'
    if(!secret(key,paused,performance.now()))return
    e.preventDefault()
    e.stopImmediatePropagation()
    void openExpress()
  },true)
  // A still paused view only needs a new 3D frame after a change. The
  // instruments and touch targets keep their own refresh cadence. Never
  // suppress direct draws made by the scene or its QA harness.
  let sampleStart=performance.now(),frames=0,sight=0,still=''
  const stillKey=(buoy:boolean|Point)=>JSON.stringify([viewState(),s,c,onboard,buoy,!!race,magnified,closeUp,rigView,visit,railView,crew.value,portrait])
  const shoreVisible=()=>!opening&&!settings.open&&school.hidden&&get('chart-panel').hidden&&!document.querySelector('dialog[open]')
  function invalidate(){still=''}
  // Inicio: la cámara rodea una copia del barco. La partida espera intacta y
  // vuelve cuando el barrido tapa la pantalla.
  let title:TitleCard|undefined,double:typeof s|undefined
  function openTitle(){
    const turn=clearSide(s,land),card=title=titleCard()
    double=structuredClone(s)
    film((camera,at,level)=>roll(camera,at,level,card.t,card.out,turn,card.calm))
  }
  /** Devuelve true mientras la partida tenga que seguir esperando. */
  function playTitle(card:TitleCard,dt:number){
    const lap=card.lap
    card.tick(dt)
    if(!double||card.out>=(card.calm?0:covered)){
      if(double){
        double=undefined
        elapsed=0
        lastUi=-500
      }
      invalidate()
      if(card.calm||card.out>=landed){
        card.remove()
        film()
        title=undefined
      }
      return false
    }
    // En navegación libre el barco avanza. Vuelve al principio con cada corte.
    if(cruise&&!guide&&!card.calm){
      if(lap!==card.lap||contact(double,land,obstacles,tide.level))double=structuredClone(s)
      const wind={...c,tiller:0}
      for(elapsed+=dt;elapsed>=1/60;elapsed-=1/60){
        wind.sheet=coach(double,wind).sheet
        step(double,wind,1/60,tide.level)
      }
    }else double.time+=dt
    tide.setWind(double.chopFrom)
    if(cruise)ferry(double.time,true,double.chop,undefined,c)
    sight=draw(double,0,false,false,loadRatio(double,c),false,true,false,false,undefined,false,race,skipperId(crew.value),false,c)
    frames++
    return true
  }
  let landfall=''
  const arrival=arriving(),port=arrival?.place===undefined?-1:starts.findIndex(p=>p.name===arrival.place)
  if(arrival&&port>=0){
    // Straight to the place that was chosen, with the same boat.
    preferred=boatId(arrival.boat??null)
    motoring=arrival.launch
    place.selectedIndex=port
    reset('ria')
    landfall=starts[port].name
    welcome.greet()
  }else if(keeps){
    if(!resume()){
      place.selectedIndex=firstStart
      get('light').value='sunset'
      get('light').dispatchEvent(new Event('change'))
      reset('ria')
    }
    if(!arrival)openTitle()
  }
  window.addEventListener('pagehide',keep)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keep()})
  window.addEventListener('pageshow',invalidate)
  document.addEventListener('visibilitychange',invalidate)
  canvas.addEventListener('webglcontextrestored',invalidate)
  // Un fallo en un fotograma no puede impedir que llegue el siguiente.
  let stumble=''
  let measure:ReturnType<typeof bench>|undefined
  if(search.has('medir')){
    const legs:Leg[]=[]
    for(const [value,label] of [['1','Ahorro'],['1.5','Equilibrada'],['3','Cine']])
      for(const [site,index] of [['Vigo',0],['Rodas',3],['Regata',-1]] as const)legs.push({site,quality:label,open(){
        get('quality').value=value
        applyQuality(0)
        if(index<0)reset('regatta')
        else{place.selectedIndex=index;reset('ria')}
      }})
    measure=bench(legs,()=>backend+' · '+innerWidth+'×'+innerHeight+' ×'+devicePixelRatio+' · '+navigator.userAgent,
      ()=>stats().split(' · ')[0],()=>{get('quality').value='1.5';applyQuality(0)},
      1000*Math.min(300,Math.max(1,+search.get('medir')!||11)))
  }
  function frame(now:number){
    requestAnimationFrame(frame)
    const began=performance.now(),drawn=frames
    try{advance(now)}catch(e){
      if(stumble!==(stumble=String(e)))console.error(e)
    }
    per.frame()
    crossings.frame(now)
    signals.frame(now)
    nocturne.frame(now)
    starLessons.frame(now)
    astrolabe.frame(now)
    firmament.frame(now)
    chartLessons.frame(now)
    if(measure){
      if(!measure(now,performance.now()-began))measure=undefined
    }else if(adapts&&!arcade&&!paused&&frames!==drawn){
      const level=rhythm.tick(now)
      if(level!==undefined)applyQuality(level)
    }else if(paused||arcade)rhythm.reset()
  }
  function advance(now:number){
    if(now-sampleStart>=1000){
      // Advertise only maps applied by the loader, never a pending request.
      get('perf').dataset.maps=photos.map(p=>p.image.dataset.tile??p.image.src.split('/').pop()?.split('?')[0]).join(' ')
      get('perf').textContent=(paused?'En pausa':Math.round(frames*1000/(now-sampleStart))+' FPS')+' · '+loaded()+' teselas de detalle · '+stats()
      sampleStart=now;frames=0
    }
    const dt=Math.max(0,Math.min((now-previous)/1000,.15));previous=now
    if(document.hidden)return
    if(arcade){
      invalidate()
      audio.update(true,0,0,0)
      arcade(dt)
      return
    }
    if(title&&playTitle(title,dt)){
      audio.update(true,0,0,0)
      return
    }
    replay.tick(dt)
    const filmSpeed=cinema?.advance(dt)??1
    if(!paused)elapsed+=dt*rate*filmSpeed*(vigil?night.pace:1)
    while(elapsed>=1/60){
      previousPose.x=s.x
      previousPose.z=s.z
      previousPose.heading=s.heading
      const before=s.time
      nightfall()
      if(race)Object.assign(c,race.air(s,s.time))
      else breathe(1/60)
      if(guide)guide.steer(s,c,nearby(s))
      else if(auto())c.sheet=s.rig.main<.05?4:coach(s,c).sheet
      const inWater=!!s.capsize
      deckWork(1/60)
      tideRuns(1/60)
      gusty(()=>step(s,c,1/60,tide.level))
      if(vigil&&(!free()||keepWatch(vigil,s,1/60)))vigil=undefined
      if(cruise&&!guide&&!race){
        if(!s.launch)workHalyard(s,apparent(s,c).speed,1/60)
        if(mending)mending=mend(s,1/60)
        flood(s,1/60)
        const free=!s.launch&&!arrived&&!practising&&!s.capsize&&!s.berth&&!s.anchor&&!s.overboard&&!s.grounded
        const upset=trouble.update(s,free&&upsets.value==='on'&&!s.fault&&!bank&&!visit&&!lost&&waterSpeed(s)>1.2*knot,1/60,get('light').value==='fog')
        if(upset==='fog')bank=rollIn(s)
        else if(upset){
          s.fault=upset
          struck=s.time
          if(upset==='leak'&&output.running)audio.knock(true,3)
        }
        if(upset)lastUi=-500
        if(bank&&!free)bank=undefined
        const closed=!!bank&&bank.end===undefined
        bank=drift(bank,s)
        if(closed&&bank?.end!==undefined)cleared=s.time
      }else bank=undefined
      if(inWater!==!!s.capsize){
        if(s.capsize){
          takeOver()
          release()
          schoolMenu(false)
          settings.open=false
          rose.show(false)
          magnify(false)
          onboard=false
          inspection(false)
          orient()
          get('sheet').value='88'
          lastStrike=undefined
          visit=undefined
        }else{
          get('board').value='100'
          trimBoard()
          orient()
        }
        changeAssist()
        rescueTools()
      }
      if(free()&&!arrived)pier=stay.update(s,c)
      else if(cruise&&pier){
        stay.clear(s)
        pier=undefined
      }
      if(cruise)ferry(s.time,false,s.chop,undefined,c)
      race?.tick(s)
      const objects=nearby(s)
      liftClear(1/60)
      const around=race?objects.concat(race.contacts):pier?objects.concat(pier):objects
      // The hull first. Under the guide the rig is left alone, as it steers by the hull.
      if(s.launch){
        const blow=fend(s,s.launch,previousPose,land,around)
        if(blow!==undefined&&blow>.6){
          if(output.running)audio.knock(s.launch.against==='tierra',Math.min(4,blow))
          lastUi=-500
        }
      }
      const hit=s.launch?undefined:resolveContact(s,previousPose,land,around,impacts,tide.level)??(guide?undefined:resolveRig(s,previousPose,land,around,tide.level,impacts))
      if(hit?.rig){
        // A spar resting on a wall is one touch, however long it rubs.
        const fresh=s.time-rigTime>.3
        rigTime=s.time
        if(hit.loss||fresh)lastUi=-500
        if(hit.loss&&'knock' in mission)mission.knock()
        if((hit.loss||fresh&&hit.closing>.25)&&output.running)audio.knock(false,Math.max(1.2,hit.closing))
        hitTime=s.time
        lastStrike=hit
      }else if(hit){
        if(hit.loss||!lastStrike)lastUi=-500
        if(cruise&&!guide&&!race&&(breakRudder(s,hit)||holeHull(s,hit)))audio.knock(true,3)
        if(hit.loss&&'knock' in mission)mission.knock()
        if((hit.loss||hit.bank&&hit.closing>.4)&&output.running)
          audio.knock(!!hit.bank,hit.closing,!!hit.bank&&(s.boat==='j80'||s.boat==='oceanis'))
        if(!pier||hit.loss)hitTime=s.time
        lastStrike=hit
        if(guide){
          takeOver()
          break
        }
      }
      if(hit?.loss)stay.knock()
      const reached=guide?.check(s)
      if(guide&&reached&&(reached.stop||guide.done)){
        if(guide.done){
          arrived=guide.tour
          if(atRodas())continuation('to-vigo','Volver a Vigo')
          if(atVigo())continuation('vigo-baiona','Desde Vigo a Baiona')
          if(atRodas())continuation('rodas-baiona','Desde Rodas a Baiona')
          if(atVigo())continuation('inlet','Continuar a San Simón')
          if(arrived===inlet)continuation('passage','Continuar a Cíes')
          if(atRodas())continuation('atlantic','Continuar al faro')
          if(arrived===atlantic)continuation('homeward','Volver a Rodas')
          takeOver()
        }else{
          stopover=true
          elapsed=0
        }
        paused=true
        lastUi=-500
        pauseTools()
        break
      }
      if(race){
        const leg=race.player.leg
        const legs=race.player.leg
        scoreRace(race.player,previousPose,s)
        run.write(s)
        if(legs<4&&race.player.leg===4)raceDone(race.player.finish)
        if((before<countdown&&s.time>=countdown)||(leg===3&&race.player.leg===4)){
          if(output.running)audio.horn()
          lastUi=-500
        }
      }else if(!s.capsize&&(!cruise||practising))mission.update(s,c)
      visit=watch.update(s,!s.launch&&!s.capsize&&cruise&&!guide&&!arrived&&fauna.value==='on',
        !practising&&!s.berth&&!s.anchor&&!s.overboard&&!s.engine)
      adrift(lost=drifting(s,!s.capsize&&cruise&&!guide&&!arrived&&!s.berth&&!s.launch&&fauna.value==='on',!!visit))
      const sound=output.running&&output.level>0
      if(visit?.kind==='orcas'){
        // The whales take turns at the rudder. The hull is never holed.
        if(orcaShove(s,visit)>=0){
          if(sound)audio.knock(false,3,true)
          lastUi=-500
        }
        if(sound)for(let i=1;i<visit.count;i++){
          const jump=orcaSwim(s,visit,i)
          if(jump.down>=0&&jump.down<1/60)audio.splash(Math.sign(jump.side),true)
        }
      }else if(visit&&sound){
        for(let i=0;i<visit.count;i++){
          const jump=leap(s,visit,i)
          if(jump.down>=0&&jump.down<1/60)audio.splash(jump.side,jump.cross)
        }
      }
      if(!s.launch)log.write(s,c,race)
      elapsed-=1/60
    }
    const {score}=mission
    const buoy=!cruise&&!race&&(score.mode==='buoy'||'mark' in mission&&mission.mark)
    if(!paused||stillKey(buoy)!==still){
      tide.setWind(s.chopFrom)
      if(cruise)ferry(s.time,true,s.chop,undefined,c)
      sight=gusty(()=>draw(s,c.tiller,onboard,buoy,loadRatio(s,c),magnified,true,closeUp,rigView,visit,railView,race,skipperId(crew.value),portrait,c,ghost()))
      cinema?.frame()
      // Auto-aim settles the azimuth and pitch in draw(). Cache that
      // final view, otherwise each target in pause costs a second frame.
      still=paused?stillKey(buoy):''
      frames++
    }else if(galicia)idleHomes(scene,shoreVisible)
    if(s.deck)deckHands.place(side=>{
      if(!inspecting)return
      const [x,y,z]=cleatAt(side)
      return onScreen([x-Math.sign(x)*.02,y,z-.03])
    })
    // Follow the last rendered camera even when paused.
    instruments(s,c,!!guide,paused)
    mist(thickness(bank,s.time))
    document.body.classList.toggle('no-power',dark(s))
    if(race)scoreboard.point(race,s,sight)
    audio.update(paused,waterSpeed(s)/knot,stormy()?gusting(c.wind,s.time):c.wind,s.time,visit,crew.value==='gaspar',portrait,s.engine?.power,stormy(),sight,galicia&&cruise?listener:undefined,waveContact())
    outboards(s,paused)
    pad.show(inspecting&&s.launch?pilotControl():undefined)
    realWeather(now)
    // The swell follows the report's wave height, and eases there and back.
    const seaWanted=following()&&realSea!==undefined?realSea:1
    if(Math.abs(swellShare()-seaWanted)>.002)setSwellShare(swellShare()+(seaWanted-swellShare())*(1-Math.exp(-Math.min(1,(now-seaEased)/1000)/4)))
    seaEased=now
    if(settings.open&&now-lastUi>=100){soundTools();refreshSettings()}
    rose.update(s.heading,sight,c.from,c.wind)
    if(magnified&&marks.value!==''&&now-lastSight>=480){
      const target=landmarks[+marks.value]
      obstruction.hidden=!behindLand({x:s.x,z:s.z,y:eyeHeight()},target,land)
      lastSight=now
    }
    if(now-lastUi>100){
      if(guide)get('tiller').value=String(Math.round(c.tiller*steeringSign(s.boat)*100))
      if(auto())get('sheet').value=String(c.sheet)
      if(auto()||race)sync()
      if(magnified){
        const range=marks.value===''?'':'\n'+lengthNM(visualFix(s,landmarks[+marks.value]).range)
        lensBearing.textContent=lens.label()+' · Demora '+String(Math.round(sight)%360).padStart(3,'0')+'°'+range
        lensBearing.dataset.target=marks.value
      }
      kiteReadout()
      sailReadout()
      motorReadout()
      deckReadout()
      if(s.boat==='cat16'){
        const cm=Math.round(100*catClearance(s.heel))
        const side=s.wire<.4?'A bordo':s.wire<1.45?'1 fuera':'2 fuera'
        get('wire-level').textContent=side+' · '+(cm?'Vuelo '+cm+' cm':'Dos patines')
      }
      if(s.boat==='ilca'){
        const lean=Math.round(Math.abs(s.heel)),lee=s.heel*Math.sign(s.boom)>0
        get('wire-level').textContent=lean?'Escora '+lean+'° a '+(lee?'sotavento':'barlovento'):'Plano'
      }
      if(s.boat==='ilca'&&settings.open){
        if(s.kicked>.02!==(get('travel').dataset.kicked==='true')){
          get('travel').dataset.kicked=String(s.kicked>.02)
          get('travel').textContent=s.kicked>.02?'La sube el fondo':get('board').value+' % bajada'
        }
        const side=Math.abs(s.leeway)<.05?'':s.leeway<0?' bab.':' estr.'
        const deg=(a:number)=>Math.abs(a).toFixed(1).replace('.',',')+'°'
        get('drift').textContent='Escora '+deg(s.heel)+' · Abatimiento '+deg(s.leeway)+side
      }
      rescueTools()
      const tip=coach(s,c)
      get('coach').textContent=tip.advice
      get('vmg').textContent='VMG al viento '+(Math.abs(tip.vmg)<.05?0:tip.vmg).toFixed(1).replace('.',',')+' kn'
      updateChart.blow(sheltering()?blowing().from:undefined)
      updateChart(s,c,false,guide,tide.level,sight,race)
      // Keep the assistance transient. A collision never stops the clock.
      const hit=s.grounded||s.time-hitTime<4?lastStrike:undefined
      let alert='',hint='',action='',label=''
      if(s.launch){
        const words=launchWords(s.launch)
        alert=words?.title??''
        hint=words?.hint??''
      }else if(hit){
        const obstacle=hit.traffic?'Abordaje':hit.reason==='Encallado'?'Varada':hit.reason
        alert=obstacle+(hit.reason==='Límite de la zona'||s.damage?'':' · Sin daños')
        hint=hit.reason==='Límite de la zona'?'Vuelve a la zona de juego':hit.traffic?'Deja pasar la embarcación':'Busca agua libre'
        if(hit.rig){
          alert=(hit.rig==='mast'?'¡El palo ha tocado!':hit.rig==='sail'?'¡La vela roza!':'¡La botavara ha tocado!')+(s.damage?'':' · Sin daños')
          hint=hit.held?'El aparejo no pasa por ahí. Da la vuelta':'Caza la escota y sepárate'
        }
        if(s.grounded||!hit.traffic&&waterSpeed(s)<1.45&&s.time-lastPush>=1.5){
          action='push'
          label=hit.reason==='Encallado'?'Desencallar':'Separar el casco'
          if(hit.bank){
            const {towing,blocked,sand}=hit.bank,light=s.boat==='ilca'||s.boat==='cat16',on=sand?'la arena':'la roca'
            alert=towing?'Desencallando…':light?sand?'Varado en la arena':'¡Contra la roca!':'¡Encallado! Quilla en '+on
            hint=blocked?'No hay sitio detrás. Espera y prueba otra vez':towing?light?'La tripulación empuja hacia el agua':'Motor atrás y barco escorado':
              light?sand?'Sin daños. Empújalo al agua':'Empújalo hacia el agua':
                'Tu quilla baja '+keelDraft(s.boat).toFixed(2).replace('.',',')+' m y aquí hay menos agua'
            if(towing)action=''
          }
        }
      }else if(Math.abs(s.risk)>.2){
        alert='¡Demasiada escora!'
        hint='La mayor está muy cazada'
        action='trim'
        label='Amollar a '+tip.sheet+'°'
      }else if((cruise||race)&&!arrived&&!guide&&race?.player.leg!==4){
        if(nearSpan(s,90)){
          alert='Puente de Toralla'
          hint='Paso cerrado al mástil · Rodea la isla'
        }else if(nearLagaresBridge(s,45)){
          alert='Ponte do Lagares'
          hint='El palo no pasa bajo el tablero'
        }else if(!s.berth&&underKeel(s,tide.level)<(s.boat==='j80'||s.boat==='oceanis'?.8:.4)){
          const place=beachAt(s.x,s.z)?.name??(sandy(s.x,s.z)?'Arena':'Roca')
          alert='Poco fondo · '+place
          hint=s.kicked>.03?'La orza toca y sube sola':
            rudderLift(s,tide.level)>.03?'Pala levantada · Menos gobierno':
              'Quedan '+Math.max(0,Math.round(underKeel(s,tide.level)*10)*10)+' cm bajo '+(s.boat==='cat16'?'los patines':s.boat==='ilca'?'la orza':'la quilla')+' · Vira hacia fuera'
        }else if(s.aback){
          alert=s.boat==='ilca'?'Botavara empujada':'Foque acuartelado'
          hint='Deja caer la proa a '+(s.aback>0?'estribor':'babor')
        }else if(!s.engine&&inIrons(s,c)){
          alert=s.speed<-.05?'Arrancada atrás':'Proa al viento'
          hint=s.speed<-.05?'El timón responde al revés':'Sin arrancada, el timón apenas actúa'
          action='back'
          label=s.boat==='ilca'?'Empujar botavara':'Acuartelar foque'
        }else if(!s.engine&&waterSpeed(s)<.35){
          if(!c.wind){
            alert='Calma · Sin arrancada'
            hint='Espera una brisa o ajusta el viento'
            action='wind'
            label='Viento y mar'
          }else if(!auto()&&Math.abs(tip.sheet-c.sheet)>5){
            alert='Sin arrancada'
            hint='Ajusta la escota para arrancar'
            action='trim'
            label=(tip.sheet<c.sheet?'Cazar':'Amollar')+' a '+tip.sheet+'°'
          }
        }
      }
      if(cruise&&!guide&&!race&&!arrived&&!stay.busy&&(!alert||action==='back')&&!s.launch&&(s.fault||s.damage&&canMend(s))){
        const share=s.fault?Math.round(s.mending*100)+' %':s.damage+' % por reparar'
        const whales=visit?.kind==='orcas'&&s.fault==='rudder'
        const flotsam=s.fault==='leak'&&s.time-struck<7
        const water=s.fault==='leak'?' · Agua '+Math.round(s.bilge*100)+' %':''
        alert=mending?'Reparando · '+share:whales?'Las orcas han trabado el timón':flotsam?'¡Golpe contra algo que flotaba!':s.fault?kinds[s.fault].title+water:'Casco dañado'
        hint=mending?'Sigue parado':s.fault?kinds[s.fault].tip:'Parado, la tripulación puede repararlo'
        action=canMend(s)?'mend':''
        label=mending?'Dejar de reparar':s.fault?'Reparar':'Reparar el casco'
      }else if(cruise&&!guide&&!alert&&s.strain>.35){
        alert='La driza de mayor sufre'
        hint='Demasiado viento para todo el trapo. Toma un rizo'
      }
      if(visit?.kind==='orcas'&&!alert&&s.time-visit.start<(visit.rough?16:6.5)){
        alert=visit.rough?'¡Orcas por la popa!':'¡Orcas por el través!'
        hint=visit.rough?s.time-visit.start<9?'Vienen a por el timón':'Empujan la pala. Aguanta el rumbo':
          'Vienen de paseo. Mira a '+(visit.side>0?'estribor':'babor')
      }else if(visit&&visit.kind!=='orcas'&&!alert&&s.time-visit.start<4.8){
        alert=visit.kind==='gaspar'?'¡Ha aparecido el delfín Gaspar!':'¡Arroaces a proa!'
        hint=visit.play?'Atento a la proa':visit.kind==='gaspar'?'Viene a jugar':'Nadan a ambas bandas'
      }
      if(cruise&&!guide&&!alert&&s.bilge>.02&&!s.fault){
        alert='Achicando · Queda '+Math.round(s.bilge*100)+' %'
        hint='Vía taponada. El barco recupera su andar'
      }
      if(bank&&!bank.end&&!alert&&s.time-bank.start<9){
        alert='¡Se echa la niebla!'
        hint='Guíate por el compás y la carta. Se sale navegando'
      }else if(bank&&!bank.end&&!alert){
        alert='Niebla cerrada'
        hint='Mantén el rumbo. Quedan '+lengthNM(fogLeft(bank,s))+' de banco'
      }else if(!alert&&s.time-cleared<5){
        alert='Sales de la niebla'
        hint='Vuelve a verse la costa'
      }
      if(lost&&!alert&&s.time-lost.start<6){
        alert='¡Una hinchable a la deriva!'
        hint='Reman las tres y no van a ninguna parte'
      }
      if(!alert&&welcome.shown(now,paused,!!title||!get('splash').hidden)){
        alert=landfall?'Has llegado a '+landfall:'Sigues donde lo dejaste'
        hint=landfall?far?far.name+' · Para volver, «Cambiar de zona» en el menú del logo':'De vuelta en las Rías de Galicia':paused?'Pulsa ▶ para seguir':'«Reiniciar salida», en el menú del logo, vuelve al inicio'
      }
      const rested=vigil?watchWords(vigil):dawn&&s.anchor&&s.time<dawn.until?dawn:undefined
      const passage=cruise&&!guide&&!arrived&&!practising&&!alert?rested??anchorWords(s,c)??stay.words(s)??updateChart.passage(s)??(s.launch?undefined:leeNote()):undefined
      for(const a of [s.anchor,s.anchor?.second])if(a?.drag)Object.assign(a,groundAt(a.x,a.z,tide.level))
      if(passage){
        alert=passage.title
        hint=passage.hint
      }
      if(!paused&&now-kept>=5000)keep()
      recover.hidden=!action||paused&&!s.grounded
      recover.dataset.action=action
      if(recover.textContent!==label)recover.textContent=label
      hullReadout(s.damage)
      const quiet=!!(cruise&&!guide&&!alert&&!arrived&&!practising)
      get('lesson').hidden=quiet&&!s.damage
      get('lesson').classList.toggle('coached',!cruise&&stepped()||cruise&&(!!passage||!!s.fault||s.strain>.35))
      get('lesson').classList.toggle('condition-only',quiet&&!!s.damage)
      const {distance,bearing}=approach(s)
      const mark=Math.round(Math.abs(bearing))+'° '+(bearing<0?'Bab.':'Estr.')
      const flag=race?scoreboard.update(race,s):undefined
      const sailing=guide&&!stopover&&!alert
      journey.hidden=!sailing
      get('goal').classList.toggle('towards',!!sailing)
      get('lesson').classList.toggle('notice',!!alert)
      get('lesson').classList.toggle('journey',!alert&&(!!guide||!!arrived))
      let tourReadout=''
      if(guide&&sailing){
        const {tour,leg}=guide
        const left=remainingTour(s,tour.legs,leg)
        const total=remainingTour(tour.start,tour.legs)
        const destination=tour.legs[tour.legs.length-1].card
        journey.max=total
        journey.value=Math.max(0,total-left)
        tourReadout=milesLeft(left)+' hasta '+destination
        journey.setAttribute('aria-valuetext',tourReadout.replace(' mn',' millas náuticas'))
      }
      const stage=flag?flag.title:stopover&&guide?'Escala · '+guide.tour.legs[guide.leg-1].card:guide?guide.target.name+' · '+(guide.leg+1)+'/'+guide.tour.legs.length:
        arrived?'Llegada · '+arrived.legs[arrived.legs.length-1].card:''
      get('goal').textContent=alert||stage||(cruise&&!practising?'Salida · '+place.selectedOptions[0].text:score.mode==='buoy'
        ? distance.toFixed(1)+' m · '+mark+' · Mejor '+score.best.toFixed(1)+' m'
        : stepped()?score.hint:score.done?'Nueva amura · Velocidad recuperada':score.hint)
      const result=alert?hint:flag?race?.player.leg===4?verdictLine:flag.hint:stopover&&guide?'Pulsa ▶ arriba para volver a '+guide.tour.legs.at(-1)!.card:arrived?
        'Fin del paseo · ▶ para navegar o sigue hacia '+(atRodas()?'Faro o Vigo':arrived===atlantic?'Rodas':atVigo()?'Rande':'Cíes'):
        guide?tourReadout:'task' in score&&!cruise?score.task:practising?(score.done?'✓ Maniobra lograda':'Pasa la proa por el viento, centra y recupera velocidad'):inspecting?(s.launch?'Gira el volante para gobernar':fleet[s.boat].wheel?'Gira la rueda para gobernar':'Arrastra la caña para gobernar'):cruise?'Arrastra para mirar':score.done?'✓ Maniobra lograda':score.mode==='buoy'?'Pasa a menos de 15 m':''
      if(get('result').textContent!==result)get('result').textContent=result
      const passed=!cruise&&!race&&isLesson(score.mode)&&score.done&&score.mode
      if(passed&&get('course-next').hidden){
        // A lesson that ends with a warning has to be sailed again.
        const well='task' in score&&score.task.startsWith('✓'),following=well?course.after(passed):undefined
        if(well)course.pass(passed)
        const button=get('course-next')
        button.textContent=!well?'Repetir la lección':following?'Siguiente: '+following.title:'Volver a la escuela'
        button.onclick=()=>!well?reset(passed):following?reset(following.id):course.open()
        button.hidden=false
      }
      get('load').textContent='Tensión '+Math.round(loadRatio(s,c)*100)+'%'
      lastUi=now
    }
  }
  cinema=cinemaEntry({menu:cameraList,canvas,boat:s,map:far?.id??'rias',viewfinder,invalidate,
    available:()=>free()&&!vigil&&!s.capsize&&!s.overboard&&!arcade&&!opening&&!title&&!replay.active&&!visit&&
      !scenic&&!magnified&&!s.deck&&!settings.open&&school.hidden&&get('chart-panel').hidden,
    release:()=>{listCameras(false);release()},
    paused:()=>paused,pause:stop=>{if(stop!==paused)get('pause').click()},
    sky:document.querySelector<HTMLSelectElement>('#light')!,liveSky:wantsReal})
  if(search.get('modo')==='farina')void openExpress()
  hoist(7)
  await painted()
  frame(previous)
  get('status').textContent=''
  get('splash').hidden=true
  if(search.get('cine')==='1')void cinema.open()
  // El rojo del ocaso solo acompaña a la portada.
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content='#0d263e'
}
launch().catch(e=>{console.error(e);get('hoist').hidden=true;get('status').textContent='No se pudo iniciar el 3D. Prueba con WebGPU o WebGL 2 habilitado.'})
