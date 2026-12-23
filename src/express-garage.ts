// Side elevations of the two craft for the selector. The bow points right.
// Tones come from the panel, so both icons follow the palette of the app.
const engines=Array.from({length:3},(_,i)=>`<g transform="translate(${3+i*4.6} ${i*-.5})">
  <path class="dark" d="M2 23q0-6 5-6.4l5 .5q3 .8 2.9 5l-.6 8.9H3Z"/>
  <path class="hot" d="m3.2 25 10.6-2.3v1.9L3.2 27Z"/>
  <path class="dark" d="M7 31h4.5l.8 14 3 1.4H6l.8-3Z"/></g>`).join('')

export const launchIcon=`<svg viewBox="0 0 150 56" aria-hidden="true">
  ${engines}
  <path class="hull" d="M23 31h92q17-1.5 31-9.5-5 13.5-20 20-7 3-17 3H31q-5 0-6-5Z"/>
  <path class="tube" d="M20 29.5q0-4 4.5-4H108q19 0 38-6 2.5 0 1 3-13 9.5-37 10H25q-5 0-5-3Z"/>
  <path class="hot" d="M23 31.5h88q18-.5 31-7.5l-1.5 3q-12 6.5-30 7H24Z"/>
  <path class="load" d="M29 15h13v10.5H29Zm14.5 0h13v10.5h-13Z"/>
  <path class="dark" d="M34 15h2.2v10.5H34Zm14.5 0h2.2v10.5h-2.2ZM61 14.5q1.5-3 4-1l1.5 12h-6Zm14 11 2-10h13l5 10Z"/>
  <path class="glass" d="m78 15.5 7.5-9q8 2.5 13.5 10l-3.5 1Z"/>
  <circle class="man" cx="70.5" cy="6.5" r="3.4"/><path class="hot" d="M66 11q5-2.5 8.5.5l2.5 10.5H66Z"/>
  <path class="dark" d="m73 13 7 4-.8 1.800-7.2-2.3Z"/>
</svg>`

export const jetIcon=`<svg viewBox="0 0 150 56" aria-hidden="true">
  <path class="tube" d="M20 33q2-5 9-5l49-1q6-8 17-8.5 18 1 37 12.5 4 3-2 6-12 7-30 7.5H34q-11-.5-14-11.5Z"/>
  <path class="hull" d="M19 35q48 4 115-2-9 11-31 13H37q-14-.5-18-11Z"/>
  <path class="mint" d="M20 32.5q50 4 114-1.5l-1 2.800q-62 5.2-112 1.5Zm64-6.5q6-6.5 14-5.5 13 2 23 7.5-22-3.5-37-2Z"/>
  <path class="dark" d="M38 27q2-6 9-6h18q9 0 14 6l-3 2H40Z"/>
  <path class="dark" d="m92 20-6-8 2-1.6 9 9.100ZM82 11.5q4-2 8-1.2l-.5 2.6-7 .8Z"/>
  <path class="load" d="M23 17h12.5v10H23Z"/><path class="dark" d="M28 17h2.2v10H28ZM12 35h8v6h-6q-3-2-2-6Z"/>
  <circle class="man" cx="70" cy="3.9" r="3.5"/><path class="hot" d="M63 9.5q5-3 9.5.5l1 12H61Z"/>
  <path class="dark" d="m70 11 14 1.2-.3 2.2L70 15Zm-7 9.5 14 1 5 11-4.5 1.2-4-7.5-11.5.8Z"/>
</svg>`

// Read straight from the race: top speed, response, helm and target size.
export const craft=[
  {id:'launch',name:'Planeadora',badge:'6 × 450',line:'Doce metros de goma y mala fama',icon:launchIcon,
    stats:{Punta:.98,Arranque:.66,Giro:.62,Esquiva:.5}},
  {id:'jet',name:'Moto de agua',badge:'Turbochorro',line:'Pequeña, nerviosa y cargada hasta arriba',icon:jetIcon,
    stats:{Punta:.92,Arranque:.94,Giro:.9,Esquiva:.88}}
] as const

export const bars=(jet:boolean)=>Object.entries(craft[jet?1:0].stats).map(([name,v])=>
  `<li><span>${name}</span><i style="--v:${v}"></i></li>`).join('')
