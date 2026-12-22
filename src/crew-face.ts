import * as T from 'three/webgpu'
import type {SkipperId} from './skipper.ts'

type Person=Exclude<SkipperId,'gaspar'>
type Point=[number,number,number]
const unit=(x:number)=>Math.max(0,Math.min(1,x))
const soft=(x:number)=>{const u=unit(x);return u*u*(3-2*u)}
const bell=(x:number)=>Math.exp(-x*x)
const spot=(x:number,y:number)=>Math.exp(-x*x-y*y)
const smile=(id:Person)=>id==='gabi'?1:id==='nemo'?.41:.15

// Shape in millimetres. Horizontal sections from chin to crown. The
// anterior surface is continuous across the eye sockets, cheeks and nose.
// Three original faces share topology, but not jaw, bridge or colouring.
const rows=[
  [6,16,22,-54],[10,28,28,-51],[15,39,37,-45],[22,49,48,-37],
  [29,57,58,-28],[36,63,66,-21],[41,66,70,-18],[46,68,74,-15],
  [50,69,76,-14],[54,70,77,-13],[58,71,79,-11],[63,72,80,-9],
  [68,73,82,-5],[73,74,84,-3],[76,75,86,-2],[80,76,88,-1],
  [85,77,90,0],[90,77,91,0],[96,78,92,0],[101,78,92,1],
  [107,78,92,2],[111,77,92,3],[116,77,93,4],[121,77,93,4],
  [126,78,94,4],[132,79,95,3],[138,80,96,3],[145,81,97,3],
  [153,82,97,4],[162,82,96,6],[177,81,91,7],[193,78,85,8],
  [211,64,68,9],[229,38,47,8],[237,12,19,8]
]

export function cranium(id:Person,add:(p:Point,skin:boolean)=>number,tri:number[]){
  const n=40,older=id==='infiesta',gabi=id==='gabi'
  const width=gabi?.989:older?.979:1.045
  const smileLine=smile(id)
  for(const [i,[y,w,d,cz]] of rows.entries()){
    for(let j=0;j<n;j++){
      // Concentrate samples near the bridge and the alae. Reserve eight
      // wider panels for the rear of the skull underneath the cap.
      const t=(j-16)/16
      const angle=j>32?Math.PI*(.5+(j-32)/8):1.571*Math.sign(t)*Math.abs(t)**1.45
      const s=Math.sin(angle),k=Math.cos(angle)
      const x=w*s*width*(1+(gabi?.036:.004)*bell((y-37)/24))
      const a=Math.abs(x)
      let z=cz-d*k
      if(k>0){
        const cheek=spot((a-43)/22,(y-94+6*smileLine)/19)
        const eye=spot((a-32)/17,(y-115)/11)
        const brow=spot((a-27)/24,(y-134)/7)
        const bridge=spot(a/(7+.042*(y-81)),(y-104)/29)
        const nose=spot(a/11,(y-84)/9)
        const wing=spot((a-12)/6.2,(y-79)/6)
        const chin=spot(a/25,(y-25)/12)
        const mouth=spot(a/31,(y-51)/14)
        const lip=spot(a/21,(y-48)/4)+.67*spot(a/20,(y-56)/4)
        const crease=spot((a-19-.42*(75-y))/4.2,(y-60)/17)
        z+=-10*cheek+4.2*eye-5.2*brow-(older?21:17.5)*bridge-
          (gabi?18:21)*nose-9*wing-6*chin-6*mouth-2.4*lip+(2.2+smileLine)*crease
        z-=bell((y-108)/64)*s*s*k*14
      }
      const v=add([x*.001,y*.001,z*.001],j<=32)
      if(!i)continue
      const next=j===n-1?v+1-n:v+1
      tri.push(v-n,v,next-n,next-n,v,next)
    }
  }
}

// Face occupies the right side of the atlas. Use a projection registered
// to the head, never to the camera. The narrow left swatch covers the
// weave on jackets, gloves and life vests. No photograph is embedded.
export function faceUV(p:Point):[number,number]{
  return [(335+1780*p[0])/512,(7+1000*p[1])/256]
}

