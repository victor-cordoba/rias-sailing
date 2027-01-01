// The real sky over the ría: stars, constellations, sun, moon and planets for
// any date, hour and place. Pure data and arithmetic, no DOM and no Three.
//
// Angles in degrees. Azimuth from the north through the east. The vector uses
// the axes of the scene: x east, y up, z south. Altitudes are geometric, as
// seen from the ground without air; `refraction` gives what the air lifts.
// Checked against JPL Horizons: sun, moon and stars within about a minute of
// arc between 2026 and 2028, planets within three and Saturn within five.
import {world} from './world.ts'
import {catalogue,figures} from './star-catalogue.ts'

/** The place the sky is seen from: Vigo, or the map on show. */
export const vigo=[world.origin.lat,world.origin.lon] as const
export type Spot={x:number,y:number,z:number,altitude:number,azimuth:number,
  /** Right ascension and declination of the date, not of the catalogue. */
  ra:number,dec:number}
export type Star={id:string,hip:number,name:string,named:boolean,magnitude:number,colour:number,
  /** J2000 position. */ ra:number,dec:number,
  /** One of the stars listed for navigation in the Nautical Almanac. */ almanac:boolean}
export type Constellation={id:string,latin:string,name:string,lines:string[][]}
export type Planet='mercurio'|'venus'|'marte'|'jupiter'|'saturno'

const rad=Math.PI/180,j2000=Date.UTC(2000,0,1,12)
const sin=(d:number)=>Math.sin(d*rad),cos=(d:number)=>Math.cos(d*rad)
const turn=(d:number)=>(d%360+360)%360
/** Terrestrial time runs ahead of UTC; the moon notices. */
const ahead=69.2/86400
const days=(utc:number)=>(utc-j2000)/86400000

// Names: Hipparcos number, id and name. An asterisk marks the 57 stars of the
// Nautical Almanac that rise over Vigo, and the Pole Star.
const names=`
11767 polar Polar*|54061 dubhe Dubhe*|53910 merak Merak|58001 phecda Phecda|59774 megrez Megrez|62956 alioth Alioth*
65378 mizar Mizar|67301 alkaid Alkaid*|72607 kochab Kochab*|75097 pherkad Pherkad|746 caph Caph|3179 schedar Schedar*
4427 navi Navi|6686 ruchbah Ruchbah|8886 segin Segin|32349 sirio Sirio*|69673 arturo Arturo*|91262 vega Vega*
24608 capella Capella*|24436 rigel Rigel*|37279 procion Proción*|27989 betelgeuse Betelgeuse*|97649 altair Altair*
21421 aldebaran Aldebarán*|65474 espiga Espiga*|80763 antares Antares*|37826 polux Pólux*|36850 castor Cástor
113368 fomalhaut Fomalhaut*|102098 deneb Deneb*|49669 regulo Régulo*|33579 adhara Adhara*|85927 shaula Shaula*
25336 bellatrix Bellatrix*|25428 elnath Elnath*|26727 alnitak Alnitak|26311 alnilam Alnilam*|25930 mintaka Mintaka
27366 saiph Saiph|15863 mirfak Mirfak*|90185 kaus-australis Kaus Australis*|34444 wezen Wezen|28360 menkalinan Menkalinan
31681 alhena Alhena|30324 mirzam Mirzam|46390 alphard Alphard*|9884 hamal Hamal*|50583 algieba Algieba|3419 diphda Diphda*
92855 nunki Nunki*|68933 menkent Menkent*|677 alpheratz Alpheratz*|5447 mirach Mirach|9640 almach Almach|14576 algol Algol
86032 rasalhague Rasalhague*|57632 denebola Denébola*|76267 alphecca Alphecca*|100453 sadr Sadr|87833 eltanin Eltanin*
82396 larawag Larawag|78401 dschubba Dschubba|78820 acrab Acrab|72105 izar Izar|107315 enif Enif*|84012 sabik Sabik*
113881 scheat Scheat|113963 markab Markab*|1067 algenib Algenib|105199 alderamin Alderamín|14135 menkar Menkar*
44816 suhail Suhail*|2081 ankaa Ankaa*|13847 acamar Acamar*|109268 alnair Alnair*|59803 gienah Gienah*|72622 zubenelgenubi Zubenelgenubi*
74785 zubeneschamali Zubeneschamali|54872 zosma Zosma|25985 arneb Arneb|77070 unukalhai Unukalhai|67927 muphrid Muphrid
97278 tarazed Tarazed|95947 albireo Albireo|17702 alcione Alcíone|63608 vindemiatrix Vendimiadora|63125 cor-caroli Cor Caroli
93194 sulafat Sulafat|92420 sheliak Sheliak|80816 kornephoros Kornephoros|84345 rasalgethi Rasalgethi|85670 rastaban Rastaban
106278 sadalsuud Sadalsuud|109074 sadalmelik Sadalmelik|107556 deneb-algedi Deneb Algedi|61941 porrima Porrima
26207 meissa Meissa|8903 sheratan Sheratan|97165 fawaris Fawaris|102488 aljanah Aljanah|116727 errai Errai|65477 alcor Alcor|10826 mira Mira`
const latin=`And Andrómeda|Ant Máquina Neumática|Aqr Acuario|Aql Águila|Ari Aries|Aur Cochero|Boo Boyero|Cam Jirafa|Cnc Cáncer|CVn Lebreles
CMa Can Mayor|CMi Can Menor|Cap Capricornio|Cas Casiopea|Cep Cefeo|Cet Ballena|Col Paloma|Com Cabellera de Berenice
CrB Corona Boreal|Crv Cuervo|Crt Copa|Cyg Cisne|Del Delfín|Dra Dragón|Equ Caballito|Eri Erídano|For Horno|Gem Géminis
Her Hércules|Hya Hidra|Lac Lagarto|Leo Leo|LMi León Menor|Lep Liebre|Lib Libra|Lyn Lince|Lyr Lira|Mic Microscopio
Mon Unicornio|Oph Ofiuco|Ori Orión|Peg Pegaso|Per Perseo|Psc Piscis|PsA Pez Austral|Pup Popa|Pyx Brújula|Sge Flecha
Sgr Sagitario|Sco Escorpio|Scl Escultor|Sct Escudo|Ser Serpiente|Sex Sextante|Tau Tauro|Tri Triángulo|UMa Osa Mayor
UMi Osa Menor|Vir Virgo|Vul Zorra`
const entries=(text:string)=>text.trim().split(/[|\n]/).map(e=>e.trim())
const known=new Map(entries(names).map(e=>{
  const [hip,id,...rest]=e.split(' '),name=rest.join(' ')
  return [+hip,{id,name:name.replace('*',''),almanac:name.endsWith('*')&&id!=='polar'}] as const
}))

