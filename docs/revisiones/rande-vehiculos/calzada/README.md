# Las dos iluminaciones de la calzada de Rande

Desde cubierta, las dos filas de **báculos curvos** se recortan contra el cielo. Los camiones cruzan por debajo de las lámparas. En los carriles añadidos por fuera de los pilonos, la luz sale del pretil azul y cae sobre el asfalto. El tablero oculta esas ópticas al pasar por debajo.

[![Dos tomas de la calzada desde el mar, al sol y de noche. A la izquierda, versión anterior. A la derecha, las nuevas farolas](desde-cubierta.webp)](desde-cubierta.webp)

A la izquierda, [versión anterior de Rande](https://github.com/victor-cordoba/rias-sailing/commit/7b4436ec). A la derecha, la [nueva calzada](../../../../src/rande-calzada.ts). Cámara libre a 2,30 m sobre el agua en la cuadrícula del juego, tiempo de simulación 28,212 s y marea 0 m. En cada fila coinciden lente, luz y posiciones de los vehículos.

| Toma | Posición | Rumbo | Campo vertical | Hora UTC del cielo simulado |
| --- | --- | --- | --- | --- |
| Sol entre tirantes | 42,28801° N · 8,65569° O | 273,10° | 5,8° | 5 de septiembre de 2026 a las 18.15 |
| Camión en el ala | 42,28964° N · 8,66240° O | 137,66° | 10,2° | 26 de septiembre de 2026 a las 20.30 |

## Desde el acceso sur

| Foto de Joseolgon | [Antes](../calzada.jpg) | [Ahora](referencia.jpg) |
| --- | --- | --- |
| [![AP-9 y cabezales curvos desde el sur](../rande-trafico-joseolgon.jpg)](https://commons.wikimedia.org/?curid=150142548) | [![Juego sin báculos ni pintura](../calzada.jpg)](../calzada.jpg) | [![Abertura de los dos cuellos y carriles en la aproximación a Rande](referencia.jpg)](referencia.jpg) |

La cámara de la [comparación del tráfico](../) conserva el equivalente a 70 mm de la foto de Joseolgon. Para ajustar los cuellos se midieron las puntas interiores de las dos luminarias más próximas a 960 × 640 píxeles. El [guion de medida](../../../../scripts/qa/rande-calzada-medida.mjs) busca el tramo oscuro horizontal más largo dentro de dos ventanas, una a cada lado de la imagen. En la foto, esas puntas están en (122, 175) y (664, 170). En la nueva toma del simulador se desplazan cuatro píxeles a la izquierda y uno hacia abajo en el primer caso, y dos a la izquierda en el segundo. En la toma anterior el detector no encuentra ninguna de las dos. Esta foto sirvió para el ajuste. La escala sigue siendo aproximada, sobre todo en los accesos. Quedan pendientes la sombra arrojada por los cables sobre el firme y las casas de la ladera.

## Referencias fotográficas

| Aproximación desde el sur | Trece segundos después |
| --- | --- |
| [![Dos filas de farolas sobre las calzadas originales](../rande-trafico-joseolgon.jpg)](https://commons.wikimedia.org/?curid=150142548) | [![Cabeza curva a la derecha, otras farolas entre tirantes y carriles separados por marcas discontinuas](rande-2024.jpg)](https://commons.wikimedia.org/?curid=150142552) |

*Joseolgon, [Rande bridge (3)](https://commons.wikimedia.org/?curid=150142548) y [Rande bridge (4)](https://commons.wikimedia.org/?curid=150142552), 7 de julio de 2024. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Miniaturas de 960 px de Wikimedia Commons, sin retoques.* Ambas tomas usan 70 mm equivalentes según EXIF. En la [comparación con la cámara del juego](../) se aprecia la escala.

La [fotografía de Txo de agosto de 2005](rande-2005.jpg), [cedida al dominio público por el autor](https://commons.wikimedia.org/?curid=456505), ya muestra los báculos en los bordes de la plataforma original. La [nota de Audasa de 2021](https://www.audasa.es/premio-galicia-enerxia-para-la-nueva-iluminacion-de-seguridad-del-puente-de-rande/) describe la sustitución de farolas por el nuevo alumbrado. Las fotos de 2024 y las sombras del vuelo de 2023 confirman que siguen presentes postes en el tablero central.

## La ampliación

[MC2](https://www.mc2.es/proyecto/a-t-d-o-ampliacion-puente-de-rande/) describe dos tableros de 7,32 m. La ficha de [Thorn, página 3, copia archivada en 2024](https://web.archive.org/web/20240718124434id_/https://www.thornlighting.es/es-es/soluciones/case-studies/road-and-tunnel/puente-de-rande/TLG_CaseStudy_Puente_de_Rande.pdf) identifica **320 Orus LED a 0,90 m, con 10 m entre luminarias**. La carcasa se integra en el azul del pretil y la óptica dirige el haz hacia el firme. [Smart Lighting, 4 de octubre de 2018](https://smart-lighting.es/zumtobel-group-da-luz-la-nueva-silueta-del-puente-rande/) recoge las mismas cifras. El enlace original del fabricante devolvió 404 el 1 de enero de 2027. Las imágenes de estas publicaciones permanecen en sus fuentes.

La página 3 de la ficha de Thorn muestra la hilera en el pretil interior del ala, con una línea blanca continua a cada lado de la calzada. En la página 4 se ve encendido un báculo alto junto a los tirantes. La fotometría y el encendido de las 33 parejas del juego son recreaciones.

En [`night-lights.ts` de la revisión de partida](https://github.com/victor-cordoba/rias-sailing/blob/b155dd99/src/night-lights.ts#L63-L69) había 260 puntos a 1,30 m de la rasante y 12 m de separación. Repartir las 320 unidades por igual daría dos filas de 1590 m, más que los 1558 m modelados. El simulador representa las **312 ópticas** que caben en ese tramo al paso de 10 m. Falta localizar los extremos de la instalación.

[![Un ala de noche con puntos de luz exteriores a la izquierda y con iluminación rasante desde el interior a la derecha](ala.webp)](ala.webp)

Misma hora nocturna, 42,28814° N · 8,66073° O, rumbo 185,46°, cámara de inspección a 1,60 m del firme y 38° verticales. Los puntos de luz bajos ahora son caras emisoras. El [material del firme](../../../../src/rande-calzada-firme.ts) aproxima la huella y el solape de los haces. Se conservan las cuatro luces rojas y los [proyectores de tirantes](https://www.audasa.es/aesa-autoriza-el-balizamiento-de-los-cuatro-tirantes-exteriores-de-rande/).

## Medición sobre el vuelo de julio de 2023

| Centro del vano | Transición al acceso sur |
| --- | --- |
| [<img src="pnoa-vano.jpg" width="160" alt="Sombras cortas de cabezales y pintura de ambos sentidos sobre el vano">](pnoa-vano.jpg) | [<img src="pnoa-sur.jpg" width="180" alt="Fin de los tirantes y calzada sobre los accesos del lado de Redondela">](pnoa-sur.jpg) |
| [Ortofoto IGN](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=527959.2,4681754,528023.2,4681946&WIDTH=512&HEIGHT=1536&FORMAT=image/jpeg) · [Ficha del mosaico](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=OI.MosaicElement&STYLES=&CRS=EPSG:25829&BBOX=527959.2,4681754,528023.2,4681946&WIDTH=512&HEIGHT=1536&FORMAT=image/jpeg&QUERY_LAYERS=OI.MosaicElement&INFO_FORMAT=application/json&I=256&J=768) | [Ortofoto IGN](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=527918.2,4681370,527990.2,4681562&WIDTH=576&HEIGHT=1536&FORMAT=image/jpeg) · [Ficha del mosaico](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=OI.MosaicElement&STYLES=&CRS=EPSG:25829&BBOX=527918.2,4681370,527990.2,4681562&WIDTH=576&HEIGHT=1536&FORMAT=image/jpeg&QUERY_LAYERS=OI.MosaicElement&INFO_FORMAT=application/json&I=288&J=768) |
| Sombras separadas 44,7 y 45,4 m | Sombras separadas 52,7 y 47,4 m |
| Blanco de 5,3 a 5,4 m cada 17,1 a 17,2 m | Blanco de 5,4 a 5,7 m cada 17,4 m |

*PNOA Máxima Actualidad, © Instituto Geográfico Nacional de España y Xunta de Galicia. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [scne.es](https://www.scne.es/). JPEG del WMS del IGN sin retoques. Consulta del 1 de enero de 2027.* El servicio declara 0,15 m de resolución de origen en ambos puntos. Se solicitaron 0,125 m por píxel en ETRS89 / UTM 29N. El remuestreo no añade detalle.

Desde la raíz, con Node 24 y FFmpeg, `node scripts/qa/rande-calzada.mjs` lee las dos ortofotos locales. El [guion](../../../../scripts/qa/rande-calzada.mjs) busca el centro oscuro de tres sombras por sector, dentro de ventanas elegidas a mano. La distancia entre sombras aproxima el paso entre pies del mismo lado. No fija su posición absoluta.

Para medir la pintura, el guion sigue los dos separadores discontinuos, admite interrupciones de tres píxeles y retiene los tramos visibles de al menos 35 filas. Descarta los saltos grandes entre marcas por vehículos o sombras. Los intervalos de la tabla recogen tres umbrales de brillo y contraste. No son cotas de obra.

## Qué reproduce el simulador

- En el tablero original, los [báculos](../../../../src/rande-calzada-luces.ts) se repiten cada 45 m y pasan a 50 m en los accesos. Las cabezas quedan a 11,23 m sobre el pavimento. Al comparar con los 18,6 m entre pretiles del [modelo](../../../../src/rande.ts), se estiman entre 10,7 y 11,8 m en las fotos. Las barreras tapan los pies. Los 66 halos siguen las mismas curvas y pendientes que el metal.
- Las marcas del asfalto recorren los tramos rectos y curvos. Se distinguen dos carriles por sentido en el centro y uno en cada ala. Una franja discontinua pinta 5,40 m de cada 17,25 m. El filtro de distancia atenúa las franjas más estrechas que un píxel.
- La [sombra de contacto](../../../../src/rande-calzada-sombra.ts) usa las matrices de las 50 carrocerías del [tráfico](../../../../src/rande-vehiculos.ts). Los dos ejes traseros del camión se mantienen detrás del delantero cuando el vehículo va en sentido contrario. El mapa de 3 KiB se actualiza si cambia el reloj. La sombra sigue al chasis en el asfalto. Falta proyectar el haz de los faros de cada vehículo.
- Se conservaron los 48 obstáculos, la posición de los tirantes y sus dos intensidades de luz, el gálibo del dibujo y el tiempo de la escucha. En este ensayo aislado, el puente pasa de 41 996 a 41 642 triángulos de lejos y de 60 220 a 59 866 de cerca. Los 1170 montantes entre largueros pasan a tener sección triangular, con los extremos dentro del metal. Los 160 tirantes y sus 80 manguitos se dibujan juntos. Los lotes pasan de nueve a ocho de lejos y de diez a nueve de cerca, sin contar las sombras ni los halos del alumbrado urbano. El material añade dos texturas de 16 KiB antes de mipmaps.

## Control de imagen y de movimiento

Las dos series contienen diez encuadres por motor. A 960 × 540 px, se cuentan los píxeles con media RGB superior a 225 en cuadrados de 9 × 9 centrados en cada emisor. El punto de comparación es la calzada anterior en WebGL 2. La exposición y las ópticas son las de la escena.

| Qué se ve | Antes | WebGL 2 | WebGPU |
| --- | --- | --- | --- |
| Desde el carril, tres luces del pretil interior | 0, 0 y 0 | 81, 26 y 10 | 81, 27 y 10 |
| Desde cubierta, pareja de báculos sobre el vano | 0 y 0 | 16 y 14 | 16 y 14 |
| Desde cubierta, seis posiciones de la hilera exterior anterior | 6, 2, 3, 3, 2 y 2 | 0 en las seis | 0 en las seis |

En la toma nocturna del pretil, el recuadro de tirantes de 160 × 160 px con origen en (432, 0) conserva los 25 600 píxeles RGB de la revisión de partida con WebGL 2. Al cargar el puente anterior y el nuevo en memoria, los 240 tramos coinciden matriz a matriz y en los tres canales de color lineal de 32 bits. Los tirantes del tablero viejo y los manguitos siguen sin emisión. Los 72 tirantes blancos conservan la potencia de 0,22 y los ocho más intensos la de 0,90. En WebGPU, antes y después de reunir los dos planos de cables en un lote, coinciden también los 25 600 píxeles del mismo recuadro.

La ladera de la esquina inferior derecha cambia ligeramente en las dos tomas de sol de WebGL 2. En las dos pruebas de WebGPU se aprecia otra diferencia en la ladera al fondo del pretil, con 60 y 58 texturas registradas, respectivamente. El guion espera a la red en la primera toma, pero las texturas de costa siguen llegando después. En los seis recuadros que contenían los antiguos halos desaparece el brillo. El recuento de los pilotos traseros en la captura nocturna del camión coincide en ambos motores, con 17 y 39 píxeles rojos. Las láminas muestran las dos capturas originales de cada toma en WebGL 2, ajustadas por igual a 768 × 432 px cada una.

En esta revisión pasaron TypeScript y 49 pruebas de Rande y su sombra.

Los [ensayos](../../../../tests/rande-calzada.test.mjs) trazan rayos desde la calzada y desde el agua en ambos sentidos, con 2,30 y 3,50 m de altura de ojo y hasta 350 m del eje. Prueban las posiciones de los ejes y sus sombras durante 120 instantes del reloj, también al cruzar una celda y en pausa. Se inspeccionaron capturas individuales en Chromium con SwiftShader. Estas pruebas no miden la fluidez en un dispositivo real. Quedan pendientes Safari y los dispositivos físicos.

Desde la raíz, con Node 24, FFmpeg, Chromium y la revisión de partida disponible en Git. El [guion de calzada](../../../../scripts/qa/rande-calzada-vistas.mjs) aporta las cámaras al de [vehículos](../../../../scripts/qa/rande-vehiculos.mjs). La [medición](../../../../scripts/qa/rande-calzada-medida.mjs) permite indicar una carpeta nueva como tercer argumento para montar las dos comparativas de juego.

```sh
node --experimental-strip-types --test tests/rande-*.test.mjs tests/bajo-rande-luz.test.mjs
export CALZADA=1
BASE=7b4436ec node scripts/qa/rande-vehiculos.mjs /tmp/ap9-base sol escorzo pretil cubierta
node scripts/qa/rande-vehiculos.mjs /tmp/ap9-gl referencia pretil cubierta sol escorzo caravana encuentro paso noche faros
WEBGPU=1 node scripts/qa/rande-vehiculos.mjs /tmp/ap9-gpu referencia pretil cubierta sol escorzo caravana encuentro paso noche faros
node scripts/qa/rande-calzada-medida.mjs /tmp/ap9-base /tmp/ap9-gl /tmp/ap9-laminas
node scripts/qa/rande-calzada-medida.mjs /tmp/ap9-base /tmp/ap9-gpu
```
