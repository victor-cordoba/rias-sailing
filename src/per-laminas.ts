// Plates for the PER vocabulary that the hulls of the game cannot show:
// what goes inside the boat, the ground tackle, the rudder, the propeller,
// the measures. Each plate is a drawing of 360 by 400 with the place of
// every term on it. Whatever carries the class `p-term` lights up with it.
// Text only, no document: per-screen.ts puts the drawing on the page.
export type Spot2=readonly [number,number]
export type Plate={art:string,points:Readonly<Record<string,Spot2>>}
export const plateSize=[360,400] as const

const defs=`<defs>
<linearGradient id="lm-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#eadfca"/><stop offset="1" stop-color="#b9a88c"/></linearGradient>
<linearGradient id="lm-deck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7efdf"/><stop offset="1" stop-color="#d3c4a8"/></linearGradient>
<linearGradient id="lm-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4513c"/><stop offset="1" stop-color="#6d2a20"/></linearGradient>
<linearGradient id="lm-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79b5c"/><stop offset=".5" stop-color="#b87a40"/><stop offset="1" stop-color="#875427"/></linearGradient>
<linearGradient id="lm-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8fa"/><stop offset=".45" stop-color="#a9b8c1"/><stop offset=".6" stop-color="#8496a1"/><stop offset="1" stop-color="#c8d3d9"/></linearGradient>
<linearGradient id="lm-rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef3f5"/><stop offset=".5" stop-color="#93a4af"/><stop offset="1" stop-color="#d5dde1"/></linearGradient>
<linearGradient id="lm-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d58c"/><stop offset=".5" stop-color="#c1913f"/><stop offset="1" stop-color="#7f5a22"/></linearGradient>
<linearGradient id="lm-iron" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dbe4e9"/><stop offset=".5" stop-color="#8698a4"/><stop offset="1" stop-color="#4d5f6b"/></linearGradient>
<linearGradient id="lm-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d93a8" stop-opacity=".75"/><stop offset="1" stop-color="#0f4a60" stop-opacity=".55"/></linearGradient>
<linearGradient id="lm-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a2b"/><stop offset="1" stop-color="#241b15"/></linearGradient>
<linearGradient id="lm-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9eef5"/><stop offset=".5" stop-color="#4f9db2"/><stop offset="1" stop-color="#1f5a70"/></linearGradient>
</defs>`
const plate=(body:string,points:Plate['points']):Plate=>({art:defs+body,points})
const caption=(x:number,y:number,text:string,anchor='start')=>`<text class="lm-text" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`
/** A chain along a path: long links, and the same links seen on edge. */
const chain=(d:string,w=5,cls='')=>`<g class="lm-line ${cls}"><path d="${d}" stroke="#243743" stroke-width="${w+2.4}"/><path d="${d}" stroke="#c7d2d8" stroke-width="${w}" stroke-dasharray="${w*1.1} ${w*1.35}"/><path d="${d}" stroke="#8fa1ac" stroke-width="${w*.4}"/></g>`
const head=(x:number,y:number,a:number,s=6)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0 L${-s*1.5} ${-s*.75} L${-s*1.1} 0 L${-s*1.5} ${s*.75}Z"/>`
/** A straight measure with a head at each end. */
function measure(id:string,x1:number,y1:number,x2:number,y2:number){
  const a=Math.atan2(y2-y1,x2-x1)*180/Math.PI
  return `<g class="lm-dim p-${id}"><path d="M${x1} ${y1}L${x2} ${y2}"/>${head(x2,y2,a)}${head(x1,y1,a+180)}</g>`
}
const guide=(d:string)=>`<path class="lm-guide" d="${d}"/>`
const water=(y:number,h:number,x=0,w=360)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#lm-sea)"/><path d="M${x} ${y}H${x+w}" stroke="#bfeaf0" stroke-width="1.4" fill="none"/>`

