# El pie del cantil entre los desagües de Salgueirón

![Piedra oscura a ambos lados de las dos salidas de agua del Peirao de Salgueirón](../desagues/salgueiron-2013.webp)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. [Recorte de 1030 × 325](../desagues/README.md) a partir de (412, 930), convertido a WebP bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Las [ortofotos de 2014, 2017 y 2023](../rampa/README.md) sitúan el muelle en planta. La foto muestra la última hilada de piedra junto al agua. Desconocemos la marea y el estado del talud sumergido aquel día.

| Antes | Primer ajuste |
| --- | --- |
| ![Una franja de tierra parda se prolonga por debajo de las dos salidas](antes.webp) | ![El granito húmedo ocupa la franja. El extremo derecho conserva mucha luz](inicial.webp) |

El primer ajuste da a la base el color del granito mojado y deja que aflore la veta de la piedra. El extremo derecho, junto a la salida norte, seguía recibiendo demasiada luz. En el segundo ajuste se tiene en cuenta que, al pie de la pared, parte del cielo queda oculta. Es una aproximación local que sigue la altura del terreno y se desvanece con la misma máscara del granito.

![Segundo ajuste. La zona bajo las dos caídas tiene un tono oscuro que se funde con la base de las piedras](saliente.webp)

| Bajo el vuelo de hormigón, antes | Tras el segundo ajuste |
| --- | --- |
| ![El agua del caño sur cruza una pendiente lisa de tierra parda](../bocas/vuelo.webp) | ![La caída continúa sobre una base de color gris oscuro con vetas](vuelo.webp) |

## Contraste con la foto

El [comparador de tonos](../../../../scripts/qa/cangas-talud-tono.mjs) mide la última hilada de la foto y la franja expuesta del juego, a ambos lados de cada chorro. Evita el agua y la espuma. Las zonas se eligieron por su posición respecto a los caños, con distinta luz, ángulo de cámara y distancia al muro.

Cada casilla recoge dos medias redondeadas a partir de canales de 8 bits. La primera da la claridad de la imagen mediante 0,299 R′ + 0,587 G′ + 0,114 B′. La segunda resta el canal azul del rojo. Un valor positivo indica un predominio del rojo sobre el azul.

| Encuadre | Zona | Foto | Antes | Primer ajuste | Segundo ajuste |
| --- | --- | ---: | ---: | ---: | ---: |
| Conjunto | Sur, izquierda | 51 / −1 | 79 / 19 | 62 / 4 | 46 / 1 |
| Conjunto | Sur, derecha | 43 / −5 | 73 / 17 | 51 / 0 | 37 / −1 |
| Conjunto | Norte, izquierda | 53 / 0 | 83 / 21 | 65 / 3 | 50 / 1 |
| Conjunto | Norte, derecha | 49 / −2 | 87 / 21 | 75 / 6 | 60 / 3 |
| Detalle | Sur, izquierda | 51 / −1 | 86 / 24 | 63 / 6 | 48 / 3 |
| Detalle | Sur, derecha | 43 / −5 | 75 / 19 | 59 / 4 | 44 / 1 |

En el detalle a la izquierda de la caída sur, la diferencia de claridad con la foto pasa de 35 niveles a 3. A la derecha de la salida norte se mantiene una diferencia de 11 niveles. En la vista cercana también se sigue apreciando la pendiente recta del terreno. Falta información sobre el relieve real que se oculta bajo el agua.

## De dónde sale la franja de tierra

La superficie del terreno procede de la malla de 8 m de Cangas. A nivel cero, la pendiente deja al descubierto algo más de un metro de orilla entre el muro y el mar. El color pardo de la costa se prolongaba por debajo de los dos caños. Se ha usado la piedra húmeda de la foto como referencia para interpretar ese desnivel.

La [medición de la marea](../../../../scripts/qa/cangas-talud-marea.mjs) toma el mismo plano de terreno que la escorrentía. Mide en horizontal, desde la pared hacia la ría, en el eje de cada chorro. Primero usa una lámina plana. Después calcula el cruce con los triángulos de agua del simulador en el segundo 27 de la vista `saliente`. La malla de olas se centra en X −4691, Z −1526 y ambos caños quedan fuera de las estelas cercanas del barco.

| Nivel elegido | Boca | Terreno al pie | Mar contra el muro | Franja con mar plano | Franja con ola |
| --- | --- | ---: | ---: | ---: | ---: |
| 0 m | Norte | 0,643 m | 0,042 m | 1,255 m | 1,189 m |
| 0 m | Sur | 0,445 m | 0,045 m | 1,187 m | 1,063 m |
| +0,65 m | Norte | 0,643 m | 0,692 m | 0 m | 0 m |
| +0,65 m | Sur | 0,445 m | 0,695 m | 0 m | 0 m |
| +1,20 m | Norte | 0,643 m | 1,242 m | 0 m | 0 m |
| +1,20 m | Sur | 0,445 m | 1,245 m | 0 m | 0 m |

Las cifras reproducen la simulación. El cruce con una ola cambia de un instante al siguiente. El nivel exacto del agua en la fotografía y la forma de la base real requerirían otras mediciones.

## Dónde se aplica

El [acabado](../../../../src/cangas-talud.ts) sigue la orientación de las naves. La zona central mide 9 × 58 m en planta y se desvanece en 1,80 m por cada lado. La intensidad empieza a caer a la cota 1,03 m y se anula a 1,50 m. La zona visible ocupa solo la fracción de terreno que queda entre los muros y la superficie del mar. La trama del granito se mantiene fija y la marca de humedad responde a la marea elegida.

