import {beachWidth,sandEdge} from './samil-site.ts'
import {noise} from './noise.ts'
import {districtFooting} from './district-footing.ts'

type Ground=(x:number,z:number)=>number
type Kind='tree'|'wall'|'box'|'balcony'|'pane'|'hip'|'house'|'ashlar'|'facade'
type Point=[number,number,number]
type Site={
  put:(c:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
  beam:(colour:number,a:Point,b:Point,w:number,kind?:Kind)=>void
}
type Area=(x:number,z:number,angle:number)=>Site

const red=0xbb4738,timber=0xad9775,paint=0xf1eee3,glass=0x415d66,steel=0x7a8584
const walk=(z:number)=>sandEdge(z)+beachWidth(z)+3.5

// Seasonal lookout with open legs, shaded windows, ladder and handrails.
// The position of each structure is scenery, not a rescue service location.
function lookout({put,beam}:Site,y:number){
  for(const u of [-1,1])for(const v of [-1,1]){
    beam(paint,[u*1.7,y-.65,v*1.43],[u*1.52,y+2.61,v*1.24],.22)
    beam(timber,[u*1.64,y+.19,v*1.4],[-u*1.55,y+2.38,v*1.27],.097,'balcony')
  }
  put(timber,0,y+2.51,0,4.87,.24,4.24)
  put(paint,0,y+3.27,.35,3.44,1.43,2.97)
  put(red,0,y+3.75,.35,3.49,.32,3.04)
  put(glass,0,y+4.35,.35,3.32,1.05,2.94,'pane')
  for(const u of [-1.64,0,1.64])for(const v of [-1.12,1.82]){
    put(paint,u,y+4.41,v,.11,1.15,.13,'balcony')
  }
  put(red,0,y+4.99,.21,4.39,.24,3.91)
  for(const u of [-2.31,0,2.31])put(paint,u,y+3.14,-1.98,.08,1.05,.08,'balcony')
  for(const h of [3.14,3.68])put(paint,0,y+h,-1.98,4.73,.08,.08,'balcony')
  for(const v of [-.3,.64])beam(steel,[-4,y-.42,v],[-2.3,y+3.5,v],.086,'balcony')
  for(let i=0;i<10;i++)put(timber,-3.8+.126*i,y+.245*i,.17,.29,.098,1,'balcony')
  put(steel,1.96,y+4.59,-1.55,.078,4.28,.078,'balcony')
  put(0xf4c653,2.35,y+6.35,-1.55,.76,.47,.043,'balcony')
}

function seafront(area:Area,height:Ground){
  for(let z=3216;z<4320;z+=12){
    const x0=walk(z),x1=walk(z+12)
    const dx=x1-x0,length=Math.hypot(12,dx)
    const {put,beam}=area((x0+x1)/2,z+6,Math.atan2(12,-dx))
    const y=5.21+.18*Math.cos(z*.023)
    put(0xe2dac7,0,y-1.5,2.8,length+.41,3,6,'wall')
    put(0xbeb9ae,0,y+.048,2.8,length+.44,.137,6.27)
    put(paint,0,y+.27,-.05,length+.37,.45,.56)
    if(z%36===12){
      put(steel,0,y+2.56,2,.14,5.32,.14,'balcony')
      for(const side of [-1,1]){
        beam(paint,[0,y+5.1,2],[side*.79,y+5.6,2],.13,'balcony')
        beam(paint,[side*.79,y+5.6,2],[side*1.38,y+5.08,2],.12,'balcony')
        put(paint,side*1.36,y+5.02,2,.49,.21,.39,'balcony')
      }
    }
    if(z%48===0){
      put(timber,1,y+.53,.99,3.4,.22,.68,'balcony')
      put(timber,1,y+.78,1.24,3.36,.46,.12,'balcony')
      for(const u of [-.25,2.25])put(steel,u,y+.25,1,.15,.58,.47,'balcony')
    }
  }
  for(const z of [3256,3472,3848,4184]){
    const x=sandEdge(z)+beachWidth(z)-9
    const a=Math.atan2(8,walk(z-4)-walk(z+4))
    lookout(area(x,z,a),height(x,z))
  }
}

// Clusters behind the pale strip in the 10 m image. The crowns have a
// broader profile near the promenade and a thinner trunk above the dune.
function grove(area:Area,height:Ground){
  const {put,beam}=area(0,0,0)
  // The dense central band thins in the north. Beyond the southern
  // clearing the greenery sits well back from the promenade.
  const stands=[
    [3152,3240,117,163],[3238,3334,16,40],[3272,3334,76,115],
    [3392,3570,21,45],[3568,3908,29,63],[3908,3950,21,45],
    [3392,3616,115,162],[3704,3984,99,173],[4000,4064,83,162],
    [4128,4268,117,161],[4272,4342,14,34],[4318,4420,108,160]
  ]
  for(let j=0;j<161;j++){
    const line=3160+j*7.78
    for(let i=0;i<18;i++){
      const z=line+6.52*noise(i*6,j),off=14+8.2*i+6*noise(i+j,7)
      const x=walk(z)+off,y=height(x,z)
      if(y<4.1||!stands.some(([a,b,west,east])=>z>=a&&z<b&&off>=west&&off<east))continue
      if(noise(x/29,z/48)<.17||noise(x/4,z/6)<.21)continue
      const t=noise(i*3,j*7.31),h=5.3+10.42*t
      if(i<7){
        const lean=noise(j,i*9.8)-.5,a=x+lean*2.56,b=z-.6+noise(x,z)
        const top=y+h*.69,r=h*.43
        beam(0x645448,[x,y-.45,z],[a,top,b],.24+.16*t,'balcony')
        // Wind-pruned groups, with the two forks at different heights.
        for(const side of [-1,1]){
          const u=a+r*.32*side,v=b-r*.29*side,c=top+h*(.13+lean*.24*side)
          beam(0x675448,[a,top-.18*h,b],[u,c,v],.15,'balcony')
          put(t<.5?0xd5cebd:0xb3c4bd,u,c,v,r*1.72,h*(.47+side*lean*.22),r*1.62,'tree')
        }
      }else{
        put(t>.4?0xa9b0a2:0xcac6a7,x,y+h*.4,z,h*.81,h,h*.73,'tree')
      }
    }
  }
}

export function buildSamil(area:Area,height:Ground){
  seafront(area,height)
  grove(area,height)
  // White roofs in the larger openings along the access road. Glazed
  // pavilions, canopies and proportions are illustrative.
  for(const [z,w,d] of [[3200,38,22],[3366,28,19],[3975,46,26],[4108,58,32],[4190,31,18]]){
    const x=walk(z)+d/2+13,a=Math.atan2(12,walk(z-6)-walk(z+6))
    const {put}=area(x,z,a),ground=height(x,z),top=ground+4.07
    put(0xc8bca6,0,ground-1,0,w,3.94,d,'wall')
    put(glass,0,ground+2.42,0,w-.26,3.15,d-.32,'pane')
    put(paint,0,top,0,w+1.36,.52,d+1.12)
    put(z===4108?0xa76b4d:0xe8e1d5,0,top+.25,0,w+1.36,1.4,d+1.12,'hip')
    const bays=Math.round(w/3.25)
    for(let j=0;j<=bays;j++){
      const u=w*(j/bays-.5)
      put(paint,u,ground+1.99,-d/2,.19,4.12,.52,'balcony')
      if(j===bays)break
      const awning=z===3975?0x668783:0xccccaa
      put(j%2?awning:paint,u+.25*w/bays,top-.29,-d/2-1.42,w/bays*.53,.18,3.25,'balcony')
      put(paint,u+.75*w/bays,top-.29,-d/2-1.42,w/bays*.51,.18,3.25,'balcony')
    }
  }
  // Small wooded gardens between rows soften the join with the aerial
  // view. Stay off the building pads, the promenade and the estuary.
  const inland=area(0,0,0)
  // A pale block of flats and smaller tiled roofs behind the tree line.
  // Keep the approach and the mouth of the Lagares clear of any building.
  for(let j=0;j<37;j++)for(let i=0;i<7;i++){
    const z=3160+31*j+noise(10*i,j)*9
    const x=walk(z)+178+41*i+noise(i,10*j)*9
    const h=height(x,z),r=noise(i*7.6,j*8.3)
    if(h<5||z>4080&&i<3)continue
    if(r<.55){
      if(r<.14)continue
      const tall=6.3+4.9*noise(i*13,j*2.9)
      for(let u=-1;u<=1;u++){
        const a=x+u*6.4,b=z+6.2*(noise(j*1.68,u+i)-.5)
        const dy=height(a,b),size=tall*(.59+.45*noise(a,b))
        if(dy>4.5)inland.put(u?0xc5bca3:0xb5c4ac,a,dy+.38*size,b,
          size*.98,size,size*.95,'tree')
      }
      continue
    }
    const front=i===0&&z<3600,w=front?24:12+5*r,d=front?16:10+r*3
    const storeys=front?(r>.8?6:4):r<.78?2:3,angle=1.28+.28*r
    const foundation=districtFooting(height,x,z,angle,w,d,h,storeys*3)
    if(foundation===undefined)continue
    const {put}=area(x,z,angle)
    put(0xb5afa1,0,(foundation+h)/2,0,w+.1,h-foundation+.17,d+.1,'ashlar')
    put(r>.76?0xd0c4aa:paint,0,h+1.5*storeys,0,w,3*storeys,d,front?'facade':'house',storeys)
    put(front?0xc0c2c1:r>.8?0xa36b54:0x9c6144,0,h+3*storeys-.06,0,w+.58,front?.46:2.34,d+.6,'hip')
    if(front)for(let n=1;n<storeys;n++){
      put(paint,0,h+3*n,-d/2-.76,w,.3,2.13,'balcony')
      put(glass,0,h+3*n+.51,-d/2-1.67,w,.8,.11,'balcony')
    }
  }
}