// ---- 1.1 The planes of the hull, seen from the side and from above ----
const profile='M26 88 C90 103 230 107 334 97 L328 140 C318 153 300 158 270 160 C200 169 110 166 74 150 C52 138 36 112 26 88Z'
const planos=plate(`
<path d="M150 158 L216 160 L208 196 C196 201 180 201 168 196Z" fill="url(#lm-under)"/>
<path d="M288 152 L312 148 L309 186 C303 190 297 190 293 186Z" fill="url(#lm-under)"/>
<g class="p-casco"><path d="${profile}" fill="url(#lm-hull)"/><path d="M46 126 C56 142 62 146 74 150 C110 166 200 169 270 160 C300 158 318 153 327 142 L328 136 C240 141 130 139 46 126Z" fill="url(#lm-under)"/></g>
<path d="M108 99 C118 79 150 72 192 72 C228 72 242 82 250 103 C200 105 150 104 108 99Z" fill="url(#lm-deck)"/>
<path d="M142 88 C156 82 176 81 196 81 L194 91 C174 92 156 92 142 88Z M206 81 C218 82 226 85 231 91 L206 91Z" fill="url(#lm-glass)"/>
<g class="p-manguerote"><path d="M206 73 L206 56 C206 42 196 36 182 38 C176 39 175 52 181 54 C190 54 194 58 194 64 L194 73Z" fill="url(#lm-steel)"/><ellipse cx="181" cy="46" rx="4.5" ry="8.5" fill="#122632"/></g>
<g class="p-flotacion"><ellipse cx="181" cy="138" rx="176" ry="15" fill="#5cc4d8" fill-opacity=".38" stroke="#bdeff6" stroke-width="1.6"/></g>
${caption(8,24,'De perfil')}${caption(8,236,'Desde arriba')}
<path d="M22 312 C70 264 180 248 270 254 C312 256 332 264 338 276 L338 348 C332 360 312 368 270 370 C180 376 70 360 22 312Z" fill="url(#lm-deck)"/>
<g class="lm-line p-costado"><path d="M22 312 C70 264 180 248 270 254 C312 256 330 262 338 274 M22 312 C70 360 180 376 270 370 C312 368 330 362 338 350" stroke="#8f6a3f" stroke-width="5"/></g>
<path d="M98 312 C112 284 150 274 222 276 L222 348 C150 350 112 340 98 312Z" fill="#fdf7ea" stroke="#a8977a" stroke-width="1.2"/>
<g class="p-tragaluz"><path d="M140 290 C154 284 180 283 204 284 L204 297 C182 297 158 298 138 302Z" fill="url(#lm-glass)"/><path d="M140 334 C154 340 180 341 204 340 L204 327 C182 327 158 326 138 322Z" fill="url(#lm-glass)"/></g>
<rect x="234" y="276" width="94" height="72" rx="14" fill="#cbb58f" stroke="#8f7a58" stroke-width="1.4"/><rect x="242" y="290" width="86" height="44" rx="8" fill="#a98d62"/>
<g class="p-imbornal"><circle cx="318" cy="299" r="5" fill="#10222d" stroke="url(#lm-steel)" stroke-width="2.6"/><circle cx="318" cy="325" r="5" fill="#10222d" stroke="url(#lm-steel)" stroke-width="2.6"/></g>
<g class="lm-line p-crujia"><path d="M6 312H354" stroke="#d2452f" stroke-width="2.6" stroke-dasharray="14 5 3 5"/></g>`,
{casco:[66,118],flotacion:[336,138],manguerote:[192,48],costado:[120,354],crujia:[66,312],tragaluz:[172,290],imbornal:[318,325]})

// ---- 1.2 The skeleton, cut along and across ----
const top=(x:number)=>{const t=(x-24)/306;return 52+10*t+22*t*(1-t)}
const low=(x:number)=>x<80?52+108*((x-24)/56)**.72:160+13*Math.sin(Math.PI*(x-80)/238)
const run=(f:(x:number)=>number,from:number,to:number)=>{
  const n=24,list=[]
  for(let i=0;i<=n;i++){const x=from+(to-from)*i/n;list.push(x.toFixed(1)+' '+f(x).toFixed(1))}
  return list.join('L')
}
const ribs=[46,64,84,106,128,150,206,228,250,272,294].map(x=>`<path d="M${x} ${top(x).toFixed(1)}C${x-4} ${(top(x)+30).toFixed(1)} ${x-3} ${(low(x)-22).toFixed(1)} ${x+3} ${low(x).toFixed(1)}"/>`).join('')
const estructura=plate(`${caption(8,24,'Corte a lo largo')}${caption(8,226,'Corte a lo ancho')}
<path d="M${run(top,24,330)}L318 160L${run(low,316,24)}Z" fill="url(#lm-in)"/>
<g class="lm-line p-cuaderna" stroke="#d99a58" stroke-width="5.5">${ribs}</g>
<g class="p-mamparo"><path d="M170 ${top(170).toFixed(1)}L188 ${top(188).toFixed(1)}L188 ${low(188).toFixed(1)}L170 ${low(170).toFixed(1)}Z" fill="#f0e2c5" stroke="#8c6a3e" stroke-width="1.5"/></g>
<path class="lm-line" d="M${run(top,24,330)}" stroke="#f4ead6" stroke-width="6"/>
<path class="lm-line" d="M${run(low,24,82)}" stroke="#a36a35" stroke-width="10"/>
<g class="lm-line p-quilla"><path d="M${run(low,80,318)}" stroke="#7c4a20" stroke-width="15"/><path d="M${run(x=>low(x)-3,82,314)}" stroke="#c68546" stroke-width="4"/></g>
<g class="lm-line p-codaste"><path d="M318 158L330 62" stroke="#8a5526" stroke-width="12"/><path d="M315 156L327 64" stroke="#cf9152" stroke-width="3.5"/></g>
<path d="M78 256 C80 314 112 352 168 366 L192 366 C248 352 280 314 282 256Z" fill="url(#lm-in)"/>
<path class="lm-line" d="M74 254 C76 318 110 358 168 372 M286 254 C284 318 250 358 192 372" stroke="#f4ead6" stroke-width="7"/>
<g class="lm-line p-cuaderna"><path d="M84 260 C87 312 116 346 172 359 M276 260 C273 312 244 346 188 359" stroke="#c98a49" stroke-width="9"/></g>
<g class="p-quilla"><path d="M167 354H193V394H167Z" fill="url(#lm-wood)"/></g>
<g class="lm-line p-bao"><path d="M84 262 Q180 240 276 262" stroke="#8a5526" stroke-width="13"/><path d="M86 259 Q180 237 274 259" stroke="#d79b5c" stroke-width="5"/></g>
<path class="lm-line" d="M76 251 Q180 227 284 251" stroke="#f4ead6" stroke-width="5"/>
<g class="p-regala"><path d="M62 240 H90 C94 240 94 250 90 250 H62 C58 250 58 240 62 240Z M270 240 H298 C302 240 302 250 298 250 H270 C266 250 266 240 270 240Z" fill="url(#lm-wood)" stroke="#5f3a17"/></g>`,
{cuaderna:[106,116],mamparo:[179,108],quilla:[232,172],codaste:[325,108],bao:[180,252],regala:[284,245]})

