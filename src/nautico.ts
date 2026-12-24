// Clubhouse of the Real Club Náutico de Vigo (Castro Represas and Alonso
// Pérez, 1945): a white liner moored to the mole, with three stepped decks,
// a rounded bow, a long flat awning and a bridge with its mast. The outline
// follows the 2023 photograph of the Xunta (© Instituto de Estudos do
// Territorio. Xunta de Galicia); heights, window counts and fittings are
// read from photographs and remain a scenic reconstruction.
type Kind='box'|'pane'|'balcony'|'fitting'
type Point=[number,number,number]
type Site={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind)=>void
  beam:(color:number,b:Point,e:Point,width:number)=>void
  at:(x:number,z:number)=>{x:number,z:number}
}
type Area=(x:number,z:number,a:number)=>Site

// Bow towards the marina, in metres along the club's own axis.
export const nauticoBow=30

export function buildNautico(area:Area,x0:number,z0:number,angle:number,ground:number){
  const white=0xf5f3ec,cream=0xe6e2d6,navy=0x27467e,glass=0x284551,steel=0x5c676b,rail=0xdfe3e2
  const site=area(x0,z0,angle),{put,beam}=site
  // A curved wall as flat facets, each one turned on its own tangent.
  function ring(cx:number,r:number,y:number,h:number,color:number,thick:number,kind:Kind='box',facets=14){
    const step=Math.PI/facets,chord=2*r*Math.tan(step/2)+.04
    for(let i=0;i<facets;i++){
      const f=-Math.PI/2+(i+.5)*step,q=site.at(cx+r*Math.cos(f),r*Math.sin(f))
      area(q.x,q.z,angle-f-Math.PI/2).put(color,0,y,0,chord,h,thick,kind)
    }
  }
  // A half disc as slices across the axis, for floors and awnings.
  function fan(cx:number,r:number,y:number,h:number,color:number,slices=12){
    for(let i=0;i<slices;i++){
      const u=(i+.5)*r/slices
      put(color,cx+u,y,0,r/slices+.03,h,2*Math.sqrt(r*r-u*u))
    }
  }
  // One deck: straight body from the stern to the bow centre, half round
  // bow, and the floor above it with the blue line of the club on its edge.
  function deck(y:number,h:number,stern:number,bow:number,half:number,lip:number){
    const length=bow-stern,mid=(bow+stern)/2
    put(white,mid,y+h/2,0,length,h,2*half)
    ring(bow,half-.06,y+h/2,h,white,.12)
    fan(bow,half-.1,y+h/2,h,white,6)
    const top=y+h+.17
    put(white,mid-lip/2,top,0,length+lip,.34,2*(half+lip))
    fan(bow,half+lip,top,.34,white)
    for(const s of [-1,1])put(navy,mid-lip/2,top+.02,s*(half+lip+.02),length+lip,.13,.05,'balcony')
    ring(bow,half+lip+.03,top+.02,.13,navy,.05,'balcony')
    return top+.17
  }
  function railing(y:number,stern:number,bow:number,half:number){
    const length=bow-stern,mid=(bow+stern)/2
    for(const s of [-1,1]){
      for(const level of [.5,1])put(rail,mid,y+level,s*half,length,.05,.05,'balcony')
      for(let x=stern;x<=bow;x+=2.4)put(rail,x,y+.5,s*half,.06,1,.06,'balcony')
    }
    for(const level of [.5,1])ring(bow,half,y+level,.05,rail,.05,'balcony')
    put(rail,stern,y+1,0,.05,.05,2*half,'balcony')
  }

  // Main deck: the glazed lounge behind slender white piers.
  const g=ground
  const first=deck(g,4,-42,nauticoBow,10,1)
  for(const s of [-1,1]){
    put(glass,-6,g+1.95,s*10.03,71,2.9,.12,'pane')
    put(cream,-6,g+.25,s*10.08,72,.5,.14)
    for(let x=-42;x<=nauticoBow;x+=4)put(white,x,g+2,s*10.1,.5,4,.3)
  }
  ring(nauticoBow,10,g+1.95,2.9,glass,.12,'pane')
  ring(nauticoBow,10.05,g+.25,.5,cream,.14)
  put(glass,-42.03,g+1.6,0,.12,2.4,9,'pane')
  railing(first,-43,nauticoBow,10.8)

  // Promenade deck: white wall with paired square lights, and the band of
  // windows that follows the curve of the bow.
  const second=deck(first,3.6,-38,nauticoBow,8.5,.7)
  for(const s of [-1,1])for(let x=-35;x<nauticoBow-2;x+=6){
    for(const d of [-.95,.95])put(glass,x+d,first+2.05,s*8.52,1.15,1.15,.1,'pane')
  }
  ring(nauticoBow,8.5,first+2.05,1.35,glass,.1,'pane')
  ring(nauticoBow,8.56,first+1.3,.1,navy,.05,'balcony')
  put(glass,-38.03,first+1.7,0,.1,2.2,6,'pane')
  railing(second,-39,nauticoBow,9)

  // Boat deck with strip windows, under the long flat awning.
  const third=deck(second,3.2,-22,16,5.5,.4)
  for(const s of [-1,1])put(glass,-3,second+1.9,s*5.52,34,1.25,.1,'pane')
  ring(16,5.5,second+1.9,1.25,glass,.1,'pane')
  const awning=third-.17
  put(white,8,awning,0,52,.3,14)
  fan(34,7,awning,.3,white)
  for(const s of [-1,1])put(navy,8,awning,s*7.02,52,.12,.05,'balcony')
  ring(34,7.03,awning,.12,navy,.05,'balcony')
  for(const x of [22,28,34])for(const s of [-1,1])put(white,x,(second+awning)/2,s*5.6,.22,awning-second,.22)

  // Bridge, funnel and mast with its yard, stays and a string of flags.
  put(white,-12,third+1.4,0,12,2.8,7.5)
  put(glass,-5.97,third+1.7,0,.1,1.2,6.6,'pane')
  for(const s of [-1,1])put(glass,-10,third+1.7,s*3.77,7,1.2,.1,'pane')
  put(white,-12,third+2.92,0,13.2,.24,8.7)
  put(white,-15,third+4.3,0,3.2,2.6,2.4)
  put(navy,-15,third+5.75,0,3.3,.5,2.5,'balcony')
  const foot=third+3,truck=foot+12
  put(steel,-9,(foot+truck)/2,0,.3,truck-foot,.3)
  put(steel,-9,foot+8,0,.16,.16,6.4)
  const fore:Point=[40,first+1,0],aft:Point=[-41,second+1,0]
  beam(steel,[-9,truck,0],fore,.06)
  beam(steel,[-9,truck,0],aft,.06)
  for(const s of [-1,1])beam(steel,[-9,foot+8,s*3.2],[-9,third+3,s*4.2],.05)
  const flags=[0xc8342c,0xf1c531,0x2b55a0,0xf3f1ea,0xc8342c,0x1f6b47,0xf1c531,0x2b55a0]
  flags.forEach((color,i)=>{
    const t=(i+2)/(flags.length+4)
    put(color,-9+t*(fore[0]+9),truck+t*(fore[1]-truck)-.45,0,.9,.7,.04,'balcony')
  })
  put(0xc8342c,-9,truck-.5,.9,.05,.9,1.6,'balcony')
  put(0xf1c531,-9,truck-.5,.9,.06,.4,1.62,'balcony')

  // Boat store at the stern, towards the slipway.
  put(cream,-52,g+2,2,14,4,15)
  put(white,-52,g+4.12,2,14.8,.24,15.8)
  for(const x of [-55.5,-48.5])put(0x2f4753,x,g+1.6,-5.56,5,3,.12,'pane')
  // Lamps along the seaward edge of the mole.
  for(const s of [-1,1])for(let i=0;i<9;i++){
    put(steel,s*(5+i*5.7),g+1.2,-25,.16,2.3,.16)
    put(white,s*(5+i*5.7),g+2.45,-25,.58,.32,.58)
  }
}
