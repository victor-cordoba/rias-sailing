// Close-range fittings for the occupied slips at Vigo and Cangas.
// All parts share their hull's floating frame. No new collision objects.
type Point=[number,number,number]
type Yard={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:'box'|'pane'|'fitting')=>void
  beam:(color:number,a:Point,b:Point,w:number,kind?:'box'|'fitting')=>void
}
const ivory=0xeeeae0,teak=0xaa8462,dark=0x213642,steel=0xb7c4c4
export function outfit(boat:Yard,size:number,tone:number,sail:boolean){
  const index=Math.abs(tone)
  const fabric=[0x294d61,0x375d7a,0x4d5351,0x885044,0xc1b9a7][index%5]
  const aft=size*.5
  const put=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
    boat.put(c,x,y,z,w,h,d,'fitting')
  const rail=(a:Point,b:Point,r=.035,c=steel)=>boat.beam(c,a,b,r,'fitting')

  // Cockpit coaming, slatted seats, stern rail and boarding ladder.
  const length=size*.293,start=aft-length-.13
  put(0x766453,0,.881,start+length*.5,2.32,.032,length)
  put(teak,0,.903,start+length*.5,1.23,.024,length-.07)
  put(ivory,0,.944,aft-.092,2.61,.228,.18)
  put(0x9eacab,0,.538,aft+.028,2.58,.067,.055)
  for(const k of [-1,1]){
    put(ivory,k*.922,1.021,start+length*.5,.52,.31,length)
    put(teak,k*.922,1.19,start+length*.5,.473,.038,length-.055)
    put(ivory,k*1.224,1.105,start+length*.5,.146,.471,length)
    const post:Point=[k*1.28,1.428,aft-.113]
    const mid:Point=[k*1.58,1.454,size*.084]
    const stem:Point=[k*.52,1.462,-.416*size]
    for(const p of [post,mid,stem])rail([p[0],.856,p[2]],p,.044)
    rail(mid,post,.027)
    rail(mid,stem,.027)
    rail(stem,[0,1.49,-.489*size])
    rail(post,[k*.563,1.43,aft-.117],.047)
    rail([k*.563,1.43,aft-.117],[k*.563,.951,aft-.117])
    boat.beam(0xb6a88c,[k*.39,.87,-size*.44],[k*1.32,.6,-size*.5-.85],.042)
    const fender=index%4===0?0x394e65:0xd4d7ca
    put(fender,k*1.695,.525,.55,.194,.53,.212)
    rail([k*1.58,1.45,.55],[k*1.695,.78,.55],.023,dark)
    put(steel,k*.987,1.304,.4,.066,.245,.085)
    put(steel,k*.987,1.31,-.524,.071,.25,.09)
  }
  put(dark,0,1.211,size*.19-.31,.627,.526,.235)
  put(0xc2cfd0,0,1.562,-.41,.832,.07,.84)
  put(0x36545b,0,1.61,-.41,.746,.052,.746)

  if(!sail){
    // Stagger single and twin outboards, radio and a short radar bar.
    put(0x293338,0,1.59,.73,1.52,.1,.24)
    put(ivory,0,1.762,.73,.68,.254,.368)
    rail([-.766,1.558,.73],[-.843,2.596,.944],.042,dark)
    const twin=size>8.7
    const shell=index%4===1?ivory:index%4===0?0x364657:0x293745
    for(const x of twin?[-.55,.55]:[0]){
      const width=twin?.5:.644
      put(0x213039,x,.33,aft+.237,.158,1.4,.264)
      put(shell,x,.943,aft+.244,width,.547,.535)
      put(0x405260,x,1.242,aft+.241,width-.042,.077,.483)
      put(index%2?0xcd4731:0x638ca3,x,1.011,aft+.509,width-.031,.053,.041)
    }
    for(const k of [-1,1]){
      rail([k*.91,1.48,.13],[k*.87,2.03,1.49])
      rail([k*.87,2.03,1.49],[k*.92,1.21,2.04])
    }
    put(fabric,0,2.06,1.39,1.84,.087,1.03)
    if(index%3===1)put(0x355369,0,1.837,1.21,1.71,.354,.084)
    return
  }
  // Standing rigging remains visible from the channel, fine deck detail
  // is grouped into short-range batches by marina.
  const top=size*1.36+1.65
  boat.put(0xbfc6c2,0,top/2+.44,-.84,.136,top-.88,.15)
  boat.put(0x8d999a,0,top*.54,-.84,2.65,.094,.12)
  boat.put(fabric,0,2.34,1.06,.31,.46,3.8)
  boat.beam(0x838884,[0,top,-.84],[0,.94,-size*.45],.036)
  boat.beam(0x414948,[0,top,-.84],[0,.92,size*.46],.034)
  for(const k of [-1,1]){
    boat.beam(0x6c7672,[0,top-.61,-.84],[k*1.43,.91,-.68],.035)
    rail([0,top-.31,-.84],[k*1.312,.54*top,-.84],.021)
    rail([k*1.312,.54*top,-.84],[k*1.39,.87,-.43],.021)
    rail([k*.77,1.23,aft-.44],[k*.77,1.44,aft-.28],.052,dark)
    put(steel,k*.77,1.418,aft-.32,.158,.141,.133)
    rail([k*.246,.08,aft+.096],[k*.246,1.15,aft+.096],.039)
    rail([k*.246,1.15,aft+.096],[k*.246,1.04,aft-.084],.043)
  }
  for(let i=0;i<4;i++)put(steel,0,.21+i*.25,aft+.096,.529,.055,.13)
  put(0xdedac6,0,2.121,1.06,.24,.058,3.84)
  for(const z of [-.4,.57,1.65,2.58])put(0xa0a8a6,0,2.34,z,.331,.48,.049)
  if(index%3===0){
    boat.put(0xe5d8b5,.24,top-.29,-.84,.48,.29,.047)
    boat.put(0x39729c,.48,top-.29,-.84,.18,.29,.048)
  }
}
