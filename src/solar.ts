// Apparent sun direction in the local tangent frame. Approximation using
// the annual Fourier series for declination and the equation of time (NOAA).
// UTC timestamp, degrees east positive. No refraction or terrain occlusion.
export function solarVector(utc:number,lat:number,lon:number){
  const date=new Date(utc)
  const year=date.getUTCFullYear(),first=Date.UTC(year,0,1)
  const yearDays=(Date.UTC(year+1,0,1)-first)/86400000
  const angle=2*Math.PI*((utc-first)/86400000-.5)/yearDays
  const c=Math.cos(angle),s=Math.sin(angle),c2=Math.cos(angle*2),s2=Math.sin(angle*2)
  const equation=229.18*(.000075+.001868*c-.032077*s-.014615*c2-.040849*s2)
  const delta=.006918-.399912*c+.070257*s-.006758*c2+.000907*s2
    -.002697*Math.cos(angle*3)+.00148*Math.sin(angle*3)
  const minutes=(utc-first)/60000%1440
  const hour=((minutes+equation+4*lon)/4-180)*Math.PI/180
  const phi=lat*Math.PI/180
  const meridian=Math.cos(delta)*Math.cos(hour)
  return {x:-Math.cos(delta)*Math.sin(hour),
    y:Math.sin(phi)*Math.sin(delta)+Math.cos(phi)*meridian,
    z:Math.sin(phi)*meridian-Math.cos(phi)*Math.sin(delta)}
}
const turn=Math.PI/180,j2000=Date.UTC(2000,0,1,12)
const sine=(degrees:number)=>Math.sin(degrees*turn)
/** Direction of a body on the celestial sphere, in the same local frame. */
export function skyVector(utc:number,lat:number,lon:number,ascension:number,declination:number){
  const days=(utc-j2000)/86400000
  const hour=(280.46062+360.98564737*days+lon-ascension)*turn
  const phi=lat*turn,delta=declination*turn,meridian=Math.cos(delta)*Math.cos(hour)
  return {x:-Math.cos(delta)*Math.sin(hour),
    y:Math.sin(phi)*Math.sin(delta)+Math.cos(phi)*meridian,
    z:Math.sin(phi)*meridian-Math.cos(phi)*Math.sin(delta)}
}
/** The moon to within half a degree: the largest terms of its longitude and
    latitude, with the parallax that lowers it seen from the ground. */
export function lunarVector(utc:number,lat:number,lon:number){
  const d=(utc-j2000)/86400000
  const anomaly=134.963+13.064993*d,node=93.272+13.22935*d,elongation=297.85+12.190749*d
  const sun=357.529+.98560028*d
  const along=(218.316+13.176396*d+6.289*sine(anomaly)+1.274*sine(2*elongation-anomaly)+.658*sine(2*elongation)
    +.214*sine(2*anomaly)-.186*sine(sun))*turn
  const above=(5.128*sine(node)+.281*sine(anomaly+node)+.278*sine(anomaly-node)+.173*sine(2*elongation-node))*turn
  const tilt=23.439*turn
  const x=Math.cos(above)*Math.cos(along)
  const y=Math.cos(tilt)*Math.cos(above)*Math.sin(along)-Math.sin(tilt)*Math.sin(above)
  const z=Math.sin(tilt)*Math.cos(above)*Math.sin(along)+Math.cos(tilt)*Math.sin(above)
  const v=skyVector(utc,lat,lon,Math.atan2(y,x)/turn,Math.asin(z)/turn)
  const low=v.y-.0166,size=Math.hypot(v.x,low,v.z)
  const solar=(280.459+.98564736*d+1.915*sine(sun))*turn
  const lit=(1-Math.cos(above)*Math.cos(along-solar))/2
  return {x:v.x/size,y:low/size,z:v.z/size,lit}
}
