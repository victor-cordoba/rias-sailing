// Coeficientes de visibilidad del cielo junto al tablero. Ajuste sobre el
// pilono de Redondela y comprobación en Domaio con scripts/qa/rande-luz.mjs.
// Los tres primeros perfiles se leen como [base, zapata, losa, dintel].
// La cara inferior queda a una altura constante, su sombra varía en X y Z.
export const shelterFit={
  inward:[.49,.06,.28,.37],
  outward:[.045,.31,.11,.31],
  front:[.29,.17,.29,.05],
  levels:[9.7,14,35],
  rates:[-1/4.8,1/30,1/9],
  beam:[.61,.03],
  underside:[.375,.00315,.00235,.000058],
  minimum:.12
} as const
