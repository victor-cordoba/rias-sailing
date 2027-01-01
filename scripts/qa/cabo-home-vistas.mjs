// Ficha, orientación, licencias y márgenes de la estimación en docs/revisiones/cabo-home/.
// CABOHOME=1 SIZE=960x540 node scripts/qa/rande-referencias.mjs /tmp/home home-oeste
export const vistas={
  "home-ne": {"ojo":[-11886.57,2.42,-1112.82],"mira":[-11957.28,24,-1028.55],"fov":35,"luz":"afternoon","rumbo":220},
  "home-oeste": {"ojo":[-12065.61,2.42,-1009.45],"mira":[-11957.28,24,-1028.55],"fov":35,"luz":"afternoon","rumbo":80},
  "home-eje": {"ojo":[-13965.44,2.42,-2680.01],"mira":[-11957.28,30,-1028.55],"fov":4,"luz":"night","segundos":24.5,"rumbo":129.43},
  "home-perfil": {"ojo":[-11275.62,87.11,-1835.72],"mira":[-11957.70,19.01,-1028.91],"barco":[-12200,-1550],"fov":4.39,"luz":"afternoon","rumbo":220.21},
  "home-cies": {"ojo":[-11680.53,18.67,-1288.31],"mira":[-11865.96,-12.16,-957.13],"barco":[-12200,-1550],"fov":36.36,"luz":"sunset","rumbo":209.24}
}

// Un solo reloj para las dos señales de la bocana. En el eje de la
// enfilación se distinguen en altura por unos cuatro píxeles a 540 p.
vistas['home-fin-destello']={...vistas['home-eje'],segundos:25.1}
vistas['home-subrido']={...vistas['home-eje'],segundos:26}
vistas['home-fin-luz']={...vistas['home-eje'],segundos:28.35}
vistas['home-oscuro']={...vistas['home-eje'],segundos:29}