const maps=new Map<Person,{map:T.DataTexture,bumpMap:T.DataTexture}>()
export function crewFinish(id:Person){
  const saved=maps.get(id)
  if(saved)return saved
  const bytes=new Uint8Array(512*512*4),relief=new Uint8Array(512*512)
  const old=id==='infiesta',gabi=id==='gabi',nemo=id==='nemo'
  const smileLine=smile(id),tan=gabi?[183,115,82]:old?[204,145,113]:[209,139,95]
  const hair=old?[176,170,157]:gabi?[52,37,33]:[71,43,31]
  let seed=gabi?135:old?241:792
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296-.5
  }
  let red=0,green=0,blue=0
  function tint(r:number,g:number,b:number,amount:number){
    const a=unit(amount)
    red+=(r-red)*a
    green+=(g-green)*a
    blue+=(b-blue)*a
  }
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    const p=j*512+i
    if(i<161){
      const weave=(i%3===0||j%3===0?-9:4)+4*Math.sin(.62*j+.52*i)+noise()*12
      const check=i%31===0||j%31===0
      const flat=i<19&&j<19
      // Diagonal tension wrinkles on a scale several times larger than
      // the weave. Both fields are attached to the undeformed cloth.
      const t=.138*j+.195*i+1.39*Math.sin(.097*i+.049*j)+.41*Math.cos(.24*i-.043*j)
      const fold=(.42+.37*Math.cos(.082*i-.119*j))*(10*Math.sin(t)-23*bell((Math.cos(t)-1)*4))
      const tone=flat?255:242+weave*.47-(check?5:0)+fold
      const grey=Math.min(255,Math.round(tone))
      bytes.set([grey,grey,grey,255],4*p)
      relief[p]=flat?128:135+weave*1.26+fold*2.92
      continue
    }
    const x=(i+.5-335)/1.78,y=(j+.5)*.5-7,a=Math.abs(x),k=x<0?-1:1
    const pore=noise(),fuzz=noise()
    const eyeLine=115+.055*(a-32)+k*.42
    const side=unit((a-48)/35)
    const warmth=spot((a-43)/24,(y-88)/18)+.87*spot(a/14,(y-82)/9)
    const cavity=.23*spot((a-33)/23,(y-118)/15)+.27*spot(a/16,(y-73)/5)
    const shade=1-.18*side-cavity-.084*spot((a-17)/5,(y-91)/13)
      -(old?.49:.37)*soft((y-120)/33)-.14*soft((26-y)/13)
    red=tan[0]*shade+warmth*11+pore*13
    green=tan[1]*shade-warmth*9+pore*11
    blue=tan[2]*shade-warmth*6+pore*12
    const groove=bell((a-19-.42*(75-y))/1.73)*bell((y-59)/16)
    tint(82,42,33,groove*(old?.33:.22))
    // Salt-and-pepper stubble and a softer transition towards the ear.
    const bristle=5*fuzz+2*Math.sin(3.7*a+.52*y)
    const beard=soft((30+.56*a+17*bell((a-40)/22)+.018*(a-24)**2-y+bristle)/8)
    const sideburn=soft((a-61+bristle)/11)*soft((146-y)/20)
    const whisker=soft((72-11*(a/31)**2-y+bristle*.4)/3)*soft((y-54+.005*a*a)/4)*soft((33-a)/5)
    const coverage=Math.max(sideburn,beard*(nemo?.19:1),whisker)
    const grey=pore*(old?102:46)+(fuzz>.33?old?15:29:0)
    tint(hair[0]+grey,hair[1]+grey,hair[2]+grey,coverage)
    // Curved mouth, darker corners and a narrow band of enamel.
    const lip=51+smileLine*7*(a/26)**2,span=gabi?27:nemo?22:21
    const taper=unit(1-(a/span)**2),d=y-lip
    if(a<span){
      tint(145,70,56,soft((7*taper+1-Math.abs(d))/2.7))
      tint(64,28,23,soft((1.2+smileLine*4.1*taper-Math.abs(d))/1.55))
      if(gabi){
        const tooth=soft((3.37*taper-Math.abs(d-1.03))/1.06)
        const dent=17*bell((Math.abs((a+1.8)%7)-.54)/.8)
        tint(228-dent,213-dent,187-dent,tooth*.96)
      }
      tint(235,156,126,spot(a/13,(d+6)/.94)*.44)
    }
    tint(51,27,22,spot((a-9)/4,(y-76-.16*(a-9))/1.88)*.94)
    tint(248,192,151,spot(x/4.2,(y-87)/2.3)*.42)
    if(a<68&&y>88&&y<153){
      // Narrow almond shape, shadow of the upper lid, iris and catchlight.
      const u=(a-32)/14.7,q=unit(1-u*u)
      const e=y-eyeLine
      const high=4.61*q,low=-3.41*q
      const mask=soft((1-Math.abs(u))*9)
      tint(98,55,42,mask*.58*bell((e-high-3.76)/1.29))
      tint(110,66,49,mask*.4*bell((e-low+4.33)/1.58))
      tint(64,35,25,mask*.84*bell((e-high)/1.3))
      tint(243,178,129,mask*.53*bell((e-low+1.54)/.79))
      if(e<high&&e>low){
        const light=soft((high-e)/3)
        tint(142+55*light,113+61*light,102+54*light,1)
        const radius=Math.hypot(a-31.41,e-.58)
        tint(32,33,30,1-soft((radius-4.56)/1.08))
        const fleck=19*noise()+Math.cos(25*Math.atan2(e,a-31.41))*6
        tint((gabi?90:61)+fleck,(gabi?76:82)+fleck,60+fleck,light*(1-soft((radius-4.3)/.54)))
        tint(16,16,17,1-soft((radius-1.82)/.83))
        tint(255,250,231,spot((a-31+k*1.5)/1.12,(e-1.8)/.81))
      }
      const brow=135.4-5.3*((a-36)/20)**2-1.07*k
      const b=soft((21.6-Math.abs(a-34))/6)*soft((4.28-.074*(a-25)-Math.abs(y-brow)+noise()*2.5)/2)
      tint(hair[0]+grey,hair[1]+grey,hair[2]+grey,b)
      if(old||nemo){
        for(let j=0;j<3;j++){
          const crow=107+3*j+(j-1)*.32*(a-45)
          tint(86,44,33,.35*spot((a-53)/8,(y-crow)/.64))
        }
      }
    }
    const value=(x:number)=>Math.round(Math.max(0,Math.min(255,x)))
    bytes[4*p]=value(red)
    bytes[4*p+1]=value(green)
    bytes[4*p+2]=value(blue)
    bytes[4*p+3]=255
    relief[p]=128+pore*(24+coverage*62)
  }
  function texture(data:Uint8Array,mono:boolean){
    const map=new T.DataTexture(data,512,512,mono?T.RedFormat:T.RGBAFormat)
    if(!mono)map.colorSpace=T.SRGBColorSpace
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.needsUpdate=true
    return map
  }
  const result={map:texture(bytes,false),bumpMap:texture(relief,true)}
  maps.set(id,result)
  return result
}
