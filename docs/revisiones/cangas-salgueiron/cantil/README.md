# Piedra y hormigón en el cantil de Salgueirón

![Fábrica irregular bajo la franja gris del muelle de Cangas](../rampa/rampa-real.webp)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. [Recorte de la referencia de la rampa](../rampa/README.md), convertido a WebP bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Se usa en la documentación como referencia del color, la sombra y las proporciones del muro.

![Antes, sillares regulares bajo el portón de la nave](../rampa/cantil.webp)

![Ahora, un friso gris, piedra rojiza sobre la rampa y una sombra húmeda bajo el saliente](cantil.webp)

Ambas capturas proceden del simulador con WebGPU. Desde la posición estimada del fotógrafo en el dique, la diagonal de la rampa queda a mano izquierda. El paño rojo arranca sobre la diagonal, el hormigón forma una franja gris bajo la nave y la sombra de la losa da profundidad al desagüe. La foto carece de posición GPS de la cámara. El portón y la boca aparecen algo más a la izquierda en el juego. Persisten la banda de terreno a pie del muro y el recuadro claro de la boca. La [comparación de la rampa](../rampa/README.md) detalla las diferencias de posición y el cotejo con la ortofoto.

## Contraste desde el dique

El [comparador de tonos](../../../../scripts/qa/cangas-cantil-tono.mjs) mide seis zonas del recorte de la fotografía y de los dos JPEG de juego de 960 × 640, antes de convertirlos a WebP. Las ventanas se eligen por material para compensar el pequeño desplazamiento del modelo. Se indica la media redondeada de 0,299 R′ + 0,587 G′ + 0,114 B′ sobre los valores de pantalla de 0 a 255.

| Zona | Foto | Antes | Ahora |
| --- | ---: | ---: | ---: |
| Friso de hormigón | 125 | 89 | 123 |
| Reparación rojiza | 112 | 101 | 109 |
| Saliente de hormigón | 120 | 87 | 118 |
| Sombra bajo el saliente | 35 | 68 | 39 |
| Piedra vista | 74 | 71 | 74 |
| Piedra húmeda | 52 | 70 | 54 |

La diferencia entre la piedra vista y la húmeda pasa de 1 a 20 niveles, frente a 22 en la foto. La prueba sirve para ajustar esta vista con bruma. La hora, la exposición y la marea de la foto se desconocen. Estas medias de pantalla tampoco permiten deducir la reflectancia física de la piedra.

## Procedencia del material

