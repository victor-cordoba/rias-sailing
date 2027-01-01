# La cal y la cubierta de Salgueirón

En la fotografía del puerto, la cal pierde luz justo debajo del alero. Las claraboyas dejan interrupciones claras en una hilera de placas más oscuras. Desde el dique se leen antes esas manchas y los cambios de material que las juntas pequeñas.

| Cangas en junio de 2013 | El mismo frente desde el simulador |
| --- | --- |
| [![Las dos naves bajo las viviendas y el edificio de la galería](../salgueiron-real.jpg)](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg) | [![Las naves desde el dique con el revestimiento y los dos desagües](cantil.webp)](cantil.webp) |

Foto de Luis Miguel Bugallo Sánchez, Lmbuga, [Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), 12 de junio de 2013. Copia reducida, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). La cámara de juego mira al 255° desde 5,30 m de altura, con campo vertical de 13,69°. La imagen real tiene otro encuadre. Se desconoce su focal.

## Las mismas cámaras antes y después

En cada pareja se ve el primer acabado arriba y el nuevo abajo. Estas imágenes aíslan el material. Las dos salidas de agua se añadieron en la [revisión del cantil](../desagues/). La vista de cabecera reúne las dos intervenciones.

### Desde el dique

[![La huella clara interrumpida por los siete lucernarios ocupa la misma vertiente de la cubierta](peirao.webp)](peirao.webp)

### A la altura de las ventanas

[![La cal se oscurece bajo el borde azul y cambia de rugosidad en las zonas que reciben agua](nave.webp)](nave.webp)

### Saliendo de la lonja

[![La nave, la galería y el ala verde en una vista más abierta de las fachadas](galeria.webp)](galeria.webp)

## Un fallo justo en la esquina

[![A la izquierda, cuadrícula espuria en el lateral junto al tejado. A la derecha, paño continuo](lateral.webp)](lateral.webp)

Al mirar de costado, el encuentro entre la cal de la casa y la nave quedaba exactamente en el plano del muro. En unos píxeles se escogía un material y en los contiguos el otro. Se llevaron los 35 mm de margen al interior del encuentro, detrás de la bajante. Los cristales y la luz interior conservan el material anterior.

## Cómo se hizo

Se proyectaron dos muestras fotográficas CC0 sobre las coordenadas locales del muelle, en metros. Se respetó el color identificado en Cangas. La primera aporta grano, relieve y huellas de humedad. La segunda aporta los surcos y la variación de brillo de las placas. Ambas son muestras de material de Poly Haven. La identificación del lugar procede de la fotografía de Lmbuga y de los [vuelos sobre el solar](../#cómo-se-identificó-el-solar). El envejecimiento del revestimiento es una interpretación visual.

| Muestra y autores | Tamaño representado | Uso |
| --- | --- | --- |
| [Plastered Wall 03](https://polyhaven.com/a/plastered_wall_03), Rob Tuytel | 4 × 4 m | Revoco y manchas bajo el alero |
| [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02), Sergej Majboroda y Jenelle van Heerden | 2,70 × 2,70 m | Cubierta acanalada y reflejo del cielo |

Los dos mapas de color de 384 × 384 combinan albedo y oclusión. Otros dos, lineales y sin pérdida, de 256 × 256 guardan las componentes horizontales de la normal y la rugosidad. Ocupan **63.470 bytes** en cuatro WebP. La carga se inicia al ver el puerto a 1.100 m o al ampliar la imagen con prismáticos, hasta 2,5 veces esa distancia. La primera visita desde el Náutico no pidió ninguno. Las tres vistas próximas pidieron los cuatro una sola vez en cada navegador.

| Cámara | Dibujo anterior | Solo acabado | Con las dos caídas |
| --- | --- | --- | --- |
| Dique | 62 | 64 | 65 |
| Nave | 110 | 112 | 113 |
| Galería | 112 | 114 | 115 |

Son llamadas de dibujo de toda la escena a 960 × 640 en Chromium por software. Los dos motores dieron las mismas cuentas para la versión conjunta. En el dique el contador de texturas de toda la escena fue de 61, 68 y 69 respectivamente. Los cuatro ficheros de imagen no equivalen a cuatro recursos internos. No se midió la tasa de fotogramas en hardware Apple.

## Repetir las vistas

La serie parte de `d1ab6901` sin cambios en esta costa. El material se integró en `110e68d4` y el agua en `0b4bb609`. Para repetir las vistas sobre otra revisión se puede definir `RANDE_ROOT` con la ruta de una copia de esa revisión y sus dependencias. Activar `REVOCOS` solo cuando la copia tenga los cuatro mapas.

```sh
node scripts/costa/cangas-salgueiron.mjs /tmp/fuentes /tmp/revocos
node --test tests/cangas-salgueiron*.test.mjs tests/cangas-desagues.test.mjs
for gpu in 0 1
do
  WEBGPU=$gpu SALGUEIRON=1 REVOCOS=1 DESAGUES=1 SIZE=960x640 ASENTAR=180 PINTADAS=3 \
    node scripts/qa/rande-referencias.mjs "/tmp/salgueiron-$gpu" peirao nave galeria cantil norte media llena oscuro
done
```

El generador comprueba la huella de las seis imágenes originales y usa curl e ImageMagick. El juego sirve sus propios WebP. [Licencia de los materiales de Poly Haven](https://polyhaven.com/license).