/** Every star to magnitude five that rises over Vigo, brightest first. */
export const stars:readonly Star[]=entries(catalogue).map(e=>{
  const [hip,ra,dec,magnitude,colour]=e.split(' ').map(Number),own=known.get(hip)
  return {id:own?.id??'hip'+hip,hip,name:own?.name??'HIP '+hip,named:!!own,magnitude,colour,ra,dec,almanac:!!own?.almanac}
})
const byId=new Map(stars.map(s=>[s.id,s])),byHip=new Map(stars.map(s=>[s.hip,s]))
export function star(id:string){
  const found=byId.get(id)
  if(!found)throw Error('No hay ninguna estrella «'+id+'»')
  return found
}
const titles=new Map(entries(latin).map(e=>[e.slice(0,3),e.slice(4)]))
export const constellations:readonly Constellation[]=[...figures.trim().split('\n').reduce((all,row)=>{
  const [id,...strokes]=row.split(' ')
  const one=all.get(id)??{id:id.toLowerCase(),latin:id,name:titles.get(id)??id,lines:[]}
  one.lines.push(...strokes.map(line=>line.split('-').map(hip=>byHip.get(+hip)!.id)))
  return all.set(id,one)
},new Map<string,Constellation>()).values()]
const homes=new Map<string,Constellation>()
for(const c of constellations)for(const id of c.lines.flat())if(!homes.has(id))homes.set(id,c)
/** The constellation whose figure uses the star, if any does. */
export const constellationOf=(id:string)=>homes.get(id)

// Precession of the equinoxes since J2000 (IAU 1976), as a rotation.
type Matrix=readonly number[]
let turned={at:NaN,m:[] as Matrix}
function precession(utc:number):Matrix{
  if(turned.at===utc)return turned.m
  const t=days(utc)/36525
  const zeta=(2306.2181*t+.30188*t*t)/3600,z=(2306.2181*t+1.09468*t*t)/3600,theta=(2004.3109*t-.42665*t*t)/3600
  const a=cos(zeta),b=sin(zeta),c=cos(z),d=sin(z),e=cos(theta),f=sin(theta)
  turned={at:utc,m:[a*e*c-b*d,-b*e*c-a*d,-f*c, a*e*d+b*c,-b*e*d+a*c,-f*d, a*f,-b*f,e]}
  return turned.m
}
/** Greenwich sidereal time in degrees: the hour angle of the first point of
    Aries that the almanac prints. */