// ---- 1.2 The bottom of the boat: sole, bilge, seacock and pump ----
const fondo=plate(`${caption(8,24,'El barco cortado a lo ancho')}
${water(120,280)}
<path d="M26 62 C30 205 82 292 160 322 L164 378 L196 378 L200 322 C278 292 330 205 334 62Z" fill="url(#lm-hull)"/>
<path d="M26.8 120 C36 222 86 294 160 322 L164 378 L196 378 L200 322 C274 294 324 222 333.2 120Z" fill="url(#lm-under)"/>
<path d="M38 62 C44 198 92 282 166 311 L194 311 C268 282 316 198 322 62Z" fill="url(#lm-in)"/>
<g class="p-sentina"><path d="M77 222 C98 264 128 294 166 311 L194 311 C232 294 262 264 283 222Z" fill="#17323b"/><path d="M116 272 C130 290 148 303 166 311 L194 311 C212 303 230 290 244 272 C214 277 150 268 116 272Z" fill="#4f9db2" fill-opacity=".85"/></g>
<g class="p-plan"><path d="M66 206 H294 L288 221 H72Z" fill="url(#lm-wood)"/><path d="M100 206V221M138 206V221M180 206V221M222 206V221M260 206V221" stroke="#5f3a17" stroke-width="1.2"/></g>
<path class="lm-line" d="M118 246 C132 232 126 218 126 196" stroke="#1a2830" stroke-width="11"/><path class="lm-line" d="M118 246 C132 232 126 218 126 196" stroke="#5d7480" stroke-width="6" stroke-dasharray="2 3"/>
<g class="p-grifo" transform="translate(101 264) rotate(43)"><path d="M-9 12 V-4 H9 V12Z" fill="#10222d"/><rect x="-17" y="-7" width="34" height="8" rx="3" fill="url(#lm-bronze)" stroke="#5c3f12"/><path d="M-9 -7 V-30 H9 V-7Z" fill="url(#lm-bronze)" stroke="#5c3f12"/><circle cx="0" cy="-17" r="11" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.3"/><path d="M0 -17 H34" stroke="#7d2415" stroke-width="9" stroke-linecap="round"/><path d="M0 -17 H34" stroke="#d2452f" stroke-width="6" stroke-linecap="round"/></g>
<g class="p-bomba"><path class="lm-line" d="M186 300 C190 250 214 236 232 190" stroke="#1a2830" stroke-width="10"/><path class="lm-line" d="M186 300 C190 250 214 236 232 190" stroke="#5d7480" stroke-width="5" stroke-dasharray="2 3"/><path class="lm-line" d="M262 150 C268 108 290 92 330 92" stroke="#1a2830" stroke-width="10"/><path class="lm-line" d="M262 150 C268 108 290 92 330 92" stroke="#5d7480" stroke-width="5" stroke-dasharray="2 3"/><path d="M220 204 V168 C220 146 274 146 274 168 V204Z" fill="url(#lm-steel)" stroke="#3b4d58"/><path d="M226 166 C232 152 262 152 268 166Z" fill="#2b3a43"/><path d="M240 156 L206 116" stroke="#2b3a43" stroke-width="6" stroke-linecap="round"/><circle cx="205" cy="114" r="7" fill="#d2452f"/></g>
<path d="M336 92 C348 94 350 106 350 118" stroke="#a7e3ee" stroke-width="5" stroke-linecap="round" fill="none"/>`,
{plan:[166,213],sentina:[166,286],grifo:[113,252],bomba:[247,180]})

