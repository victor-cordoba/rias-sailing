import {peirao} from './cangas-salgueiron-site.ts'
import type {Coating} from './cangas-salgueiron-acabado.ts'

// Peirao de Salgueirón. Tejados del PNOA 2014 y 2023 (IET, Xunta de
// Galicia). Alzados interpretados a partir de las fotos de Lmbuga de 2013.
// La ficha de la revisión distingue el datum del terreno de la marea.
type Point=[number,number,number]
type Kind='box'|'wall'|'ashlar'|'shutter'|'pane'|'balcony'|'hip'|'gable'|'house'|'gallery'
type Area=(x:number,z:number,a:number)=>{
  put:(colour:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number,coat?:Coating)=>void
  beam:(colour:number,b:Point,e:Point,width:number,kind?:Kind)=>void
  slope?:(colour:number,u:number,v:number,w:number,h:number,d:number,h0:number,h1:number)=>void
  at:(u:number,v:number)=>{x:number,z:number}
}

const lime=0xe1ded1,iron=0x464c4d,granite=0xb5afa2
const colours=[0xccb8a9,0xd4b99f,0xb38777,0xdca978,0xe1b78a]
export const salgueironTone=(i:number)=>colours[i-29]

// En la foto hay un pie de sillería más ancho que el pretil. La malla
// de 8 m redondea la orilla. Estos quiebros siguen la última franja
// seca de la malla del juego, sin cambiar la costa ni la cota del fondo.
// V, U de la cara exterior, cota de coronación hasta el punto siguiente.
const toe=[
  [-37,8.02,1.77],[-32,8.2,2.11],[-20,10.85,2.32],[-10,7.28,1.57],
  [-4,7.28,2.08],[5,9.75,2.55],[13,10.45,3.16],[28,13.36,2.77],
  [32,13.31,2.65],[41,9.38,2.04],[47,9.74,2.32],[61,13.02,0]
]

// Sobre la dirección del cantil, los penachos del PNOA 2014 y 2017.
// El umbral y el agua comparten posición, normal exterior y cota de salida.
export function salgueironMouths(){
  const c=Math.cos(peirao.angle),s=Math.sin(peirao.angle)
  return [8.5,21.1].map(v=>{
    const i=toe.findIndex(row=>row[0]>v)
    const [v0,u0]=toe[i-1],[v1,u1]=toe[i]
    const u=u0+(u1-u0)*(v-v0)/(v1-v0)
    return {x:peirao.x+u*c+v*s,z:peirao.z-u*s+v*c,
      angle:peirao.angle+Math.atan2(u1-u0,v1-v0),lip:.18,y:1.045}
  })
}

