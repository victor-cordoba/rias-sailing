# La escalera interior del dique de Cangas

En la foto tomada desde el puerto se ven dos tramos de pasamanos blanco, una farola a su izquierda y los escalones oscurecidos junto al mar. En el juego la barandilla cerraba el paso de extremo a extremo.

![Escalera entre los bloques del dique, con los dos tramos del pasamanos](escalera-real.jpg)

Detalle de [Cangas. Galiza-6](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-6.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. Recorte de 580 × 300 píxeles del original a partir de (2340, 960), republicado bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

| Antes | Ahora |
| --- | --- |
| ![Frente cerrado por las barras del paseo](antes.jpg) | ![Acceso a la escalera visto desde la dársena](ahora.jpg) |

## ¿Sigue en el mismo sitio?

| 2014 | 2020 | 2023 |
| --- | --- | --- |
| ![Bajada hacia el noroeste en el primer vuelo posterior a la foto](orto-2014.jpg) | ![Huellas de los peldaños entre el paseo y el mar](orto-2020.jpg) | ![Mismo corte en el talud del lado de la dársena](orto-2023.jpg) |

Ortofotos PNOA del IET de [2014](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2014/MapServer/export?bbox=518053%2C4678612%2C518123%2C4678692&bboxSR=25829&imageSR=25829&size=700%2C800&format=jpg&f=image), [2020](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2020/ImageServer/exportImage?bbox=518053%2C4678612%2C518123%2C4678692&bboxSR=25829&imageSR=25829&size=700%2C800&format=jpg&f=image) y [2023](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=518053%2C4678612%2C518123%2C4678692&bboxSR=25829&imageSR=25829&size=700%2C800&format=jpg&f=image). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Procedencia](../../../GEODATA.md#relieve-y-foto-de-la-xunta). Los tres recortes abarcan 70 × 80 m en ETRS89, UTM 29N, con el norte arriba. Se piden a 10 cm por píxel para poder superponerlos. La resolución de cada vuelo es diferente.

El tramo más claro aparece en la toma central. Desde la esquina superior izquierda, la escalera baja hacia el noroeste desde el píxel (193, 492) hasta el (128, 448). En las tres tomas se ve en la misma cara del dique, a unos 59 m de la [baliza roja](../cangas-baliza/). Tampoco se aprecia un desplazamiento en el servicio de [PNOA Máxima Actualidad del IGN](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG%3A25829&BBOX=518053%2C4678612%2C518123%2C4678692&WIDTH=700&HEIGHT=800&LAYERS=OI.OrthoimageCoverage&STYLES=&FORMAT=image%2Fjpeg), consultado el 1 de enero de 2027. Este último parece usar el mismo vuelo que la tercera imagen. La comparación permite situar la escalera, sin descartar obras posteriores al vuelo.

## El límite de la escollera

El [modelo](../../../src/cangas-escalera.ts) conserva la posición a lo largo del dique, a 66,6 m del morro. La traza del paseo del simulador pasa más al noroeste y el talud es más estrecho. El arranque queda unos 8 m hacia la dársena respecto del punto estimado en la ortofoto. En planta se han representado 3,52 m de escalera frente a unos 7,8 m en la foto aérea. Los dieciséis peldaños son una adaptación al espacio disponible. El último llega a 6,78 m del eje y la protección física del dique se mantiene a 6,85 m.

Se han apartado cinco bloques grandes y cuatro menores en paralelo al paseo. Conservan su altura y color. Se ha desplazado una sola farola 2,36 m hacia la baliza, con el brazo y el difusor. Las farolas del dique usan la pintura del puerto y carecen de emisor nocturno individual. La 04840 sigue siendo la única luz de señalización de este extremo.

## Una segunda referencia para mirar a Vigo

| Foto de 2013 | Cámara `norte` |
| --- | --- |
| ![Foto completa del dique con la baliza, la escalera y las montañas al fondo](../cangas-baliza/dique-real.jpg) | ![Perfil del dique y costa opuesta vistos desde el pantalán del norte](norte.jpg) |

La imagen de la izquierda es una reducción de la misma foto de Lmbuga, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). El encuadre anterior de la [escollera](../cangas-escollera/) tomaba la baliza como única referencia desde el muelle de pasaje. La escalera aporta otro punto. Al ajustar ambos resulta más plausible una posición al norte del puerto, cerca del píxel (348, 124) de la [ortofoto general de 2014](../cangas-escollera/orto-2014.jpg).