// ---- 1.3 The windlass and the rode ----
const cogs=Array.from({length:7},(_,i)=>`<path d="M211 ${78+i*13}h34" stroke="#5c3f12" stroke-width="3.5"/>`).join('')
const molinete=plate(`
<path d="M0 176 C120 166 240 166 360 172 L360 194 C240 190 120 190 0 198Z" fill="url(#lm-wood)"/>
<path d="M30 120 H330" stroke="#50626d" stroke-width="12"/><path d="M30 118 H330" stroke="#dfe7eb" stroke-width="4"/>
<path d="M14 92 C22 104 22 136 14 148 H40 C32 136 32 104 40 92Z" fill="url(#lm-steel)" stroke="#50626d"/>
<g class="p-molinete"><path d="M52 174 L58 88 C60 66 82 58 102 58 C124 58 142 66 144 88 L150 174Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.5"/><path d="M70 98 C72 82 86 76 102 76 C118 76 130 82 132 98" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/><circle cx="101" cy="120" r="17" fill="#7d909b" stroke="#465864"/><circle cx="101" cy="120" r="7" fill="#e9eff2"/></g>
<g class="p-embrague"><path d="M164 92 L190 76 V164 L164 148Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.5"/><path d="M176 84 L170 44" stroke="#35464f" stroke-width="7" stroke-linecap="round"/><circle cx="169" cy="40" r="8" fill="#d2452f"/></g>
<g class="p-barboten"><path d="M206 66 H250 C243 82 243 158 250 174 H206 C213 158 213 82 206 66Z" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.5"/>${cogs}</g>
<g class="p-freno"><path d="M270 82 C276 74 300 74 306 82 V158 C300 166 276 166 270 158Z" fill="#35464f"/><path d="M276 80 V160 M284 78 V162 M292 78 V162 M300 80 V160" stroke="#71848f" stroke-width="2"/><path d="M288 78 V50" stroke="#a9b8c1" stroke-width="6"/><ellipse cx="288" cy="46" rx="28" ry="9" fill="none" stroke="#d2452f" stroke-width="6"/><path d="M260 46H316" stroke="#d2452f" stroke-width="3"/></g>
${water(232,168)}
<path d="M0 384 C90 374 220 392 360 380 V400 H0Z" fill="#b79f72"/>
${chain('M228 74 L228 180 C230 250 232 300 190 334 C168 350 150 353 124 356',9,'p-linea')}
<g class="p-grillete"><path d="M128 346 C108 342 100 348 100 356 C100 364 108 370 128 366" fill="none" stroke="#50626d" stroke-width="9" stroke-linecap="round"/><path d="M128 346 C108 342 100 348 100 356 C100 364 108 370 128 366" fill="none" stroke="#e3eaee" stroke-width="4" stroke-linecap="round"/><path d="M126 338V374" stroke="#d9a94f" stroke-width="6" stroke-linecap="round"/></g>
<g fill="none" stroke="url(#lm-iron)" stroke-linecap="round"><path d="M100 356 L34 368" stroke-width="9"/><path d="M50 336 C28 346 24 372 40 390" stroke-width="10"/></g>`,
{molinete:[101,92],embrague:[177,122],barboten:[228,122],freno:[288,122],linea:[222,290],grillete:[114,356]})

// ---- 1.3 The anchor without a stock ----
const fluke=(s:1|-1)=>{const x=(v:number)=>180+s*v;return `M${x(92)} 284 L${x(146)} 196 C${x(154)} 222 ${x(150)} 262 ${x(128)} 296Z`}
const ancla=plate(`
<g class="p-cana"><path d="M168 82 C170 74 190 74 192 82 L199 316 H161Z" fill="url(#lm-rod)" stroke="#465864" stroke-width="1.5"/><circle cx="180" cy="88" r="6" fill="#122632"/></g>
<g class="p-arganeo"><circle cx="180" cy="56" r="27" fill="none" stroke="#465864" stroke-width="12"/><circle cx="180" cy="56" r="27" fill="none" stroke="#dbe4e9" stroke-width="6"/></g>
<g class="p-brazo"><path d="M180 352 C120 350 72 312 50 246 L66 238 C88 288 130 318 180 320 C230 318 272 288 294 238 L310 246 C288 312 240 350 180 352Z" fill="url(#lm-iron)" stroke="#34444e" stroke-width="1.5"/></g>
<g class="p-una"><path d="${fluke(1)}" fill="url(#lm-iron)" stroke="#34444e" stroke-width="1.8"/></g>
<path d="${fluke(-1)}" fill="#64767f" stroke="#34444e" stroke-width="1.8"/>
<g class="p-mapa"><path d="M85 276 L39 212 C34 232 38 262 56 286Z" fill="url(#lm-steel)"/></g>
<g class="p-pico"><path d="M34 196 C26 214 27 226 29 236 L54 228Z" fill="url(#lm-bronze)" stroke="#5c3f12"/></g>
<g class="p-cruz"><path d="M148 322 C158 312 202 312 212 322 C214 342 198 364 180 370 C162 364 146 342 148 322Z" fill="url(#lm-iron)" stroke="#34444e" stroke-width="1.5"/></g>`,
{arganeo:[180,30],cana:[180,186],cruz:[180,340],brazo:[252,324],una:[312,248],mapa:[60,262],pico:[38,210]})

