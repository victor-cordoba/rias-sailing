# Las dos caídas del Peirao de Salgueirón

Desde el agua, mira al **274°** bajo las [naves de Salgueirón](../). En la foto del dique destacan dos hilos blancos sobre la piedra oscura. El de la izquierda cae junto al vuelo del muelle. El de la derecha abre más espuma.

![La mancha oscura de la marea, los dos desagües y la espuma al pie de las naves](salgueiron-2013.webp)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. Recorte de 1030 × 325 píxeles desde (412, 930) del original de 1882 × 1255. Convertido a WebP bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Encuadre completo](../salgueiron-real.jpg).

## Lo que se ve desde cubierta

| Antes | Ahora |
| --- | --- |
| ![Dos huecos separados y desplazados a la izquierda](cantil-antes.webp) | ![Las caídas bajo las ventanas, según el eje de la ortofoto](cantil.webp) |
| ![Vista oblicua del desagüe sin agua](rasante-antes.webp) | ![El agua rebasa el umbral, cae, recorre la orilla y deja espuma](rasante.webp) |

La primera cámara mira de frente a unos 27 m del muro. La segunda mira al 222° desde el lado norte. Ambas están a 2,10 m sobre el plano de referencia. El barco de prueba es el Oceanis 34.1. Estas cámaras son independientes del timón.

En el juego, el **caudal es una interpretación histórica**. El del sur es intermitente. Un chubasco puede reavivarlo. Las imágenes disponibles no permiten confirmar si estas salidas siguen activas hoy, qué agua conducen ni su régimen de descarga.

## La misma salida norte a tres niveles

| 0 m | +0,65 m | +1,20 m |
| --- | --- | --- |
| ![El agua choca con el talud y se extiende sobre él](norte.webp) | ![El mar sube hasta el muro y recoge el agua al pie de la caída](media.webp) | ![La ola cubre el umbral y deja de verse la caída](llena.webp) |

Las tres tomas comparten el instante 27 s, la luz de bruma de las 08:00 UTC del 21 de junio de 2026 y una cámara de 24,6° de campo vertical a 1,55 m de altura. Solo cambia el nivel seleccionado. Las cifras son metros del simulador. Cada chorro se acorta según la altura del triángulo de agua que pasa por su umbral, con oleaje y estelas incluidos. La humedad del granito sube por el mismo muro del puerto.

Con mar plano a nivel cero, la malla deja al descubierto 1,26 m de orilla ante la salida norte y 1,19 m ante la sur. La caída en la foto es más larga. Se ha conservado la franja de terreno que ya había. El juego calcula el primer contacto con el talud y prolonga la escorrentía hasta el mar. En el primer plano todavía se distingue parte del quiebro al cambiar de pendiente. Las bocas tienen jambas y umbral en relieve, con un fondo oscuro que simula la profundidad del conducto.

| Chubasco | Noche de luna |
| --- | --- |
| ![Caída más ancha en el chubasco](lluvia.webp) | ![El blanco del agua se atenúa con la luz de la noche](oscuro.webp) |

En el mismo encuadre y con nivel cero, la lluvia aumenta el caudal y el cielo atenúa el blanco de la espuma. A las 20:30 UTC del 26 de septiembre simulado apenas se ve el hilo de agua.

## El agua en movimiento

![La salida norte cuatro veces con una décima de segundo entre muestras](movimiento.webp)

De izquierda a derecha y de arriba abajo, las tomas corresponden a 27,0, 27,1, 27,2 y 27,3 s. Cada una mide 480 × 320 píxeles. Se revisaron estos cuatro fotogramas en una hoja de contacto de FFmpeg. La zona del muro a la izquierda de la boca permaneció idéntica mientras las vetas blancas descendían y se abrían sobre el talud.

## Qué confirman los vuelos

| 2014 | 2017 | 2023 |
| --- | --- | --- |
| ![Dos manchas blancas de espuma junto al quiebro del muelle](vuelo-2014.webp) | ![Se distinguen dos franjas claras más difusas en los mismos puntos](vuelo-2017.webp) | ![Se ve una salida clara al norte y el extremo sur queda en sombra](vuelo-2023.webp) |

Norte arriba. En los dos primeros vuelos, la distancia entre centros de espuma ronda 12,3 y 13,0 m. La foto de 2013 permite estimar una anchura de boca de entre 0,6 y 0,8 m. El brillo, la sombra y la deriva del agua impiden usar los penachos como coordenadas exactas del conducto. En julio de 2023 solo se distingue un penacho al norte.

| Medida en el juego | Norte | Sur |
| --- | ---: | ---: |
| Posición desde el eje de la casa hacia Frigoríficos, en m | 8,50 | 21,10 |
| Desviación horizontal anterior respecto a la foto, en px | 92 | 108 |
| Desviación horizontal actual, en px | 19 | 24 |

La distancia en planta entre desagües es de 12,75 m. La comparación usa la [cámara aproximada de 100 mm](../../../../scripts/qa/cangas-salgueiron.mjs) a 960 píxeles de ancho. En la foto original los centros se leen a 1134 y 795 píxeles desde la izquierda. El eje del cantil sigue el borde seco del terreno de 8 m. Quedan diferencias de posición de varios metros respecto al vuelo. No se alteran el relieve, la carta, los contactos ni los calados.