Para repetir el plano se usó el objetivo de 100 mm indicado en el original, con formato 3:2 y campo vertical de 13,69°. La mirada parte de (−4447,24, 4,80, −2086,77) hacia el 159,44°, con una inclinación de −0,73°. En los 3442 píxeles de ancho del original, la óptica cae cerca de la columna 1086 y el arranque de la escalera, en torno a la 2527. Desde esta posición, los dos puntos de la ortofoto se proyectan en las columnas 1086 y 2529. El ajuste usa una altura estimada de la torre. La foto carece de posición GPS y la localización del fotógrafo sigue siendo una hipótesis.

En la captura final el primer peldaño aparece algo a la derecha y el descenso parece más corto, como cabía esperar por el ancho del talud. En primer término se conserva la línea de agua de la marea cero. La costa opuesta se ve todavía muy clara y los edificios se distinguen menos que en la fotografía. El día de la toma real estaba cubierto. La escena utiliza el mediodía de verano del juego.

## De la primera prueba al resultado

El primer modelo tenía un remate alto y liso. Se prolongó la escalera hasta la cota de 30 cm y se separó el esmalte del granito leyendo el color de cada vértice. La marea comparte su altura con los materiales del puerto y modifica la rugosidad y el tono de las contrahuellas. El [ensayo con FFmpeg](../../../scripts/qa/cangas-escalera-tono.mjs) detectó el acabado erróneo en la primera versión y distingue la franja húmeda de la seca tras corregirlo.

El ensayo toma un rectángulo de 66 × 6 píxeles desde (323, 197) en el primer tramo y otro de 59 × 9 desde (474, 419) en el pie. Calcula la media de luma en escala de 0 a 255. El contraste es la desviación típica de esos valores en el tramo superior. En la primera versión la piedra de arriba y la de abajo apenas se distinguían.

| Imagen | Primer tramo | Pie | Contraste arriba |
| --- | ---: | ---: | ---: |
| Primer modelo WebGL 2 | 63,3 | 62,1 | 1,8 |
| Acabado WebGL 2 | 47,2 | 23,2 | 7,5 |
| [Acabado WebGPU](escalera-webgpu.jpg) | 47,3 | 23,3 | 7,5 |

Las [pruebas del modelo](../../../tests/cangas-escalera.test.mjs) lanzan rayos por el hueco y sobre las dieciséis huellas. También comprueban la posición de la farola y la respuesta de la piedra a la marea. El ILCA y el Oceanis encuentran la protección al pie de la escalera y pasan libres por la dársena a 16 m del eje. Con los datos de `vigo` y `harbours`, las huellas SHA-256 de los 27 773 obstáculos y las 4569 entradas de silueta coinciden con la base, que ya incluye el cargadero de Rande.

La malla tiene 568 triángulos y 22 868 bytes de atributos e índices. La cámara cercana pasó de 78 a 79 llamadas de dibujo en WebGL 2, con 45 texturas en ambos casos. Al alejarse más de 1150 m sin aumento deja de dibujarse la escalera.

## Repetir las pruebas

1 de enero de 2027, rama `codex/bajo-rande`. El antes corresponde a `00608870` y el después, a esa base con la escalera y su enganche en el puerto. Se capturó la escena del juego en Chromium por software con WebGL 2 y WebGPU. En WebGPU se lee el lienzo antes de que lo presente el navegador. No se han medido tiempos de fotograma en dispositivos Apple.

La [cámara de revisión](../../../scripts/qa/cangas-escollera.mjs) mantiene la hora, el viento de 10 nudos y el reloj de simulación a 0,25 s. En `escalera` mira desde la dársena con los ojos a 2,10 m y 18° de campo vertical. En `norte` se deja cargar el caserío durante 144 actualizaciones. Solo se omiten los dibujos intermedios y se vuelve a renderizar al terminar. Los dos motores pasaron de una a 74 celdas visibles y cargaron cuatro ortofotos de detalle. Así se evita confundir las primeras celdas que llegan con el perfil completo de la orilla.

```sh
node --test tests/cangas-escalera.test.mjs tests/cangas-escollera.test.mjs tests/cangas-espaldon.test.mjs tests/cangas-baliza.test.mjs
node scripts/geo/passage.mjs
SIZE=816x544 WEBGPU=0 node scripts/qa/cangas-escollera.mjs tmp/escalera-gl escalera norte
SIZE=816x544 WEBGPU=1 node scripts/qa/cangas-escollera.mjs tmp/escalera-gpu escalera norte
node scripts/qa/cangas-escalera-tono.mjs tmp/escalera-gl/escalera.jpg tmp/escalera-gpu/escalera.jpg
```

Para obtener el antes, se puede apuntar `CANGAS_ROOT` a la copia de la base con sus dependencias y recursos y pedir la toma `escalera`.