// ---- 1.3 Three shapes of anchor ----
const tipos=plate(`
<g class="p-arado"><path d="M22 58 L32 44 C78 66 112 92 126 138 L106 148 C92 108 66 82 22 58Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.5"/><circle cx="33" cy="55" r="5" fill="#122632"/><path d="M30 176 C58 140 92 128 134 132 C150 136 152 152 138 160 C104 168 66 172 30 176Z" fill="url(#lm-iron)" stroke="#34444e" stroke-width="1.5"/><path d="M30 176 C70 160 104 148 143 146" stroke="#eef3f5" stroke-width="2.5" fill="none"/><path d="M30 176 C66 178 112 176 140 158 C128 184 84 192 30 176Z" fill="#465864"/></g>
<g class="p-rezon"><path d="M262 40 H274 L277 150 H259Z" fill="url(#lm-rod)" stroke="#465864" stroke-width="1.3"/><circle cx="268" cy="30" r="11" fill="none" stroke="#dbe4e9" stroke-width="5"/><g fill="none" stroke-linecap="round"><path d="M268 156 C228 160 206 138 204 104 M268 156 C308 160 330 138 332 104" stroke="#34444e" stroke-width="13"/><path d="M268 156 C228 160 206 138 204 104 M268 156 C308 160 330 138 332 104" stroke="#a9b8c1" stroke-width="8"/><path d="M268 156 C246 168 240 150 240 122 M268 156 C290 168 296 150 296 122" stroke="#34444e" stroke-width="13"/><path d="M268 156 C246 168 240 150 240 122 M268 156 C290 168 296 150 296 122" stroke="#dbe4e9" stroke-width="8"/></g><g fill="#eef3f5" stroke="#34444e"><path d="M204 88 L214 112 L195 112Z"/><path d="M332 88 L341 112 L322 112Z"/><path d="M240 104 L250 128 L231 128Z"/><path d="M296 104 L305 128 L286 128Z"/></g><circle cx="268" cy="156" r="10" fill="url(#lm-iron)"/></g>
<g class="p-danforth"><path d="M70 356 H290" stroke="#465864" stroke-width="11" stroke-linecap="round"/><path d="M70 354 H290" stroke="#e3eaee" stroke-width="4" stroke-linecap="round"/><path d="M166 354 L112 238 C106 228 100 232 100 242 L118 366 H166Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.5"/><path d="M194 354 L248 238 C254 228 260 232 260 242 L242 366 H194Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.5"/><path d="M150 348 L109 250 M210 348 L251 250" stroke="#6b7e89" stroke-width="2"/><path d="M173 224 H187 L191 366 H169Z" fill="url(#lm-rod)" stroke="#465864" stroke-width="1.5"/><circle cx="180" cy="234" r="4.5" fill="#122632"/><path d="M134 362 H226 L216 380 H144Z" fill="url(#lm-iron)" stroke="#34444e"/></g>`,
{arado:[96,150],rezon:[268,96],danforth:[180,330]})