Ortofotos PNOA del IET de [2014][vuelo14], [2017][vuelo17] y [2023][vuelo23]. Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Procedencia y condiciones](../../../../GEODATA.md#relieve-y-foto-de-la-xunta). Recortes de 166 × 268 píxeles desde (208, 126) en peticiones de 520 × 520. El rectángulo solicitado abarca 80 × 80 m, de 517595 E, 4678400 N a 517675 E, 4678480 N en ETRS89 UTM 29N. El [mosaico más reciente del IGN][ign] indica julio de 2023 y 0,15 m de resolución para ese punto.

## Comprobación y coste

Prueba del 1 de enero de 2027 en `codex/bajo-rande`. Comparación aislada sobre `35c24c2e` con y sin los cambios de los desagües. Las imágenes del juego de arriba son del lienzo de Chromium con WebGL 2 por software, convertidas a WebP sin recortar.

- En la [vista oblicua con WebGPU](rasante-webgpu.webp) también se distinguen las dos caídas y el contacto con el talud. Frente a los JPEG de WebGL 2, la diferencia absoluta media de los canales RGB es del 0,18 % del rango de 8 bits en este ángulo y del 0,24 % de frente. En los tres niveles del primer plano varía entre el 0,05 y el 0,08 %. Ambos motores usan renderizado por software.
- Pasaron las 51 pruebas del bloque de Cangas, fachadas, marea y malla de mar. También se compararon las sumas SHA-256 al construir el puerto con el frente original y el corregido. Tras actualizarlo a 0, 0,65 y 1,20 m, coincidieron los 27 773 obstáculos, las 4576 entradas del perfil de edificios y la malla de terreno de 8 m bajo las bocas.
- Con los dos chorros se añaden un dibujo, 998 vértices y 1420 triángulos. La primera vista pasa de 57 a 58 dibujos con las mismas 13 celdas de casas. Los atributos y los índices ocupan 56 424 bytes. El mapa de espuma de 32 × 64 ocupa 8192 bytes en su nivel base.
- El juego reserva la malla al acercarse el barco a menos de 400 m del centro de la zona. Fuera de ese radio omite el dibujo y las consultas de altura, incluso si se acerca la cámara libre. Dentro del radio, si ambas salidas están sumergidas, comprueba dos alturas y omite el dibujo.
- En Node 24.22.3 y con la malla del mar del juego, la mediana de 360 actualizaciones a nivel cero fue de 0,080 ms y el percentil 95 de 0,180 ms. A +0,65 m se midieron 0,076 y 0,228 ms. Las cifras excluyen el renderizado, la generación del mar y el resto de la escena. Queda pendiente medir Safari en dispositivos reales.
- La prueba de movimiento recorre 120 pasos de 1/60 s con ola oblicua. El mayor desplazamiento entre dos muestras de un vértice cuya opacidad se mantuvo por encima de 0,2 fue de 4,1 cm. Al repetir el instante de la captura, las posiciones se reproducen exactamente.

[Posiciones de cámara](../../../../scripts/qa/cangas-desagues.mjs) · [Pruebas](../../../../tests/cangas-desagues.test.mjs) · [Medición](../../../../scripts/qa/cangas-desagues-coste.mjs)

Para repetir la comparación, usar el guion nuevo y dos copias con las dependencias instaladas. `ANTES` apunta a la revisión de partida y `AHORA` a la que contiene esta mejora.

```sh
export DESAGUES=1 SIZE=960x640 CALIDAD=2 ASENTAR=12 PINTADAS=2
RANDE_ROOT="$ANTES" node scripts/qa/rande-referencias.mjs /tmp/desagues-antes cantil rasante norte
RANDE_ROOT="$AHORA" node scripts/qa/rande-referencias.mjs /tmp/desagues-ahora cantil rasante norte media llena lluvia oscuro
WEBGPU=1 RANDE_ROOT="$AHORA" node scripts/qa/rande-referencias.mjs /tmp/desagues-gpu cantil rasante norte media llena
ASENTAR=0 SIZE=480x320 RANDE_ROOT="$AHORA" node scripts/qa/rande-referencias.mjs /tmp/desagues-agua norte avance1 avance2 avance3
node --test --test-concurrency=1 tests/cangas-*.test.mjs tests/quay-finish.test.mjs tests/frontage.test.mjs tests/sea-grid.test.mjs tests/tide.test.mjs
node scripts/qa/cangas-desagues-coste.mjs
```

[vuelo14]: https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2014/MapServer/export?bbox=517595%2C4678400%2C517675%2C4678480&bboxSR=25829&imageSR=25829&size=520%2C520&format=jpg&f=image
[vuelo17]: https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2017/MapServer/export?bbox=517595%2C4678400%2C517675%2C4678480&bboxSR=25829&imageSR=25829&size=520%2C520&format=jpg&f=image
[vuelo23]: https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=517595%2C4678400%2C517675%2C4678480&bboxSR=25829&imageSR=25829&size=520%2C520&format=jpg&f=image
[ign]: https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&CRS=EPSG%3A25829&LAYERS=OI.MosaicElement&BBOX=517595%2C4678400%2C517675%2C4678480&WIDTH=520&HEIGHT=520&FORMAT=image%2Fjpeg&STYLES=&QUERY_LAYERS=OI.MosaicElement&I=298&J=217&INFO_FORMAT=application%2Fjson
