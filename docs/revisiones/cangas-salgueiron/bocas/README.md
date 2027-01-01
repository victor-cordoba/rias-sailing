# Los dos desagües bajo las naves de Salgueirón

![A la izquierda cae agua bajo el saliente. La salida de la derecha queda al descubierto](../desagues/salgueiron-2013.webp)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. [Recorte del dique](../desagues/README.md) de 1030 × 325 píxeles desde (412, 930), convertido a WebP bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). La fotografía y las ortofotos documentan el aspecto histórico. El caudal del juego es una recreación.

Al mirar hacia las naves desde el agua, la salida sur queda a la izquierda, bajo el vuelo de hormigón. La norte, a la derecha, recibe más luz. En ambos casos la piedra en torno a la caída tiene el mismo tono que el resto del muro a esa altura.

## Qué cambia en el juego

Las jambas y los dos dinteles usaban pintura de fachada, con luz reflejada por el paseo. Ahora comparten con los umbrales la [piedra del cantil](../cantil/README.md), las manchas de los dos caños y la marca de la marea. La sombra del saliente se concentra en la salida sur. Las seis piezas aprovechan el mismo mapa de granito adaptado de [Medieval Wall 02](https://polyhaven.com/a/medieval_wall_02), de Rob Tuytel en Poly Haven, con [licencia CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.es).

| Antes | Ahora |
| --- | --- |
| ![Dos marcos claros dibujan un rectángulo sobre cada caída](antes.webp) | ![La piedra se confunde con el muro junto al hueco de cada salida](saliente.webp) |
| ![Vista del dintel beige bajo la losa gris](../cantil/vuelo.webp) | ![El mismo hueco visto de cerca con la piedra ensombrecida](vuelo.webp) |

En el [primer ajuste](primera.webp) se conservó el tinte original al pasar las seis piezas al material del cantil. El dintel sur se integró en la sombra del saliente. En el norte, la humedad y el color de la pintura oscurecieron en exceso el granito. El segundo ajuste cambia solo el tinte de esas tres piezas de la derecha. El JPEG del detalle de la boca sur es idéntico entre ambos ajustes.

La [prueba de los cercos](../../../../tests/cangas-bocas.test.mjs) comprueba que la luz libre de cada hueco sigue siendo de 77 cm de ancho y 63 cm de alto. Son medidas del modelo. Las jambas llegan al umbral y quedan bajo el dintel. La prueba recorre los vértices del agua que sale entre ellas en los segundos 0, 11, 27, 35, 58 y 90, en seco y con lluvia, frente a una lámina de mar plana. Las [pruebas de descarga](../../../../tests/cangas-desagues.test.mjs) cubren la caída sobre el talud del juego y su encuentro con las olas.

## Contraste desde la cubierta

El [comparador de tonos](../../../../scripts/qa/cangas-bocas-tono.mjs) calcula la media redondeada de 0,299 R′ + 0,587 G′ + 0,114 B′ entre 0 y 255 en el recorte del original y en los JPEG de la vista `saliente` con WebGL 2. Las ventanas se eligieron por elementos. La cámara de la fotografía está más lejos y en oblicuo. Se desconocen la exposición y la marea reales.

| Zona | Foto | Antes | Primer ajuste | Ahora |
| --- | ---: | ---: | ---: | ---: |
| Sur · piedra contigua | 40 | 40 | 40 | 40 |
| Sur · dintel | 43 | 124 | 39 | 39 |
| Sur · jamba izquierda | 43 | 96 | 37 | 37 |
| Sur · jamba derecha | 43 | 93 | 44 | 44 |
| Norte · piedra contigua | 78 | 70 | 70 | 70 |
| Norte · dintel | 96 | 122 | 66 | 84 |
| Norte · jamba izquierda | 79 | 89 | 47 | 73 |
| Norte · jamba derecha | 80 | 95 | 46 | 71 |

Al norte el dintel queda 14 niveles por encima del muro, frente a los 18 de la fotografía. Al sur el dintel y el muro difieren en un nivel. El conducto sigue siendo un fondo plano oscuro y se aprecia la franja de terreno bajo la salida del agua a marea cero.

| Vista del dique antes | Vista del dique ahora |
| --- | --- |
| ![El recuadro beige destaca entre la rampa y la caída de agua](../cantil/cantil.webp) | ![El caño queda en sombra y se distingue la caída bajo la cornisa](cantil.webp) |

Estas dos vistas con WebGPU usan el [encuadre de la rampa](../rampa/README.md). Se conservan las filas 160 a 479. El fotógrafo de la referencia estaba aproximadamente en esa dirección. Su posición exacta se desconoce.

## Coste

El [recuento del puerto](../../../../scripts/qa/cangas-cantil-medidas.mjs) compara las matrices del muro y las seis piezas antes y después. Conserva también los colores salvo en las tres piezas de la salida norte. La referencia con la piedra ya puesta es `007c570a` en `codex/bajo-rande` y el acabado de los cercos está en `f203ddad`. El ensayo aísla estos cambios sobre `f5798cce`, con la rampa de `214f241d`. Se actualiza Cangas con el nivel del mar a 0, +0,65 y +1,20 m.

| Recuento de la escena de puerto | Antes | Ahora |
| --- | ---: | ---: |
| Piezas en la malla de piedra de Salgueirón | 16 | 22 |
| Piezas de las bocas con pintura de fachada | 6 | 0 |
| Mallas con instancias | 263 | 263 |
| Instancias | 54 421 | 54 421 |
| Triángulos de esas instancias | 1 022 392 | 1 022 392 |
| Bytes de atributos de las instancias | 4 228 532 | 4 228 628 |
| Obstáculos | 27 773 | 27 773 |

El primer cálculo solo preveía 24 bytes de tinte y tipo de pieza. Al medir, la diferencia resultó ser de 96 bytes. La [geometría común del muro](../../../../src/quay-finish.ts) reserva además tres números de cuatro bytes por pieza para las defensas del muelle, aunque aquí no haya defensas. El recuento incluye ya esos 72 bytes. Se conservan los obstáculos, el perfil lejano, la superficie de la tesela y los puntos de partida de ambos chorros. Las cifras de memoria corresponden a los datos de la malla.

## Repetir la prueba

Las [cámaras de control](../../../../scripts/qa/cangas-rampa.mjs) miran hacia Salgueirón a 2,10 m sobre la marea cero. La vista de conjunto usa un azimut de 279,73° y un campo vertical de 42°. El recorte toma 512 × 144 píxeles desde (448, 268). El detalle del caño sur se orienta al 295,80° con un campo de 38° y conserva las filas 204 a 563. Se usó el Oceanis 34.1 al segundo 27, con la bruma del 21 de junio de 2026 a las 08:00 UTC y calidad 2.

Las parejas de cubierta proceden de Chromium con WebGL 2 por software. En los JPEG decodificados a RGB los cambios se limitan a las filas 336 a 367 en `saliente` y 368 a 447 en `vuelo`, contando desde cero. Los contadores registraron las mismas 71 y 74 texturas respectivamente. En ambas vistas había una celda más de caserío al tomar la captura nueva. Los tiempos de este ensayo no miden la fluidez en dispositivos Apple.

En la repetición con WebGPU por software, las ocho medias finales de la tabla coincidieron con WebGL 2 salvo en la jamba derecha de la salida norte, que dio 72. Las tres parejas de WebGPU conservaron el mismo número de dibujos y texturas. En los dos motores se comprobaron las diez piezas de cubierta y los cuatro paños de revoco, sin errores ni avisos gráficos. El 1 de enero de 2027 pasaron 71 pruebas de Cangas, muelles, fachadas, marea y malla de agua, además de la comprobación de tipos. Queda pendiente validar Safari en dispositivos físicos.

Ejecutar desde la versión actual con `ANTES` apuntando a una copia equivalente que aún tenga los cercos de pintura. El comparador de geometría admite también dos copias que reproduzcan el paso anterior de 0 a 16 piezas locales, o ambas mejoras juntas de 0 a 22.

```sh
node --test tests/cangas-{bocas,cantil,desagues,rampa,salgueiron}.test.mjs
node scripts/qa/cangas-cantil-medidas.mjs "$ANTES"
export RAMPA=1 REVOCOS=1 SIZE=960x640 ASENTAR=12
RANDE_ROOT="$ANTES" PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/bocas-antes saliente vuelo
PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/bocas saliente vuelo
node scripts/qa/cangas-bocas-tono.mjs /tmp/bocas-antes /tmp/bocas
RANDE_ROOT="$ANTES" WEBGPU=1 PINTADAS=4 node scripts/qa/rande-referencias.mjs /tmp/bocas-gpu-antes saliente cantil vuelo
WEBGPU=1 PINTADAS=4 node scripts/qa/rande-referencias.mjs /tmp/bocas-gpu saliente cantil vuelo
node scripts/qa/cangas-bocas-tono.mjs /tmp/bocas-gpu-antes /tmp/bocas-gpu
```