export function greenwich(utc:number){
  const d=days(utc),t=d/36525
  return turn(280.46061837+360.98564736629*d+.000387933*t*t)
}
/** From a position of the date to the local sky. */
export function horizontal(utc:number,lat:number,lon:number,ra:number,dec:number):Spot{
  const hour=greenwich(utc)+lon-ra,meridian=cos(dec)*cos(hour)
  const x=-cos(dec)*sin(hour),y=sin(lat)*sin(dec)+cos(lat)*meridian,z=sin(lat)*meridian-cos(lat)*sin(dec)
  return {x,y,z,altitude:Math.asin(Math.min(1,Math.max(-1,y)))/rad,azimuth:turn(Math.atan2(x,-z)/rad),ra:turn(ra),dec}
}
function moved(utc:number,x:number,y:number,z:number){
  const m=precession(utc)
  const a=m[0]*x+m[1]*y+m[2]*z,b=m[3]*x+m[4]*y+m[5]*z,c=m[6]*x+m[7]*y+m[8]*z
  return {ra:turn(Math.atan2(b,a)/rad),dec:Math.atan2(c,Math.hypot(a,b))/rad}
}
export function starAt(which:string|Star,utc:number,lat:number=vigo[0],lon:number=vigo[1]):Spot{
  const s=typeof which==='string'?star(which):which
  const now=moved(utc,cos(s.dec)*cos(s.ra),cos(s.dec)*sin(s.ra),sin(s.dec))
  return horizontal(utc,lat,lon,now.ra,now.dec)
}

/** Longitude, distance (astronomical units) and tilt of the ecliptic. */
function sunPath(utc:number){
  const t=(days(utc)+ahead)/36525
  const mean=280.46646+36000.76983*t+.0003032*t*t,m=357.52911+35999.05029*t-.0001537*t*t
  const e=.016708634-.000042037*t
  const centre=(1.914602-.004817*t)*sin(m)+(.019993-.000101*t)*sin(2*m)+.000289*sin(3*m)
  const node=125.04-1934.136*t
  return {along:mean+centre-.00569-.00478*sin(node),distance:1.000001018*(1-e*e)/(1+e*cos(m+centre)),
    tilt:23.4392911-.0130042*t+.00256*cos(node),slip:-.00478*sin(node)}
}
const equatorial=(along:number,above:number,tilt:number)=>({
  ra:turn(Math.atan2(sin(along)*cos(tilt)-Math.tan(above*rad)*sin(tilt),cos(along))/rad),
  dec:Math.asin(sin(above)*cos(tilt)+cos(above)*sin(tilt)*sin(along))/rad})
export function sunAt(utc:number,lat:number=vigo[0],lon:number=vigo[1]):Spot{
  const s=sunPath(utc),q=equatorial(s.along,0,s.tilt)
  return horizontal(utc,lat,lon,q.ra,q.dec)
}

// Largest terms of the moon's motion (Meeus, Astronomical Algorithms, 47):
// multiples of elongation, sun's anomaly, moon's anomaly and argument of
// latitude, then millionths of a degree in longitude and kilometres.
const lunar=[[0,0,1,0,6288774,-20905.355],[2,0,-1,0,1274027,-3699.111],[2,0,0,0,658314,-2955.968],[0,0,2,0,213618,-569.925],
  [0,1,0,0,-185116,48.888],[0,0,0,2,-114332,-3.149],[2,0,-2,0,58793,246.158],[2,-1,-1,0,57066,-152.138],[2,0,1,0,53322,-170.733],
  [2,-1,0,0,45758,-204.586],[0,1,-1,0,-40923,-129.62],[1,0,0,0,-34720,108.743],[0,1,1,0,-30383,104.755],[2,0,0,-2,15327,10.321],
  [0,0,1,2,-12528,0],[0,0,1,-2,10980,79.661],[4,0,-1,0,10675,-34.782],[0,0,3,0,10034,-23.21],[4,0,-2,0,8548,-21.636],
  [2,1,-1,0,-7888,24.208],[2,1,0,0,-6766,30.824],[1,0,-1,0,-5163,-8.379],[1,1,0,0,4987,-16.675],[2,-1,1,0,4036,-12.831]]
const lunarHeight=[[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],
  [2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200]]
export type Moon=Spot&{
  /** Lit share of the disc, from 0 to 1. */ lit:number,waxing:boolean,phase:string}