La textura de juego procede de [Medieval Wall 02](https://polyhaven.com/a/medieval_wall_02), de Rob Tuytel en Poly Haven. La [licencia CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es) permite adaptar y redistribuir la obra. La [ficha de activos](../../../../ASSETS.md) acredita los mapas de [color](../../../../public/geodata/muralla.webp) y [relieve](../../../../public/geodata/muralla-relieve.webp) de Monterreal, ya ajustados al granito. Se conservan los dos archivos originales del juego. La versión del cantil reduce a 512 × 512 y combina luminosidad y dos componentes de la normal en un solo WebP. El mapa derivado conserva la dedicación CC0.

El relieve de la foto de Poly Haven sirve para recrear una fábrica de piedra irregular. Los paños grises, restos de revoco rojizo, manchas de humedad y juntas se interpretan a partir de la foto de Cangas. El dibujo de cada piedra es aproximado.

## Qué recibe el jugador

El muro cuenta con 16 piezas por debajo del paseo. La galería de la casa conserva su propio acabado. La piedra se proyecta en metros a lo largo del cantil y cambia de plano en las caras de retorno. La escorrentía sigue las dos bocas y el nivel de la ría modifica el color y la rugosidad. Las juntas mantienen la posición al subir el agua.

| Primer ajuste | Segundo ajuste |
| --- | --- |
| ![Un friso pardo y las juntas muy anaranjadas](primera.webp) | ![El friso gris y la sombra concentrada en torno al caño](segunda.webp) |

En la primera imagen el hormigón tomaba el tono del bloque que tenía debajo. La segunda separó el gris del saliente y el del friso. Todavía se veían rectángulos de distinto color en medio de una hilada. La versión siguiente acerca los tintes en esas zonas y conserva el contraste del material húmedo. Los [ensayos](../../../../tests/cangas-cantil.test.mjs) comprueban esa corrección, la distancia de carga y el comportamiento al fallar la descarga.

El [generador](../../../../scripts/qa/cangas-cantil-textura.mjs) reduce las dos fuentes de Monterreal a la mitad por cada eje con un filtro de área. La luminancia lleva el dibujo de la piedra. Las diferencias del rojo y el azul respecto al gris codifican las pendientes horizontal y vertical. La [textura resultante](../../../../public/geodata/cangas-cantil.webp) se carga como datos lineales para conservar las tres lecturas. El cantil solo la solicita al dibujarse a menos de 780 m, o hasta 1950 m con más aumento. Durante la carga se conserva el acabado normal del puerto. Un corte admite un reintento a partir del segundo siguiente, únicamente si se vuelve a dibujar la zona cerca y hay conexión.

## A la altura de la cubierta

| Antes | Ahora |
| --- | --- |
| ![Desde el agua se ven dos caños sobre un muro de sillares](../rampa/saliente.webp) | ![La sombra de la losa oscurece la boca sur, a la izquierda de los dos caños](saliente.webp) |
| ![El saliente gris comparte las juntas del muro del puerto](../rampa/vuelo.webp) | ![El hormigón de la losa tiene chorretones y ensombrece el caño](vuelo.webp) |
| ![Hiladas regulares y varios bloques de distinto color a nivel cero](rampa-antes.webp) | ![La humedad se concentra al pie del muro y la reparación rojiza queda por encima de la rampa](rampa.webp) |
| ![La pleamar alcanza el arranque inferior de la rampa](pleamar-antes.webp) | ![La franja oscura asciende con la marea y se siguen viendo las mismas juntas entre las piedras](pleamar.webp) |

Las dos primeras parejas proceden de WebGL 2. La primera muestra el cuadro completo y la segunda conserva las filas 204 a 563. En las dos últimas, con WebGPU, el nivel sube de 0 a +1,20 m. Los ojos quedan siempre 2,10 m por encima de ese plano. El recorte de la rampa abarca 768 × 250 píxeles desde (96, 218). Aún se distingue el quiebro vertical del muro en el extremo alto de la rampa. El desgaste se ve en el color y la luz que refleja la piedra. La silueta de los bloques sigue siendo la del muro anterior.

## Coste y conservación de la costa

La [comparación en Node](../../../../scripts/qa/cangas-cantil-medidas.mjs) actualiza el puerto frente a Cangas en las cotas 0, +0,65 y +1,20 m. El recuento abarca las mallas de instancias del puerto. Se comparan una a una las matrices y los colores de las paredes, los obstáculos, el perfil lejano, las alturas de la tesela y las posiciones de las dos bocas.

| Medida | Antes | Con la piedra de Salgueirón |
| --- | ---: | ---: |
| Mallas con instancias | 262 | 263 |
| Instancias | 54 421 | 54 421 |
| Triángulos de esas instancias | 1 022 392 | 1 022 392 |
| Bytes de atributos por instancia, en total | 4 228 468 | 4 228 532 |
| Bytes de vértices e índices de los muros | 1680 | 2520 |
| Obstáculos | 27 773 | 27 773 |

El lote local añade una malla, 64 bytes para identificar el saliente y los umbrales y corregir los tintes, y 840 bytes de vértices e índices. El archivo de piedra ocupa 63 480 bytes. Al decodificarlo a cuatro bytes por píxel, con todos sus niveles de reducción, la imagen suma 1 398 100 bytes. Son cuentas del recurso y de sus atributos. No incluyen la memoria interna del navegador ni miden la fluidez en un dispositivo.

En WebGPU, los contadores del juego pasaron de 69 a 70 dibujos en `saliente` y de 62 a 63 en `cantil`, con una textura más en ambos casos. Al comparar los JPEG decodificados a RGB, solo cambiaron las filas 272 a 383 en el primero y 256 a 399 en el segundo, contando desde cero. El caserío en segundo plano había preparado una celda más en cada toma nueva, sin diferencias visibles en la parte alta de ninguno de estos encuadres.

En `pleamar` solo cambiaron las filas 208 a 399. Las vistas `rampa` y `vuelo` se tomaron en orden inverso en la segunda serie. En esas dos vistas también se registraron pequeñas diferencias en el agua. La variación absoluta media por canal en las últimas 100 filas fue de 1,23 y 1,24 sobre 255, respectivamente. Queda por aislar su causa.

## Repetir la comprobación

Las [cámaras](../../../../scripts/qa/cangas-rampa.mjs) son las mismas del [ensayo de la rampa](../rampa/README.md). Se usó el Oceanis 34.1 a los 27 s, con bruma del 21 de junio de 2026 a las 08:00 UTC y calidad 2. La toma del dique mira al azimut 250,03°, a 5,3 m sobre el nivel cero, con un campo vertical de 7,2241°. La comparación con la foto conserva las filas 160 a 479 de la toma del juego.

El comparador usa dos copias con y sin la conexión al nuevo material. La referencia es el modelo de `214f241d`, con la rampa y las bocas ya colocadas. Las capturas aíslan ese remate sobre la base `f5798cce` de `codex/bajo-rande`. Se trabaja desde la copia que incorpora el material, con `ANTES` apuntando a la copia de referencia. En ambas se mantienen las mismas dependencias.

Revisión del 1 de enero de 2027 en Chromium por software. Las cinco tomas finales con WebGPU y las dos con WebGL 2 conservaron las diez piezas de cubierta y los cuatro paños de revoco de las naves, sin errores ni avisos del motor. Las pruebas de Cangas, muelles, fachadas, marea y malla de agua sumaron 68 casos superados. Quedan pendientes Safari y la comprobación en dispositivos físicos.

```sh
node scripts/qa/cangas-cantil-textura.mjs --check
node scripts/qa/cangas-cantil-medidas.mjs "$ANTES"
node --test tests/cangas-cantil.test.mjs tests/cangas-rampa.test.mjs tests/cangas-desagues.test.mjs tests/quay-finish.test.mjs
export RAMPA=1 REVOCOS=1 SIZE=960x640 ASENTAR=12
RANDE_ROOT="$ANTES" PINTADAS=2 node scripts/qa/rande-referencias.mjs /tmp/piedra-gl-antes saliente rampa vuelo pleamar
PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/piedra-gl saliente vuelo
RANDE_ROOT="$ANTES" WEBGPU=1 PINTADAS=4 node scripts/qa/rande-referencias.mjs /tmp/piedra-antes saliente cantil rampa vuelo pleamar
WEBGPU=1 PINTADAS=4 node scripts/qa/rande-referencias.mjs /tmp/piedra saliente cantil vuelo rampa pleamar
node scripts/qa/cangas-cantil-tono.mjs /tmp/piedra-antes/cantil.jpg /tmp/piedra/cantil.jpg
```

El generador sin `--check` vuelve a crear el WebP con Node y FFmpeg. La comprobación con `--check` solo lee los archivos. El material usa una textura compartida entre sus tres lecturas, con escalas diferentes para las juntas, las manchas y el agua que escurre.
