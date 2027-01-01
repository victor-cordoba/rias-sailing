# Cuando el agua de San Simón parecía rayada

[![Reflejos de julio entre las dos orillas](../../pruebas/bajo-rande/fotos/rande-san-simon.jpg)](https://commons.wikimedia.org/?curid=201448171)

*Fotografía de [Bene Riobó](https://commons.wikimedia.org/?curid=201448171), 24 de julio de 2026, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Copia de Wikimedia Commons a 960 × 640. [Procedencia](../../ASSETS.md).*

A la altura de los ojos, el sol se rompe en millares de puntos blancos. Los más próximos dejan huecos de agua oscura. Al fondo se juntan. La [primera comparación](../rande-cotas/) mezclaba ese efecto con un cambio de hora. Para separarlos hemos mantenido el mismo encuadre y el mismo sol en las dos tomas del juego.

| Antes · `845cf804` | Después · `2173f5f1` |
| --- | --- |
| ![Reflejos muy largos sin detalle a lo ancho de la ría](antes.jpg) | ![Los brillos se separan sobre las pendientes de las olas](ahora.jpg) |

**Condiciones.** Ojo a 2,98 m, rumbo 228,13°, campo vertical de 12,81°, [perspectiva estimada](../../VISUAL_REFERENCES.md). La ficha de la foto indica las 16:38:25. Suponiendo hora peninsular de verano, las 14:38:25 UTC dan un acimut solar de 236,7° y una elevación de 56,7° según el [cálculo del juego](../../../src/firmament.ts). Usamos el cielo diurno con esa dirección. El viento, la nubosidad, la exposición, la marea y el revelado de la foto son desconocidos. El juego arranca el ensayo con el mar a 1 de agitación, del 15°, sin adelantar la física del barco.

## Qué se ha cambiado

A esta altura un píxel abarca una franja alargada de mar. El filtro difuminaba los detalles también a lo ancho. El [material](../../../src/sea-surface.ts) vuelve a resolver parte de esas pendientes con dos escalas de [oleaje corto](../../../src/sea-glint.ts) que ya siguen el viento. La pendiente que queda por debajo del píxel sigue ensanchando el reflejo. El sol, la sombra y la espuma se calculan en el mismo material.

| [Prueba con ondas de 4,37 m](primera.jpg) | [Prueba con ondas de 1,37 m](trama.jpg) |
| --- | --- |
| ![Los reflejos vuelven pero siguen siendo demasiado anchos](primera.jpg) | ![Una retícula diagonal cruza la ría bajo el puente](trama.jpg) |

En la segunda prueba se repetía el mismo dibujo al fondo. El resultado de arriba mezcla los campos de 1,37 y 14 m. Cada uno pierde peso antes de que la huella del píxel pueda abarcar todo el patrón. Las cifras son el lado de la textura periódica en el agua. Dentro de ella hay muchas longitudes de onda.

## Qué se ha medido

En los 240 píxeles inferiores de cada imagen se compara la diferencia absoluta media de luminosidad entre píxeles contiguos. Los valores van de 0 a 255. Una fotografía con mucha nitidez también puede tener ruido o blancos recortados. Esta medida sirve para detectar las franjas horizontales.

| Muestra | Cambio horizontal | Cambio vertical | Percentil 99 |
| --- | ---: | ---: | ---: |
| Fotografía | 59,57 | 81,35 | 253,94 |
| [WebGL 2 anterior](inicio.json) | 1,31 | 10,39 | 202,13 |
| [WebGL 2 actual](bandas.json) | 8,37 | 24,19 | 226,85 |
| [WebGPU actual](gpu.jpg) | 8,37 | 24,15 | 226,50 |

[Seis instantes con WebGPU](movimiento.json) entre 0 y 1 s. El cambio medio desde el primer fotograma aumenta al separar las muestras. En gris con FFmpeg pasa de 6,59 a 1/60 s a 26,41 al segundo. Esto comprueba que el agua se mueve y permite comparar instantes. Falta juzgar la continuidad con oleaje fuerte en un dispositivo real.

Se añaden dos lecturas de la misma textura en calidad normal y Cine. [La prueba de los materiales](../../../tests/sea-glint.test.mjs) comprueba que Ahorro conserva sus cuatro lecturas principales y ninguna de las dos adicionales. La [cámara real de la rueda](https://github.com/victor-cordoba/rias-sailing/tree/7b4436ec26f20eaf51b3dd2da6e43c42c3bb7eb9/docs/revisiones/rande-mirada) se comprueba aparte.

**Queda por resolver** la línea aún demasiado lisa al pie de la costa y la falta de contraste en la estructura del puente. La foto conserva muchos más destellos y negros más profundos.

## Repetir

Con Node.js 24, Chromium y las dependencias de npm instaladas. Los dos motores se han comprobado con SwiftShader en Linux. Para el antes, apuntar `RANDE_ROOT` a un directorio de trabajo de `845cf804` con sus dependencias.

```sh
PINTADAS=2 OUT=tmp/agua node scripts/qa/sea-glint-vistas.mjs julio noon afternoon sunset night mist
PINTADAS=2 WEBGPU=1 OUT=tmp/agua-gpu TIMES=0,0.0166666667,0.0333333333,0.0666666667,0.25,1 \
  node scripts/qa/sea-glint-vistas.mjs julio
node --test tests/sea-glint.test.mjs tests/sea.test.mjs tests/sea-grid.test.mjs \
  tests/wind-sea.test.mjs tests/hull-reflection.test.mjs tests/green-water.test.mjs
```
