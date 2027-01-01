# Las dos ventanas de Rande

Al dejar atrás el puente hacia San Simón, mira por estribor, entre el pilono de Redondela y Meirande. El cargadero del Alemán se reconoce por los dos huecos de luz que quedan bajo las vigas, la caseta al borde del voladizo y un muro que baja a escalones. Coto Wagner queda más al este.

[![Foto real de HombreDHojalata. Perfil del cargadero al pie del puente de Rande](cargadero-6.jpg)](https://commons.wikimedia.org/?curid=30588901)

*Fotografía real de [HombreDHojalata](https://commons.wikimedia.org/?curid=30588901), 2014, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Medidas, ortofotos, fuentes y límites](medidas.md).*

## Desde el agua

La cámara del bote va a 1,65 m, al nordeste del cargadero. En la vista lateral se eleva a 2,67 m. A mediodía, con mar de 0,35 m y viento flojo del sur, el sol debe permitir que se lea la diferencia entre la coronación clara y la sombra bajo el hormigón. En la vista de tarde buscamos la caseta y la silueta de la barandilla a contraluz.

En primer plano pasan las ondas del estrecho. En el plano intermedio, detrás de la defensa, la roca y los árboles ocultan parte de los pies, con una terraza de mampostería muy oscura. Detrás suben la ladera y las pilas de la autopista. La escala del cargadero tiene que quedar muy por debajo del tablero. El desgaste más visible se concentra bajo los vierteaguas y en las juntas.

Los [cinco encuadres de prueba](../../../scripts/qa/rande-aleman-vistas.mjs) permiten repetir el acercamiento con el mismo mar detenido a los 27 s. La vista en planta sirve para cotejar los ejes con las ortofotos. Ninguna de estas coordenadas sirve para navegar.

## El apoyo sobre la ladera

| Perfil de estudio | Desde la ría frente a la caseta |
| --- | --- |
| ![Arcilla lateral con dos huecos de distinta altura](arcilla/costado.jpg) | ![Vista frontal con las patas abiertas sobre el terreno](arcilla/aleman-entrada.jpg) |

El terreno de estudio procede de la función de altura del juego, muestreada cada metro en una ventana de 96 × 96 m. El borde de la maqueta queda a la vista en el extremo inferior izquierdo del [plano largo](arcilla/aleman-costado.jpg). En el simulador la ladera continúa hasta el agua.

| Primera prueba en gris | Después de encajar las piezas |
| --- | --- |
| ![Superficies coincidentes, en negro bajo la cabina](arcilla/antes-caseta.jpg) | ![Una sola superficie en la coronación del pórtico](arcilla/caseta.jpg) |

En la primera malla, dos caras intentaban ocupar la misma cota bajo la caseta y faltaba un cuarto de metro entre las alas y el estribo de tierra. La segunda ajusta el voladizo al canto exterior del pórtico y prolonga el estribo bajo ambas vigas. Añadimos dos montantes cortos en las vueltas del pasamanos. La figura de 1,75 m y el plano de agua son testigos para Blender. El modelo de juego prescinde de ambos.

La [prueba de apoyo](../../../tests/rande-aleman.test.mjs) busca una sola intersección a la altura de la plataforma en 34 puntos por nivel de detalle. También deja luz por la ranura central y comprueba que los cuatro pies atraviesan el terreno. La versión cercana reúne 2.036 triángulos en un dibujo, la lejana 408. El cambio a 720 m conserva ambos vanos y la caseta, con un margen de vuelta del 12 %.

### Volver a montar la maqueta

Desde la raíz, con las dependencias instaladas, Node 24 y Blender 4.3.2 o compatible, se obtiene el archivo editable `Cargadero-del-Aleman.blend` junto con los planos. Las cámaras siguen en la escena aunque se renderice una selección.

```sh
node scripts/qa/rande-aleman-arcilla.mjs /tmp/aleman.json
blender -b -t 1 -P scripts/blender/rande-cargadero.py -- /tmp/aleman.json /tmp/aleman costado caseta aleman-costado aleman-entrada
node --test tests/rande-aleman.test.mjs tests/rande-cargadero.test.mjs
```

## Superficies

El hormigón, el relieve con rugosidad, el lavado y la oxidación provienen de las [muestras CC0 de Poly Haven empleadas en Coto Wagner](../../ASSETS.md#coto-wagner--superficies-y-señales-de-uso). Los dos cargaderos comparten las mismas texturas. La piedra toma juntas a tresbolillo, verdín en las hiladas bajas y un tono más oscuro que las vigas. El pasamanos lleva hierro al aire. La humedad, las manchas y el color son una interpretación visual de las fotografías. El desgaste de cada piedra concreta se desconoce.

## Entre los árboles de Redondela

| Desde el agua · sin el cargadero | Con los dos vanos y la caseta |
| --- | --- |
| [![Los árboles tapan el hueco entre las dos parejas de pilares de la autopista](costado-antes.jpg)](costado-antes.jpg) | [![Dos vigas del cargadero se recortan contra el acceso del puente](costado.jpg)](costado.jpg) |
| [![Vegetación sobre la escollera tras pasar el puente](entrada-antes.jpg)](entrada-antes.jpg) | [![Las patas se abren al pie y permiten ver la ladera por detrás](entrada.jpg)](entrada.jpg) |
| [![Vista baja, al nordeste de la escollera, antes de levantar la obra](bote-antes.jpg)](bote-antes.jpg) | [![Desde el bote, baranda, caseta y luz entre los dos largueros](bote.jpg)](bote.jpg) |

En la foto de 2014, la calzada antigua queda al fondo. Hoy hay carriles laterales. La caseta, el paso de luz bajo los dos vanos y el muro escalonado a la izquierda identifican el cargadero. Las rocas a pie de agua siguen siendo aproximadas. El agua y el viento están congelados en el mismo instante en las tres comparaciones. Las [medidas y los cuatro vuelos](medidas.md) explican la incertidumbre sobre las dimensiones.

### Una rama sobre el hormigón

| Foto aérea de 2023 | Primer montaje | Después de despejar las vigas |
| --- | --- | --- |
| [![Claros junto a los travesaños y copas al este, en la ortofoto PNOA](cerca.jpg)](cerca.jpg) | [![Un panel de hojas corta el extremo de tierra](vuelo-antes.jpg)](vuelo-antes.jpg) | [![Largueros y abertura central despejados](vuelo.jpg)](vuelo.jpg) |

*Ortofoto PNOA, cartografía cedida por © Instituto de Estudos do Territorio, Xunta de Galicia. [Servicio, coordenadas y créditos](medidas.md#cartografía-y-atribución). Hay follaje sobre el lado oriental en la fotografía. La vegetación que se ve de canto se corrigió después, en la 0.48.0.*

Los árboles giran para ofrecer su perfil a la cámara. Con la cubierta del cargadero ya montada, uno de los pinos atravesaba el tablero al pasar por encima. Medimos el círculo que recorre cada copa en un giro completo. Dos grupos de árboles pasaron a la ladera, fuera del apoyo y del muro. Dos matas bajas junto a las patas perdieron anchura. De los 6.429 grupos de este sector, los otros 6.425 conservaron su posición y tamaño. Son grupos simulados.

[Una prueba de las dos mallas](../../../tests/rande-aleman.test.mjs) compara el cilindro de cada copa con las cajas de cada triángulo del cargadero. Reproduce los cuatro cruces originales y usa otras cinco muestras de control. El ajuste se hace una vez, tras el reparto de vegetación.

### Las copas desde el aire

| Con el plano siempre vertical | Con la copa inclinada hacia la cámara |
| --- | --- |
| [![Árboles de canto, como cuchillas, a los lados del cargadero](vuelo.jpg)](vuelo.jpg) | [![Las mismas copas con su follaje visible desde arriba](vuelo-copas.jpg)](vuelo-copas.jpg) |

Cada árbol es un plano que gira sobre el tronco para mirar a la cámara. En picado quedaba de canto. Ahora, cuando la cámara lo mira desde más de 20° de altura, se recuesta sobre el centro de la copa, hasta 55°. Cada grupo guarda la altura de ese centro y su proporción para hacer la cuenta en la tarjeta gráfica. Las vigas del cargadero siguen despejadas. Desde el agua nada cambia: en la toma `aleman-entrada`, entre antes y después solo 20 píxeles de 691.200 cambian de forma apreciable. [La vista oblicua a 95 m](copas-oblicua.jpg).

Solo afecta a las Rías Baixas. La arboleda de San Martiño y los mapas del Mediterráneo conservan el plano vertical.

```sh
COTO=1 CIMIENTOS=1 ALEMAN=1 COPAS=1 CALIDAD=2 SIZE=960x720 ASENTAR=56 PINTADAS=4 WEBGPU=0 \
  node scripts/qa/rande-referencias.mjs /tmp/copas aleman-vuelo copas-oblicua aleman-entrada
```

### De vuelta a la ría

| Atardecer · WebGL 2 | Atardecer · WebGPU |
| --- | --- |
| [![El sol bajo deja el hueco en sombra y recorta los pinos en WebGL 2](tarde.jpg)](tarde.jpg) | [![La misma ladera y la silueta del cargadero en WebGPU](tarde-gpu.jpg)](tarde-gpu.jpg) |

[La vista de control desde el centro del vano](desde-pila.jpg) conserva los dos fustes y las defensas de Redondela. La diferencia se aprecia mejor navegando hacia San Simón y mirando a estribor.

### Repetir las tomas

Con Node 24 y Chromium, tras instalar las dependencias, ejecuta desde la raíz lo siguiente. Para la segunda serie usa `WEBGPU=1` y otra carpeta.

```sh
COTO=1 CIMIENTOS=1 ALEMAN=1 CALIDAD=2 SIZE=960x720 ASENTAR=56 PINTADAS=4 WEBGPU=0 \
  node scripts/qa/rande-referencias.mjs /tmp/aleman-mar \
  aleman-costado aleman-entrada aleman-bote aleman-vuelo aleman-tarde bajo
```

Los [cinco ojos de cámara](../../../scripts/qa/rande-aleman-vistas.mjs) se reproducen sobre `0b8e4244` con `RANDE_ROOT` apuntando al árbol anterior. La primera estructura corresponde a `ba6ddec2`. Tras el ajuste de las copas, la serie WebGL 2 se tomó justo antes de guardar el cambio en `851f54fe`. La serie WebGPU se tomó en ese commit. Se revisaron los dos juegos de seis imágenes y las tres vistas iniciales desde el agua. La estructura añade una malla visible de 2.036 triángulos de cerca o 408 de lejos. El resto de las celdas de costa puede terminar de cargar en distinto orden.