function footing(area:Area,at:ReturnType<Area>['at']){
  const {angle}=peirao
  for(let i=1;i<toe.length;i++){
    const [v0,u0,h]=toe[i-1],[v1,u1]=toe[i]
    const centre=at((u0+u1)/2,(v0+v1)/2)
    const run=Math.hypot(v1-v0,u1-u0)
    const a=angle+Math.atan2(u1-u0,v1-v0),side=area(centre.x,centre.z,a)
    const ramp=v0===32||v0===41
    // Retraer el muro sólo unos centímetros para que los codos
    // sigan cerrados en pleamar. La cara del desagüe no se desplaza.
    const inset=v0===32 ? .074 : v0===41 ? .035 : 0
    const top=v0===13?2.31:h
    const colour=ramp?0xa59483:v0===13?0x968d83:i%2?0xbdb4a7:0xc6bbae
    side.put(colour,-(5.76+inset)/2,(top-2)/2,0,5.76-inset,top+2,run+.04,'wall')
    if(v0===13){
      // El quiebro del PNOA 2023 sobre la boca sur da la orientación.
      // El saliente conserva los 9,4 m de frente del modelo anterior.
      const corner=side.at(-2.8,(20.3-(v0+v1)/2)*run/(v1-v0))
      const apron=area(corner.x,corner.z,a+Math.atan2(.78,9.4))
      apron.put(0xadb6bd,0,2.72,0,4.72,.86,9.4,'wall')
    }else if(ramp){
      // La arista de cada sillar queda a milímetros de la cara antigua.
      // El pie de la rampa se estrecha y se pierde dentro del terreno.
      const start=-run/2
      if(v0===32){
        // La base del canto asienta en el muro. Solo sobresalen 4 cm
        // bajo el bisel, sin tapar la junta del siguiente tramo.
        side.slope?.(0x524b43,-.154,0,.24,.19,run-.04,2.28,.818)
        side.beam(0xfff9ed,[-.255,.928,run/2-.02],[-.255,2.39,start+.02],.36,'ashlar')
      }else side.beam(0xcdbea9,[-.155,.42,start+2.84],[-.155,.86,start+.005],.265,'ashlar')
    }
  }
  const [north,south]=salgueironMouths()
  for(const outlet of [north,south]){
    const {x,z,angle,lip,y}=outlet
    const {put}=area(x,z,angle)
    put(0x1b1d19,.008,1.36,0,.024,.66,.79,'balcony')
    // Jambas y dintel comparten las manchas de agua del umbral.
    // Al norte se ve granito claro. La salida sur queda bajo el vuelo.
    const jamb=outlet===north?0xa09990:0x625e52
    for(const side of [-1,1])put(jamb,.074,1.33,side*.445,.153,.79,.12,'wall')
    put(0x5c5c4b,lip/2,y-.055,0,lip,.11,.99,'wall')
    put(outlet===north?granite:0x8b857a,.065,1.76,0,.228,.17,1.09,'wall')
  }
}

