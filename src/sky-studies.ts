// Reproducible lighting studies, independent of live weather or the tide clock.
// `look` picks how the clouds are painted; the rest are the colours of the
// hour: sun, sky at the horizon and overhead, sea, foam and camera exposure.
// `lift` is the lowest elevation, in degrees, of the light that the sun throws
// on the boat and its crew; the disc and the glitter stay where they are.
type Study={utc:string,fog:number,cloud:number,look:'day'|'evening'|'mist'|'storm'|'night',veil?:number,share?:number,lift?:number,
  sun:number,direct:number,fill:number,horizon:number,zenith:number,sky:number,glow:number,
  foam:number,froth:number,sea:number,exposure:number,ambient:number}
const day={look:'day',direct:2.62,fill:1.84,horizon:0xc7dbee,zenith:0x377bb1,sky:0x79a9c8,glow:0xffc289,
  foam:0xfffaf2,froth:1.25,sea:0x173f52,exposure:1.12,ambient:.85} as const
export const presets:Record<string,Study>={
  // Half an hour after sunrise: the sun comes over the hills behind Vigo.
  dawn:{utc:'2026-09-21T06:50:00Z',fog:.00006,cloud:.38,look:'evening',lift:11,sun:0xffbd8a,direct:3.5,fill:3,
    horizon:0xf6c9b4,zenith:0x5f84b8,sky:0x8497b0,glow:0xffb07a,foam:0xffe0cc,froth:.68,sea:0x2b3c4c,exposure:1.3,ambient:.5},
  noon:{utc:'2026-06-21T12:30:00Z',fog:.000042,cloud:.21,sun:0xfff6e3,...day},
  // Two hours before sunset: the light is already warm and the shadows long.
  afternoon:{utc:'2026-09-05T18:15:00Z',fog:.000054,cloud:.31,sun:0xffd9ac,...day,lift:14,direct:3.5,fill:2.6,ambient:.6},
  sunset:{utc:'2026-09-21T18:27:00Z',fog:.000048,cloud:.54,look:'evening',lift:12,sun:0xffa55a,direct:4.2,fill:3.4,
    horizon:0xffb897,zenith:0x555b8a,sky:0x787a96,glow:0xff9e52,foam:0xffd2b4,froth:.62,sea:0x2c3344,exposure:1.35,ambient:.45},
  // The harvest moon of 2026, two hours after it rises behind Vigo.
  night:{utc:'2026-09-26T20:30:00Z',fog:.00005,cloud:.08,look:'night',sun:0xb8ceff,direct:.3,fill:.3,
    horizon:0x1d2b42,zenith:0x070f20,sky:0x0d1626,glow:0x33476a,foam:0xc4d4f4,froth:.07,sea:0x060c16,exposure:1.7,ambient:1.4},
  mist:{utc:'2026-06-21T08:00:00Z',fog:.00038,cloud:.93,look:'mist',sun:0xffe5c7,direct:.62,fill:2.02,
    horizon:0xc8d0d4,zenith:0x95a5b2,sky:0x97adb1,glow:0x94a9b3,foam:0xe4ecee,froth:.74,sea:0x4a5c66,exposure:1.2,ambient:.85},
  // Thick fog: the far bank goes at half a mile and the sky is one grey.
  fog:{utc:'2026-06-21T08:00:00Z',fog:.0021,cloud:1,look:'mist',veil:.8,share:.85,sun:0xfff0de,direct:.15,fill:2.02,
    horizon:0xc6ccce,zenith:0xb7bfc3,sky:0xa3b0b3,glow:0xa3b0b3,foam:0xe4ecee,froth:.7,sea:0x5a6a70,exposure:1.15,ambient:.85},
  // A November front: low dark cloud, rain and lightning.
  storm:{utc:'2026-11-14T15:30:00Z',fog:.00034,cloud:1,look:'storm',share:.38,sun:0xcfd8e2,direct:.25,fill:.8,
    horizon:0x5d6870,zenith:0x2c343c,sky:0x56626a,glow:0x6a767e,foam:0xdfe6ea,froth:.72,sea:0x24343b,exposure:1.25,ambient:1}
}
