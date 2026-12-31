// Compass work for the chart lessons: variation, deviation and total error.
// East adds and west takes away, always from compass to true:
//   true = compass + total, total = variation + deviation.
import {wrap} from './sim.ts'

// World Magnetic Model WMM-2025 (NOAA/NCEI and BGS), sea level, 42.22 N 8.80 W,
// 1 January 2027, consulted on 31 December 2026: 0.867° W, 0.162° a year
// eastwards, give or take 0.34°. IGRF gives 0.905° W for the same day.
export const variationOf={year:2027,degrees:-.8674,yearly:.16236,from:2025,to:2030} as const
/** Variation in degrees, east positive. Held at the ends of the model. */
export function variation(year:number=variationOf.year){
  const y=Math.min(variationOf.to,Math.max(variationOf.from,year))
  return variationOf.degrees+(y-variationOf.year)*variationOf.yearly
}
export const yearOf=(ms:number)=>1970+ms/(365.2425*864e5)
/** 0° 52' W, as the rose of a chart prints it. */
export function variationText(degrees:number){
  const minutes=Math.round(Math.abs(degrees)*60)
  return Math.floor(minutes/60)+'° '+String(minutes%60).padStart(2,'0')+"'"+(minutes?degrees<0?' W':' E':'')
}
export const roseText=variationText(variationOf.degrees)+' '+variationOf.year+' ('+Math.round(variationOf.yearly*60)+"' E)"

// A made-up boat: every boat has a card of her own, drawn up by swinging her.
export const deviationCard=[[0,-3],[45,-4],[90,-3],[135,0],[180,3],[225,4],[270,3],[315,0]] as const
/** Deviation on a compass heading: the nearest row of the card. */
export const deviation=(heading:number)=>deviationCard[Math.round(wrap(heading)/45)%8][1]
/** Row of the card used for a heading. */
export const rowOf=(heading:number)=>deviationCard[Math.round(wrap(heading)/45)%8][0]
/** Whole degrees, as it is worked by hand. */
export const wholeVariation=(year?:number)=>Math.round(variation(year))||0
export const totalOn=(heading:number,year?:number)=>wholeVariation(year)+deviation(heading)
export const toTrue=(compass:number,total:number)=>wrap(compass+total)
export const toCompass=(real:number,total:number)=>wrap(real-total)
/** The heading her compass shows when she points to a true course. */
export function compassHeading(course:number,year?:number){
  // The card goes by compass heading, so the first guess is checked again.
  let c=wrap(course)
  for(let i=0;i<4;i++)c=toCompass(course,totalOn(c,year))
  return c
}
/** +3° or −4°, with a real minus sign. */
export const signedText=(degrees:number)=>(degrees<0?'−':degrees>0?'+':'')+Math.abs(degrees)+'°'