export function buildSalgueiron(area:Area){
  const {x,z,angle,face,edge,north,south,floor,half}=peirao
  const {put,beam,at}=area(x,z,angle)
  const centre=(south+north)/2,span=south-north
  // La franja de granito comparte su mojado con los otros paramentos del
  // puerto. El paso de servicio y los mechinales se apoyan en la misma cara.
  put(0xd2c6b7,edge-2,1.18,centre,4,6.92,span,'wall')
  put(0x999589,edge-2,floor-.12,centre,4.15,.24,span)
  put(0xbbafa0,edge-.12,4.02,centre,.36,1.16,span,'wall')
  footing(area,at)
  // La geometría industrial trae la cumbrera sobre X. Al girar sólo la
  // cubierta, los faldones desaguan hacia el mar y la calle de atrás.
  function shed(start:number,end:number,paint:number,roof:number,eaves:number,rise:number){
    const zc=(start+end)/2,run=end-start,depth=peirao.shed,u=face-depth/2
    put(paint,u,(eaves+3)/2,zc,depth,eaves-3,run,'box',undefined,'cal')
    const mid=at(u,zc)
    const pitch=area(mid.x,mid.z,angle+Math.PI/2)
    pitch.put(roof,0,eaves,0,run+.18,rise,depth+.32,'gable',undefined,'placa')
    // Paños más claros en la cubierta acanalada, desde la cumbrera.
    if(start===half)for(let i=0;i<7;i++){
      const w=6.15+1.15*Math.sin(i*4.5),h=rise*w/(depth+.32)
      pitch.put(i%3?0x908e82:0xafa99a,(i-3)*5.83,eaves+rise-h-.016,0,1.61+(i%3)*.22,h+.052,w,'gable',undefined,'placa')
    }
    put(iron,face+.14,eaves-.075,zc,.18,.16,run,'balcony')
    // Remate trasero contra la subida de la calle.
    put(0x9b9486,u-depth/2+.76,10.32,zc,1.64,1.73,run)
  }
  shed(north,-half,0xcfc7ac,0x878378,9.64,2.2)
  shed(half,48.6,0xdecfad,0x6d6a64,10.02,2.74)
  shed(48.6,south,0xd9cba8,0x85817a,9.99,2.09)
  const front=face+.04
  put(0x789ac0,front,9.26,(south+half)/2,.09,1.13,south-half,'balcony')
  put(0x435569,front+.06,9.81,(south+half)/2,.11,.14,south-half,'balcony')
  put(0x5f7f9d,front,9.11,(north-half)/2,.09,.58,-half-north,'balcony')
  put(0x208067,front,6.78,-8.72,.12,3.86,4.46,'shutter')
  for(let i=0;i<8;i++){
    const v=-12.5-i*2.94
    put(0x405059,front,7.72,v,.114,1.89,2.8,'pane')
    put(granite,front+.046,7.72,v,.11,1.98,.076,'balcony')
  }
  for(const v of [7.14,10.19,13.24,16.29,19.34,22.39,25.44,36.12,38.98,41.84,44.7,47.56,50.42,53.28,56.14,59]){
    put(0x454c46,front,6.17,v,.105,2.57,1.13,'pane')
    put(0xc8bd9b,front+.08,6.17,v,.07,2.57,.069,'balcony')
    put(0xb1a588,front+.07,7.49,v,.24,.15,1.36,'balcony')
  }
  put(0x1877bd,front+.06,7.13,31.09,.14,4.54,6.11,'shutter')
  put(iron,front+.14,9.5,31.09,.31,.17,6.34,'balcony')
  for(let i=0;i<6;i++)put(0xb5bfc3,front+.12,9.67,28.55+i*1.01,.12,.23,.91,'balcony')
  for(const v of [5.58,27.72,48.6,53.38])put(0x7a756a,front+.15,7.46,v,.12,5.19,.13,'balcony')

  // Casa entre las naves. Cuatro puertas, dos cornisas y una galería
  // en vuelo flanqueada por las dos balconadas de hierro.
  const eaves=15.29,depth=peirao.house,u=face-depth/2
  put(0xb2aba1,u,(eaves+3)/2,0,depth,eaves-3,2*half,'box',undefined,'cal')
  put(0xe4ded3,front,7.46,0,.13,5.34,2*half,'wall')
  put(0xb2724d,u,eaves,0,depth+.45,3.14,2*half+.4,'hip')
  for(const y of [7.5,10.44,15.26]){
    put(0x736d62,front+.1,y-.13,0,.32,.13,2*half+.14,'balcony')
    put(granite,front+.13,y,0,.44,.18,2*half+.19,'balcony')
  }
  function arch(v:number,y:number){
    const a=(t:number):Point=>[face+.169,y+.285*Math.sin(t),v+.78*Math.cos(t)]
    for(let i=0;i<5;i++)beam(granite,a(i*Math.PI/5),a((i+1)*Math.PI/5),.145,'balcony')
  }
  for(const v of [-3.51,-.99,.99,3.51]){
    put(0x274458,front+.062,6.06,v,.121,2.41,1.52,'pane')
    put(0x15589a,front+.14,5.78,v,.14,1.85,1.42,'shutter')
    arch(v,7.21)
    for(const side of [-1,1])put(granite,front+.122,6.09,v+side*.79,.185,2.46,.187,'balcony')
    put(0x535d62,front+.057,8.84,v,.129,1.89,1.33,'pane')
    put(granite,front+.12,9.86,v,.27,.16,1.58,'balcony')
    for(const side of [-1,1])put(granite,front+.113,8.84,v+side*.717,.12,1.96,.139,'balcony')
    put(granite,front+.136,9.4,v,.07,.067,1.31,'balcony')
    for(const y of [8,8.59])put(iron,face+.28,y,v,.063,.058,1.45,'balcony')
    for(let i=-3;i<=3;i++)put(iron,face+.28,8.3,v+i*.224,.032,.63,.032,'balcony')
  }
  for(const v of [-3.51,3.51]){
    put(0x63717a,front+.05,12.34,v,.19,3.66,1.46,'pane')
    for(const side of [-1,1])put(granite,front+.097,12.39,v+side*.78,.192,3.67,.14,'balcony')
    put(granite,front+.146,13.86,v,.09,.104,1.45,'balcony')
    put(granite,front+.144,12.26,v,.081,3.1,.069,'balcony')
    arch(v,14.19)
    put(0xb0a693,face+.49,10.51,v,.99,.17,1.95,'balcony')
    put(iron,face+.91,11.6,v,.062,.073,1.94,'balcony')
    for(let j=-4;j<=4;j++)put(iron,face+.91,11.08,v+.23*j,.045,1.07,.045,'balcony')
    for(const side of [-1,1])put(iron,face+.46,11.6,v+.93*side,.92,.067,.064,'balcony')
  }
  put(lime,face+.52,11.12,0,1.25,1.39,4.33,'balcony')
  put(lime,face+.53,14.56,0,1.39,.19,4.64,'balcony')
  put(0x706a62,face+.55,14.69,0,1.41,.106,4.72,'balcony')
  put(0xbfbfb3,face+1.154,10.66,0,.126,.116,4.4,'balcony')
  put(0x526677,face+.55,13.12,0,1.1,2.77,4.21,'pane')
  for(let i=-3;i<=3;i++)put(lime,face+1.11,13.12,i*.695,.102,2.78,i%2?.116:.068,'balcony')
  for(const y of [11.82,13.05,13.94,14.42])put(lime,face+1.13,y,0,.119,.092,4.32,'balcony')
  put(0xd2cbbf,face-2.03,16.09,0,4.09,2.12,4.08)
  put(0xd0c9b8,face-2,17.15,0,4.34,1.52,4.39,'gable')
  put(0x4c5963,face+.04,16.24,0,.15,1.56,1.02,'pane')
  put(0xbab6af,face+.12,16.24,0,.113,1.56,.068,'balcony')
  put(0xbab6af,face+.12,16.59,0,.139,.069,1.09,'balcony')
  for(const side of [-1,1]){
    beam(0x73685e,[face+.2,17.13,side*2.25],[face+.2,18.69,0],.139,'balcony')
    put(0x776c5e,face+.05,12.86,side*5.18,.176,4.68,.28,'balcony')
    for(let i=0;i<5;i++){
      const b=face-2.55-i*3.44
      put(0x546169,b,12.27,side*half,.99,3.42,.13,'pane')
      put(granite,b,14.08,side*(half+.05),1.35,.18,.28,'balcony')
    }
  }
  put(iron,face-7.6,19.26,-.85,.13,3.36,.14,'balcony')

  // El solar ocre de siete plantas que queda tras la nave está incluido
  // en el radio de exclusión de la última casa del paseo. Los portales
  // granates contiguos sí conservan sus huellas en la tesela de la Xunta.
  const ochre=area(-4835.5,-1554,-.105)
  ochre.put(0xd3a178,0,18.16,0,13.7,24.24,17.52,'house',7)
  ochre.put(0xd7c9b2,0,30.41,0,13.91,.3,17.68)
  ochre.put(0xc3816d,-1.24,31.25,-1.8,8.1,1.51,10.12)
  // Entre la galería y el paño de dos ventanas queda una balconada
  // abierta. Los forjados y sus barandillas siguen el mismo paso vertical.
  const bay=2.18,width=2.78,step=3.19,first=10.65
  ochre.put(0xe1ddd0,7.28,20.22,-.65,.94,19.14,2.88,'gallery',6)
  ochre.put(0xdab083,7.28,20.22,6.165,.92,19.14,5.19,'house',6)
  ochre.put(0xa8735b,6.89,20.22,bay,.11,19.14,width,'house',6)
  ochre.put(0xd4a27d,7.28,29.99,3.35,.98,.59,10.82)
  for(const sign of [-1,1])ochre.put(0xc5c2b4,7.92,first+8.54,bay+sign*1.31,.074,17.08,.06,'balcony')
  for(let i=0;i<6;i++){
    const y=first+i*step
    ochre.put(0xba896e,7.38,y,bay,1.19,.19,width,'balcony')
    for(const h of [.36,.6,.86,1.1])ochre.put(lime,7.94,y+h,bay,.071,.066,width,'balcony')
  }
}