// ---- 1.3 The words of the manoeuvre, one small scene each ----
const hook=(x:number,y:number,a=0,s=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="none" stroke="#e8eef1" stroke-width="3" stroke-linecap="round"><circle cx="0" cy="-16" r="3"/><path d="M0 -12V6M-10 -3C-9 4-5 7 0 7C5 7 9 4 10 -3M-10 -3l-3 4M-10 -3l4 2M10 -3l3 4M10 -3l-4 2"/></g>`
let cells=0
/** A scene of 172 by 92: the bow over the water and whatever it is doing. */
function scene(id:string,col:number,row:number,body:string){
  const x=4+col*180,y=4+row*99,clip='lm-c'+cells++
  return `<g class="p-${id}" transform="translate(${x} ${y})"><clipPath id="${clip}"><rect width="172" height="92" rx="14"/></clipPath><g clip-path="url(#${clip})">
<rect width="172" height="92" fill="#8fc3d1"/><rect y="34" width="172" height="58" fill="#1d6478"/><path d="M0 34H172" stroke="#dff6fa" stroke-width="1.4"/><path d="M0 82C50 76 110 86 172 79V92H0Z" fill="#c4aa78"/>
<path d="M0 11 C22 13 46 11 66 5 C60 21 54 33 42 43 C26 47 12 47 0 47Z" fill="url(#lm-hull)"/><path d="M0 34 H51 C48 38 45 41 42 43 C26 47 12 47 0 47Z" fill="url(#lm-under)"/>
${body}</g><rect class="lm-frame" width="172" height="92" rx="14"/></g>`
}
const pull=(d:string,x:number,y:number,a:number)=>`<g class="lm-go"><path d="${d}"/>${head(x,y,a,7)}</g>`
const maniobra=plate([
  scene('pendura',0,0,chain('M62 9 L66 14',2.4)+hook(67,34)),
  scene('filar',1,0,chain('M62 9 C80 62 96 78 138 78',2.4)+hook(150,78,80,.8)+pull('M84 22 C92 40 100 50 112 57',116,59,32)),
  scene('pique',0,1,chain('M62 9 L63 58',2.4)+hook(63,74)),
  scene('virar',1,1,chain('M62 9 C86 42 112 64 138 76',2.4)+hook(150,78,70,.8)+pull('M120 48 C110 40 98 28 88 16',85,12,232)),
  scene('zarpar',0,2,chain('M62 9 L63 44',2.4)+hook(63,61)+'<g fill="#d9c08c" fill-opacity=".8"><circle cx="48" cy="78" r="6"/><circle cx="76" cy="77" r="7"/><circle cx="62" cy="80" r="5"/><circle cx="88" cy="81" r="4"/><circle cx="38" cy="81" r="3.5"/></g>'),
  scene('levar',1,2,chain('M62 9 L63 42',2.4)+hook(63,59)+pull('M98 78 V24',98,16,-90)),
  scene('clara',0,3,chain('M62 9 L64 14',2.4)+hook(65,31)+'<path d="M50 40C58 37 72 37 82 40M44 46C58 42 76 42 90 46" stroke="#dff6fa" stroke-width="2" fill="none"/><path d="M104 24l9 10 18-22" stroke="#7be3a4" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')
].join(''),{pendura:[120,24],filar:[336,26],pique:[120,123],virar:[336,125],zarpar:[140,222],levar:[336,224],clara:[120,370]})

// ---- 1.4 The rudder and what turns it ----
const spokes=Array.from({length:6},(_,i)=>`<path d="M74 66L${(74+34*Math.cos(i*Math.PI/3)).toFixed(1)} ${(66+34*Math.sin(i*Math.PI/3)).toFixed(1)}"/>`).join('')
const timon=plate(`${water(216,184)}
<path d="M0 122 C100 118 220 114 326 116 L304 214 C292 226 262 232 220 238 C140 250 60 254 0 254Z" fill="url(#lm-hull)"/>
<path d="M0 216 H303 C292 226 262 232 220 238 C140 250 60 254 0 254Z" fill="url(#lm-under)"/>
<path d="M0 132 C100 128 210 125 308 126 L292 206 C262 220 130 240 0 242Z" fill="url(#lm-in)"/>
<path d="M62 122 L68 66 H80 L86 121Z" fill="url(#lm-steel)" stroke="#465864"/>
<g stroke="#dbe4e9" stroke-width="3" fill="none">${spokes}<circle cx="74" cy="66" r="35" stroke="#465864" stroke-width="9"/><circle cx="74" cy="66" r="35" stroke-width="4"/></g>
<g class="p-mecha"><path d="M243 82 H259 V300 H243Z" fill="url(#lm-rod)" stroke="#465864" stroke-width="1.3"/></g>
<path d="M214 156 C224 142 278 142 288 156 L284 170 H218Z" fill="url(#lm-iron)" stroke="#34444e"/>
<g class="lm-line p-guardines"><path d="M74 100 V172 C74 184 80 190 92 188 L216 164" stroke="#10222d" stroke-width="7"/><path d="M74 100 V172 C74 184 80 190 92 188 L216 164" stroke="#ffd27d" stroke-width="3.5" stroke-dasharray="5 2"/></g>
<circle cx="86" cy="178" r="10" fill="url(#lm-steel)" stroke="#34444e"/><circle cx="86" cy="178" r="3" fill="#34444e"/>
<g class="p-limera"><path d="M234 186 H243 V234 H234Z M259 186 H268 V229 H259Z" fill="url(#lm-bronze)" stroke="#5c3f12"/><path d="M228 180 H243 V189 H228Z M259 180 H274 V189 H259Z" fill="url(#lm-bronze)" stroke="#5c3f12"/></g>
<g class="p-pala"><path d="M226 244 C240 240 272 238 288 236 C294 292 290 340 276 380 C262 388 242 388 232 382 C224 334 222 290 226 244Z" fill="url(#lm-hull)" stroke="#8f7a58" stroke-width="1.5"/><path d="M251 246V340" stroke="#a8977a" stroke-width="2" stroke-dasharray="5 5"/></g>
<g class="p-cana-timon"><path d="M256 76 C220 66 180 70 136 58 C128 56 126 66 134 69 C176 82 220 82 256 94Z" fill="url(#lm-wood)" stroke="#5f3a17" stroke-width="1.3"/><rect x="239" y="74" width="24" height="22" rx="5" fill="url(#lm-steel)" stroke="#465864"/></g>`,
{'cana-timon':[172,72],mecha:[251,128],guardines:[140,179],limera:[251,206],pala:[256,312]})

// ---- 1.5 The propeller and its shaft ----
const helice=plate(`<rect width="360" height="400" rx="18" fill="url(#lm-sea)"/>
<path d="M0 40 C90 56 190 74 262 74 C250 110 218 138 200 172 L200 238 C150 290 70 318 0 326Z" fill="url(#lm-hull)"/>
<path d="M0 62 C80 76 150 88 222 92 C206 118 190 140 182 170 L182 232 C136 272 70 296 0 304Z" fill="url(#lm-in)"/>
<path d="M0 154 C20 150 30 160 30 176 V232 C30 248 18 254 0 252Z" fill="url(#lm-iron)" stroke="#34444e"/>
<g class="p-eje"><path d="M28 194 H244 V212 H28Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.3"/><path d="M44 180 H58 V226 H44Z" fill="url(#lm-steel)" stroke="#465864"/></g>
<g class="p-bocina"><path d="M126 184 H212 C218 184 218 222 212 222 H126 C120 222 120 184 126 184Z" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.5"/><path d="M134 184V222M204 184V222" stroke="#7f5a22" stroke-width="2"/></g>
<g class="p-pala-helice"><path d="M240 192 C222 150 226 92 254 66 C282 88 280 150 262 192Z" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.5"/><path d="M240 214 C222 256 226 314 254 340 C282 318 280 256 262 214Z" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.5"/><path d="M252 82 C244 116 244 156 249 186 M252 324 C244 290 244 250 249 220" stroke="#fff3cf" stroke-opacity=".7" stroke-width="2.5" fill="none"/></g>
<g class="p-nucleo"><path d="M230 186 C236 180 268 180 276 186 V220 C268 226 236 226 230 220Z" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.5"/></g>
<g class="p-capacete"><path d="M277 185 C304 186 322 194 328 203 C322 212 304 220 277 221Z" fill="url(#lm-steel)" stroke="#465864" stroke-width="1.5"/></g>`,
{eje:[88,203],bocina:[168,203],nucleo:[252,203],'pala-helice':[252,118],capacete:[300,203]})

// ---- 1.5 Which way it turns, always from astern and going ahead ----
const blade='M0 -5 C-20 -14 -27 -36 -13 -49 C3 -52 14 -32 6 -6Z'
/** Three blades; `way` 1 turns clockwise. */
const screw=(x:number,y:number,s:number,way:1|-1)=>`<g transform="translate(${x} ${y}) scale(${s*way} ${s})"><g class="lm-turn">${[0,120,240].map(a=>`<path transform="rotate(${a})" d="${blade}" fill="url(#lm-bronze)" stroke="#5c3f12" stroke-width="1.5"/>`).join('')}</g><circle r="9" fill="url(#lm-steel)" stroke="#465864"/></g>`
const spin=(x:number,y:number,r:number,way:1|-1)=>`<g class="lm-go" transform="translate(${x} ${y}) scale(${way} 1)"><path d="M${-r*.72} ${-r*.69}A${r} ${r} 0 0 1 ${r*.82} ${-r*.57}"/>${head(r*.9,-r*.45,62,7)}</g>`
const giro=plate(`${caption(180,18,'Vistas desde popa, con el barco avante','middle')}
<g class="p-dextrogira">${screw(92,112,1,1)}${spin(92,112,64,1)}</g>
<g class="p-levogira">${screw(268,112,1,-1)}${spin(268,112,64,-1)}</g>
<g class="p-gemelas"><path d="M16 232 C60 226 130 226 172 232 C170 262 158 284 134 292 C110 300 78 300 54 292 C30 284 18 262 16 232Z" fill="url(#lm-hull)"/><path d="M26 268 C62 264 126 264 162 268 C156 280 148 287 134 292 C110 300 78 300 54 292 C40 287 32 280 26 268Z" fill="url(#lm-under)"/>${screw(52,328,.62,-1)}${screw(136,328,.62,1)}${spin(52,328,42,-1)}${spin(136,328,42,1)}</g>
<g class="p-abatible"><path d="M196 286 H262 V302 H196Z" fill="url(#lm-steel)" stroke="#465864"/><path d="M258 280 H282 C290 280 290 308 282 308 H258Z" fill="url(#lm-bronze)" stroke="#5c3f12"/><g fill="none" stroke="#f3d58c" stroke-width="1.8" stroke-dasharray="5 4"><path d="M266 280 C248 262 252 232 268 220 C284 232 288 262 278 280Z"/><path d="M266 308 C248 326 252 356 268 368 C284 356 288 326 278 308Z"/></g><path d="M276 282 C300 270 330 272 348 284 C330 294 300 294 278 292Z" fill="url(#lm-bronze)" stroke="#5c3f12"/><path d="M276 306 C300 318 330 316 348 304 C330 295 300 295 278 296Z" fill="url(#lm-bronze)" stroke="#5c3f12"/><g class="lm-go"><path d="M288 232 C306 238 316 248 322 260"/>${head(324,265,68,7)}<path d="M288 356 C306 350 316 340 322 328"/>${head(324,323,-68,7)}</g></g>`,
{dextrogira:[92,112],levogira:[268,112],gemelas:[94,262],abatible:[268,294]})

// ---- 1.6 Lengths and breadths ----
const medidas=plate(`${caption(8,16,'De perfil')}${caption(8,232,'Desde arriba')}
<path d="M26 88 C90 103 230 107 334 97 L328 148 C316 172 292 182 256 186 C190 194 112 192 78 174 C54 156 38 120 26 88Z" fill="url(#lm-hull)"/>
<path d="M50 138 H329 L328 148 C316 172 292 182 256 186 C190 194 112 192 78 174 C66 164 58 152 50 138Z" fill="url(#lm-under)"/>
<path d="M108 99 C118 79 150 72 192 72 C228 72 242 82 250 103 C200 105 150 104 108 99Z" fill="url(#lm-deck)"/>
<path d="M0 138H360" stroke="#bfeaf0" stroke-width="1.6"/><rect y="138" width="360" height="66" fill="#5cc4d8" fill-opacity=".2"/>
${guide('M26 88V34M334 97V34')}
${measure('eslora',26,42,334,42)}${measure('puntal',152,104,152,190)}${measure('francobordo',282,103,282,138)}
<path d="M22 314 C70 266 180 250 270 256 C312 258 332 266 338 278 L338 350 C332 362 312 370 270 372 C180 378 70 362 22 314Z" fill="url(#lm-deck)" stroke="#8f6a3f" stroke-width="3"/>
<path d="M110 314 C120 288 150 280 210 282 L210 346 C150 348 120 340 110 314Z" fill="#fdf7ea" stroke="#a8977a"/><rect x="262" y="282" width="68" height="64" rx="12" fill="#cbb58f" stroke="#8f7a58"/>
${measure('manga',92,271,92,357)}${measure('manga-maxima',240,255,240,373)}`,
{eslora:[180,42],puntal:[152,150],francobordo:[282,120],manga:[92,314],'manga-maxima':[240,314]})

// ---- 1.6 Draughts, trim and displacement ----
const calados=plate(`${caption(8,16,'Con más calado a popa')}
<path d="M0 82H360" stroke="#bfeaf0" stroke-width="1.6"/><rect y="82" width="360" height="118" fill="#5cc4d8" fill-opacity=".2"/>
<path d="M22 32 C100 50 230 58 340 50 L328 176 L62 130 C42 100 30 66 22 32Z" fill="url(#lm-hull)"/>
<path d="M36 82 H337 L328 176 L62 130 C50 114 42 98 36 82Z" fill="url(#lm-under)"/>
${guide('M62 130H352')}
${measure('calado-proa',72,82,72,132)}${measure('calado-medio',190,82,190,152)}${measure('calado-popa',300,82,300,171)}
${measure('asiento',344,130,344,178)}${guide('M328 177H352')}
${caption(8,222,'Lo que pesa el barco')}
${water(292,100,10,340)}
<g class="p-desplazamiento"><path d="M84 292 C92 338 124 362 168 368 L172 386 H188 L192 368 C236 362 268 338 276 292Z" fill="#7fe0ee" fill-opacity=".85" stroke="#e5fbff" stroke-width="2" stroke-dasharray="6 4"/></g>
<path d="M76 246 C124 238 236 238 284 246 C283 264 280 280 276 292 H84 C80 280 77 264 76 246Z" fill="url(#lm-hull)"/><path d="M128 243 C134 226 226 226 232 243Z" fill="url(#lm-deck)"/>`,
{'calado-proa':[72,106],'calado-medio':[190,116],'calado-popa':[300,112],asiento:[344,156],desplazamiento:[180,330]})

// ---- 1.7 Heeling, righting and the two sides of the wind ----
const yacht=(x:number,y:number,a:number,s:number)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-7 30 L7 30 L5 62 H-5Z" fill="#3c4a52"/><path d="M-40 -2 C-36 18 -20 32 0 34 C20 32 36 18 40 -2Z" fill="url(#lm-hull)"/><path d="M-33 15 C-24 27 -12 33 0 34 C12 33 24 27 33 15Z" fill="url(#lm-under)"/><path d="M0 -4 V-112" stroke="#dbe4e9" stroke-width="4"/><path d="M2 -108 C18 -80 26 -44 27 -12 C18 -9 9 -9 2 -10Z" fill="#fff6e8" stroke="#c9b694"/><path d="M0 -10 L30 -11" stroke="#8496a1" stroke-width="4"/></g>`
const gust=(y:number,x=8)=>`<path d="M${x} ${y} C${x+14} ${y-7} ${x+24} ${y+7} ${x+40} ${y}"/>${head(x+47,y-2,-12,6)}`
const escora=plate(`
<g class="p-barlovento"><rect x="2" y="2" width="174" height="206" rx="14" fill="#ffb139" fill-opacity=".13"/></g>
<g class="p-sotavento"><rect x="184" y="2" width="174" height="206" rx="14" fill="#5cc4d8" fill-opacity=".2"/></g>
<g class="lm-go">${gust(42)}${gust(66,18)}${gust(90)}</g>${caption(12,24,'Viento')}
${yacht(174,150,18,1)}<path d="M0 158 C60 152 120 164 180 158 C240 152 300 164 360 158 V208 H0Z" fill="url(#lm-sea)"/>
<g class="p-escorar"><rect x="2" y="222" width="174" height="174" rx="14" fill="#0d3247"/><g opacity=".3">${yacht(84,346,0,.8)}</g>${yacht(84,346,24,.8)}<g class="lm-go"><path d="M78 244 C98 242 116 248 130 258"/>${head(135,262,38,7)}</g><path d="M2 352 C50 347 110 357 176 352 V382 A14 14 0 0 1 162 396 H16 A14 14 0 0 1 2 382Z" fill="url(#lm-sea)"/></g>
<g class="p-adrizar"><rect x="184" y="222" width="174" height="174" rx="14" fill="#0d3247"/><g opacity=".3">${yacht(266,346,24,.8)}</g>${yacht(266,346,0,.8)}<g class="lm-go"><path d="M316 262 C304 250 292 245 278 243"/>${head(271,242,188,7)}</g><path d="M184 352 C232 347 292 357 358 352 V382 A14 14 0 0 1 344 396 H198 A14 14 0 0 1 184 382Z" fill="url(#lm-sea)"/></g>`,
{barlovento:[60,124],sotavento:[310,110],escorar:[40,318],adrizar:[320,318]})

export const plates={planos,estructura,fondo,molinete,ancla,tipos,maniobra,timon,helice,giro,medidas,calados,escora} as const
export type PlateId=keyof typeof plates
