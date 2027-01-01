// Hueco de la plantación aproximada de Redondela, entre las dos carreteras.
// Conservar sus límites también en stands() para mantener la misma semilla.
export function randeVillage(x:number,z:number){
  return x>5620&&x<6480&&z> -4560&&z< -3780&&x+.8*z>2340&&x+.8*z<2930
}

// Centros (x,z en metros) cuyas copas tocarían un alero. El cruce de
// arboles-6-2.bin con casas-6-2.bin se hace en tests/rande-arbolado.test.mjs,
// fuera del juego. Así el orden de llegada de las casas no cambia el monte.
const eaves=new Set(`5627.0,-3902.5 5627.2,-3913.9 5699.1,-4130.6 5770.9,-4115.9 5792.7,-4298.5
5792.8,-3962.6 5808.0,-3951.7 5815.5,-4273.5 5817.4,-4215.9 5820.3,-4287.4
5829.2,-4263.4 5839.1,-4263.9 5854.3,-3877.4 5864.7,-3876.6 5877.0,-3903.8
5878.3,-3893.6 5892.6,-3902.3 5898.9,-3927.1 5903.6,-4227.1 5960.4,-4156.9
5970.7,-4297.8 5994.9,-4106.3 6032.7,-4357.3 6034.7,-4396.2 6035.1,-4347.4
6041.3,-4120.2 6042.8,-4093.7 6044.2,-4287.2 6044.6,-4406.0 6045.2,-4346.2
6046.4,-4395.5 6047.8,-4262.5 6055.1,-4273.6 6055.7,-4285.2 6058.3,-4261.2
6104.0,-4440.9 6143.0,-4505.5 6143.1,-4513.8 6272.9,-4468.9 6273.5,-4550.4
6284.5,-4552.0`.split(/\s+/))

export function randeCrown(x:number,z:number){
  return randeVillage(x,z)&&!eaves.has(x.toFixed(1)+','+z.toFixed(1))
}
