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