El [material de la tesela](../../../../src/terrain.ts) ya calcula el grano del dique y las vetas de la orilla con el [granito del juego](../../../../src/granite.ts). El acabado reutiliza ambas lecturas. La [prueba](../../../../tests/cangas-talud.test.mjs) recorre el grafo del material, comprueba que la máscara y la oclusión carecen de texturas y que las dos muestras de color son las recibidas. También recorre la superficie bajo ambas salidas y comprueba los límites del recorte frente al mercado y las naves.

En la vista de conjunto, cada uno de los dos ajustes dejó los contadores del juego en 71 texturas, 69 dibujos y unos 585 000 triángulos. El navegador había preparado 14 celdas del caserío en ambas tomas. En la toma de partida había 15 celdas, 71 texturas, 70 dibujos y unos 588 000 triángulos. En el detalle bajo el vuelo se conservan 74 texturas, 82 dibujos y unos 570 000 triángulos. El cálculo de la máscara y la oclusión añade operaciones al material de la tesela de 8 m de Cangas. Se conservan la geometría, el nivel de la carta y las colisiones.

Las parejas proceden de Chromium con WebGL 2 por software, sin avisos ni errores gráficos. En los JPEG de 960 × 640 decodificados a RGB, las diferencias se concentran en las filas 368 a 399 de `saliente` y 448 a 575 de `vuelo`, contando desde cero. El 1 de enero de 2027 pasaron 24 pruebas de Salgueirón, marea y malla de agua, además de la comprobación de tipos. Queda por comprobar el rendimiento de Safari en dispositivos físicos.

## Repetir las vistas

Se parte de `f5798cce` en `codex/bajo-rande` con la rampa de `214f241d`, la piedra de `007c570a` y los cercos de `f203ddad`. El código de la tesela coincide con `26bdb30c` antes de aplicar el nuevo acabado. Las [dos cámaras](../../../../scripts/qa/cangas-rampa.mjs) están a 2,10 m sobre la marea cero. La de conjunto apunta a 279,73° con campo vertical de 42° y el detalle mira al 295,80° con campo de 38°. En el recorte de conjunto se conservan las filas 254 a 419 y en el detalle las filas 204 a 563. La simulación usa el Oceanis 34.1, calidad 2 y la luz de bruma del 21 de junio de 2026 a las 08:00 UTC.

Desde la versión nueva, con `ANTES` apuntando a la copia que ya incluye los [cercos](../bocas/README.md), ejecutar lo siguiente.

```sh
node --test --test-concurrency=1 tests/cangas-{talud,bocas,desagues,rampa}.test.mjs tests/tide.test.mjs tests/sea-grid.test.mjs
node scripts/qa/cangas-talud-marea.mjs
export RAMPA=1 DESAGUES=1 REVOCOS=1 SIZE=960x640 ASENTAR=12
RANDE_ROOT="$ANTES" PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/talud-antes saliente vuelo
PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/talud saliente vuelo
node scripts/qa/cangas-talud-tono.mjs /tmp/talud-antes /tmp/talud
```

## La marea en WebGPU

El caño norte mantiene su altura en las tres tomas. A media marea se acorta la caída y se ve el remolino pegado al muro. Con el agua 1,20 m por encima del nivel de partida ya queda sumergida la arista inferior de la boca.

| Nivel de partida | +0,65 m | +1,20 m |
| --- | --- | --- |
| [![Chorro y granito oscuro al descubierto](webgpu/norte.webp)](webgpu/norte.webp) | [![El chorro muere contra el oleaje](webgpu/media.webp)](webgpu/media.webp) | [![El mar cubre el umbral](webgpu/llena.webp)](webgpu/llena.webp) |

Completé el recorrido con [los dos caños desde el mar](webgpu/saliente.webp) y [la caída sur](webgpu/vuelo.webp) en la misma sesión. Las cinco capturas a 960 × 640 con Chromium y WebGPU por software corresponden al terreno de [`0d9c531d`](https://github.com/victor-cordoba/rias-sailing/commit/0d9c531d) con las nuevas señales de Rande cargadas. Los cinco registros salieron sin avisos ni errores. En la toma norte aún se aprecia la superficie lisa entre el chorro y el arranque del muro.

Para repetir las dos vistas y aislar el cambio de nivel del mar se usa una sola sesión de Chromium. La [cámara de las tres mareas](../../../../scripts/qa/cangas-desagues.mjs) queda fija a 1,55 m sobre la cota cero. Mira hacia la boca norte al 298,68° con campo vertical de 24,6°. Esta cámara desplaza el centro de la malla de olas a X −4725 y Z −1527,5. La medición con Node en el segundo 27 da una anchura descubierta de 1,172 m junto al caño norte con la marea a cero. A +0,65 m y +1,20 m, la ola llega al muro.

```sh
node scripts/qa/cangas-talud-marea.mjs norte
DESAGUES=1 RAMPA=1 REVOCOS=1 WEBGPU=1 PINTADAS=4 ASENTAR=12 SIZE=960x640 node scripts/qa/rande-referencias.mjs /tmp/talud-gpu saliente vuelo norte media llena
```

El guion guarda un JPEG y un JSON por vista en `/tmp/talud-gpu`. Cada par permite comprobar lo siguiente.

| Archivo | Nivel | Comprobación |
| --- | ---: | --- |
| `saliente.jpg` | 0 m | El gris del granito se prolonga hasta la base del muro bajo ambos caños. |
| `vuelo.jpg` | 0 m | La caída sur sigue la pendiente hasta tocar el mar. |
| `norte.jpg` | 0 m | Se distingue el terreno bajo la salida norte. |
| `media.jpg` | +0,65 m | El mar alcanza el muro en el eje del caño. |
| `llena.jpg` | +1,20 m | El agua del mar cubre el umbral y desaparece la caída libre. |