export function moonAt(utc:number,lat:number=vigo[0],lon:number=vigo[1]):Moon{
  const t=(days(utc)+ahead)/36525,sun=sunPath(utc)
  const d=297.8501921+445267.1114034*t,m=357.5291092+35999.0502909*t,a=134.9633964+477198.8675055*t,f=93.272095+483202.0175233*t
  let along=218.3164477+481267.88123421*t+sun.slip,above=0,distance=385000.56
  for(const [i,j,k,l,far,near] of lunar){
    const angle=i*d+j*m+k*a+l*f
    along+=far*sin(angle)/1e6
    distance+=near*cos(angle)
  }
  for(const [i,j,k,l,size] of lunarHeight)above+=size*sin(i*d+j*m+k*a+l*f)/1e6
  const q=equatorial(along,above,sun.tilt),v=horizontal(utc,lat,lon,q.ra,q.dec)
  // Seen from the ground and not from the centre of the Earth it stands lower.
  const y=v.y-6371/distance,size=Math.hypot(v.x,y,v.z),ahead180=turn(along-sun.along)
  const lit=(1-cos(above)*cos(along-sun.along))/2,waxing=ahead180<180
  const phase=lit<.03?'Luna nueva':lit>.97?'Luna llena':Math.abs(lit-.5)<.07?waxing?'Cuarto creciente':'Cuarto menguante':
    waxing?'Luna creciente':'Luna menguante'
  return {x:v.x/size,y:y/size,z:v.z/size,altitude:Math.asin(y/size)/rad,azimuth:v.azimuth,ra:v.ra,dec:v.dec,lit,waxing,phase}
}

// Mean orbits and their drift per century (Standish, JPL, 1800 to 2050):
// size, eccentricity, inclination, mean longitude, perihelion and node.
const orbits:Record<Planet|'tierra',number[]>={
  mercurio:[.38709927,.00000037,.20563593,.00001906,7.00497902,-.00594749,252.2503235,149472.67411175,77.45779628,.16047689,48.33076593,-.12534081],
  venus:[.72333566,.0000039,.00677672,-.00004107,3.39467605,-.0007889,181.9790995,58517.81538729,131.60246718,.00268329,76.67984255,-.27769418],
  tierra:[1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0],
  marte:[1.52371034,.00001847,.0933941,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343],
  jupiter:[5.202887,-.00011607,.04838624,-.00013253,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,100.47390909,.20469106],
  saturno:[9.53667594,-.0012506,.05386179,-.00050991,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,113.66242448,-.28867794]}
function orbit(which:Planet|'tierra',t:number){
  const o=orbits[which],at=(i:number)=>o[2*i]+o[2*i+1]*t
  const size=at(0),e=at(1),tip=at(2),peri=at(4),node=at(5),mean=turn(at(3)-peri)
  let angle=mean
  for(let i=0;i<8;i++)angle-=(angle-e/rad*sin(angle)-mean)/(1-e*cos(angle))
  const x=size*(cos(angle)-e),y=size*Math.sqrt(1-e*e)*sin(angle),w=peri-node
  const u=x*cos(w)-y*sin(w),v=x*sin(w)+y*cos(w)
  return [u*cos(node)-v*sin(node)*cos(tip),u*sin(node)+v*cos(node)*cos(tip),v*sin(tip)]
}
/** Axis of Saturn's rings in the ecliptic of J2000 (IAU: 40.589, 83.537). */
const ringPole=(()=>{
  const x=cos(83.537)*cos(40.589),y=cos(83.537)*sin(40.589),z=sin(83.537),tilt=23.4392911
  return [x,y*cos(tilt)+z*sin(tilt),z*cos(tilt)-y*sin(tilt)]
})()
export const planets:readonly {id:Planet,name:string}[]=[{id:'venus',name:'Venus'},{id:'jupiter',name:'Júpiter'},
  {id:'marte',name:'Marte'},{id:'saturno',name:'Saturno'},{id:'mercurio',name:'Mercurio'}]
