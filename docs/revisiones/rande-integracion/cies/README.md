# Por qué cambiaba el agua junto a Rodas

[![El perfil de la playa de Rodas y la roca en contacto con el agua](../../../pruebas/bajo-rande/fotos/rodas.jpg)](https://commons.wikimedia.org/?curid=48695675)

*Foto de Iago Casabiell González, [Illas Cíes 16VIII2013 01](https://commons.wikimedia.org/?curid=48695675), 2013. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Sirve de referencia para el color local. La prueba del juego está tomada desde el cantil con prismáticos.*

## Quince píxeles que se movían

La travesía en `60889536` encontró 15 píxeles diferentes al ocultar los lotes que quedaban detrás de la costa. Al repetir dos veces la misma vista, incluso con la misma selección de terreno, algunos píxeles volvían a cambiar. La diferencia máxima en los controles era de un nivel por canal de color.

[![Detalle de la línea de agua junto al dique con los dos métodos de filtrado](detalle.png)](detalle.png)

*WebGL 2. La ventana de 180 × 96 píxeles comienza en (75, 277). Se amplía cuatro veces sin suavizado ni realce del contraste. La imagen compara los dos filtros. La variación entre repeticiones se mide en los datos de abajo.*

Los rayos de los 50 puntos investigados tocaban el agua. En cada grupo de cuatro píxeles había agua a uno y otro lado de los 64 m. Allí el mar deja de repetir una textura cada 1,37 m y pasa a repetirla cada 233 m. En el punto (104, 315), dos filas vecinas ven el agua a 63,525 y 64,532 m. La gráfica interpretaba el salto entre dos mapas como una variación enorme de la misma textura.

El [filtro de la superficie](https://github.com/victor-cordoba/rias-sailing/commit/3140ccfc) calcula la variación dentro de cada escala antes de elegir qué muestra leer. El [control de coste](../../../../tests/sea-glint.test.mjs) exige las mismas cuatro lecturas para el oleaje. En Ahorro se mantiene el camino anterior porque solo hace falta una escala en ese punto.

| WebGL 2 | WebGPU |
| --- | --- |
| [![Dique con la franja de espuma y las olas al pie de la pared](webgl.jpg)](webgl.jpg) | [![Mismo encuadre del dique con WebGPU](webgpu.jpg)](webgpu.jpg) |
| [Ocho pares y contadores de dibujo](webgl.json) | [Ocho pares y contadores de dibujo](webgpu.json) |

En cada motor, las dos imágenes de cada par coinciden en sus 518.400 píxeles RGB. El canal rojo abarca de 206 a 217 niveles según la vista. El caso de la foto pasa de unas 670.000 caras y 110 llamadas a 489.000 caras y 82 llamadas. El margen de diferencia admitido sigue en cero. Las dos fotos de la tabla están comprimidas para GitHub. El ensayo usa lecturas sin pérdidas y compara **dentro de cada motor**.

## Repetir el ensayo

El [guion de cámara](../../../../scripts/qa/oclusion-cies.mjs) usa el mismo campo vertical de 18,068° y la misma costa que la [travesía](../../../../scripts/voyage.mjs). A dibuja los lotes completos y B descarta los ocultos. Tras los cuatro encuadres A/B, repite el dique en el orden A/A, A/B, B/B y B/A.

| Desde | Hacia | Rumbo | Marea | Ojo en el mundo |
| --- | --- | ---: | ---: | ---: |
| Cantil, oeste del lago | Cantil do Lago | 73,32° | 0 y 1,20 m | 1,89 y 3,09 m |
| Cantil, oeste del lago | Dique do Lago | 61,78° | 0 m | 1,89 m |
| Lago dos Nenos, oeste | Dique do Lago | 107,36° | 0 m | 2,05 m |

Con Vite en el puerto 5191 y Chromium disponible en `CHROME_PATH` se guardan las imágenes, comparaciones y programas gráficos de la prueba.

```sh
RIA_DEV_PORT=5191 WEBGPU=0 node scripts/qa/oclusion-cies.mjs /tmp/cies-gl
RIA_DEV_PORT=5191 WEBGPU=1 node scripts/qa/oclusion-cies.mjs /tmp/cies-gpu
```

[![El mar desde la aleta del J/80 antes de completarse la carga del tripulante](amura.jpg)](amura.jpg)

*Fotograma de control del agua. En este primer dibujo aún falta el tripulante y WebGPU avisó de una llamada con cero índices. Las mediciones se hicieron en Chromium con SwiftShader. El ensayo descarta las lecturas negras. Con WebGPU hubo que guardar el PNG antes de presentar el fotograma para evitar una copia vacía al lienzo 2D.*