export function planetAt(which:Planet,utc:number,lat:number=vigo[0],lon:number=vigo[1]):Spot&{magnitude:number}{
  const t=(days(utc)+ahead)/36525,earth=orbit('tierra',t)
  let there=orbit(which,t),away=there.map((v,i)=>v-earth[i]),range=Math.hypot(...away)
  // The light left the planet some minutes ago.
  there=orbit(which,t-range*.0057755/36525)
  away=there.map((v,i)=>v-earth[i])
  range=Math.hypot(...away)
  const [x,y,z]=away,tilt=23.4392911,now=moved(utc,x,y*cos(tilt)-z*sin(tilt),y*sin(tilt)+z*cos(tilt))
  const sun=Math.hypot(...there),home=Math.hypot(...earth)
  const i=Math.acos(Math.min(1,Math.max(-1,(sun*sun+range*range-home*home)/(2*sun*range))))/rad
  // How much the planet lights at that phase angle (Mallama and Hilton 2018,
  // the formulas of the Astronomical Almanac). For Saturn, `open` is how far
  // its rings are tilted, to the Earth and to the Sun: they shine too.
  let base:number
  if(which==='mercurio')base=-.613+i*(.06328+i*(-.0016336+i*(3.3644e-5+i*(-3.4265e-7+i*(1.6893e-9-3.0334e-12*i)))))
  else if(which==='venus')base=i>163.7?236.05828+i*(-2.81914+.00839034*i):-4.384+i*(-.001044+i*(.0003687+i*(-2.814e-6+8.938e-9*i)))
  else if(which==='marte')base=-1.601+i*(.02267-.0001302*i)
  else if(which==='jupiter')base=-9.395+i*(-.00037+.000616*i)
  else{
    const tilts=[away,there].map((v,n)=>Math.asin((v[0]*ringPole[0]+v[1]*ringPole[1]+v[2]*ringPole[2])/(n?sun:range)))
    const open=tilts[0]*tilts[1]>0?Math.sin(Math.sqrt(tilts[0]*tilts[1])):0
    base=-8.914-1.825*open+.026*i-.378*open*Math.exp(-2.25*i)
  }
  return {...horizontal(utc,lat,lon,now.ra,now.dec),magnitude:base+5*Math.log10(sun*range)}
}

/** What the air lifts a body that really stands at `altitude` (Saemundsson).
    Add it to get the altitude that an instrument reads. */
export function refraction(altitude:number){
  if(altitude<-1.5)return 0
  return 1.02/Math.tan((altitude+10.3/(altitude+5.11))*rad)/60
}
/** Air between the eye and a body, against that overhead (Rozenberg 1966):
    1 at the zenith, 5 at ten degrees, 40 at the horizon. */
export function airmass(altitude:number){
  const y=Math.max(0,sin(altitude))
  return 1/(y+.025*Math.exp(-11*y))
}
/** Magnitudes that each airmass takes at sea level on a clear night, in red,
    green and blue: scattering by the air, haze and ozone. */
export const haze=[.2,.25,.4] as const
/** Magnitude as seen from the water. Low stars lose against high ones. */
export const seenMagnitude=(magnitude:number,altitude:number)=>magnitude+haze[1]*(airmass(altitude)-1)
/** Colour of a star from its B-V index, linear and with a brightness of one:
    its temperature (Ballesteros 2012) and that of a glowing body. */
export function starColour(index:number):[number,number,number]{
  const b=Math.min(2,Math.max(-.3,index)),k=Math.min(25000,4600*(1/(.92*b+1.7)+1/(.92*b+.62))),q=1000/k
  // Planckian locus (Kim et al. 2002), then to the linear primaries of sRGB.
  const x=k<4000?-.2661239*q**3-.2343589*q*q+.8776956*q+.17991:-3.0258469*q**3+2.1070379*q*q+.2226347*q+.24039
  const y=k<2222?-1.1063814*x**3-1.3481102*x*x+2.18555832*x-.20219683:
    k<4000?-.9549476*x**3-1.37418593*x*x+2.09137015*x-.16748867:3.081758*x**3-5.8733867*x*x+3.75112997*x-.37001483
  const X=x/y,Z=(1-x-y)/y
  return [Math.max(0,3.2406*X-1.5372-.4986*Z),Math.max(0,-.9689*X+1.8758+.0415*Z),Math.max(0,.0557*X-.204+1.057*Z)]
}
const winds=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO']
export const compass=(azimuth:number)=>winds[Math.round(turn(azimuth)/22.5)%16]
/** Rotation from the J2000 catalogue to the axes of the scene, by rows. One
    matrix turns every star at once. */
export function skyTurn(utc:number,lat:number=vigo[0],lon:number=vigo[1]):number[]{
  const axis=(x:number,y:number,z:number)=>{
    const now=moved(utc,x,y,z)
    return horizontal(utc,lat,lon,now.ra,now.dec)
  }
  const a=axis(1,0,0),b=axis(0,1,0),c=axis(0,0,1)
  return [a.x,b.x,c.x, a.y,b.y,c.y, a.z,b.z,c.z]
}
/** Fixed direction of a star in the axes that `skyTurn` takes. */
export const fixed=(s:Star):[number,number,number]=>[cos(s.dec)*cos(s.ra),cos(s.dec)*sin(s.ra),sin(s.dec)]
