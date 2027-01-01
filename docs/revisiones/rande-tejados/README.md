# Los tejados de Rande desde el agua

[![Fachadas claras bajo los faldones de teja en primer término y el puente detrás](../../pruebas/bajo-rande/fotos/rande-tejados.jpg)](https://commons.wikimedia.org/?curid=93234185)

*Fotografía de [Txo](https://commons.wikimedia.org/?curid=93234185), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Rande en 2020. Desde tierra se ve la variedad de cubiertas, el grosor del alero y el apoyo en los muros. La prueba del juego mira desde el agua hacia la otra orilla.*

**Al levantar la vista desde la rueda se veían filas de tejados en el aire.** En la mitad izquierda de la primera imagen se distingue el reverso negro de los faldones. Al corregir el dibujo reaparece la pendiente entre los árboles y las casas.

| [Antes · 0.41.0](antes.jpg) | [Ahora · misma cámara](ahora.jpg) |
| --- | --- |
| ![Tejados sin fachada sobre la ladera de Redondela](antes.jpg) | ![Ladera despejada y casas apoyadas en la pendiente](ahora.jpg) |

Vista del juego desde el centro del vano hacia Redondela. Ojo a 2,68 m sobre el nivel de referencia, acimut 127,89°, elevación 5,18° y campo vertical 17°. El teleobjetivo permite examinar la orilla que en la toma desde cubierta ocupa solo una franja. Luz de tarde del 5 de septiembre de 2026 a las 18:15 UTC. [Cámara exacta](vistas.json) · [Dirección del paso](../../CINEMATIC_DIRECTION.md).

## Qué ocurría

En [el puerto](../../../src/port.ts), `village()` conserva tres grupos aproximados de viviendas para calcular la silueta que oscurece el mar. En ese modo, `put()` registra la fachada y omite su dibujo. Cada faldón se enviaba directamente a `add()` y se veía sin la vivienda debajo. La corrección aplica la misma condición a las dos vertientes y conserva el sorteo del color para mantener la secuencia de los demás objetos.

La versión de partida dibujaba **160 faldones de 80 casas**. Había 90 y 44 en los dos grupos de la margen de Redondela y 26 en la orilla opuesta. Sus centros quedaban entre 6,36 y 12,67 m sobre el terreno. Los 44 faldones del segundo grupo caían dentro del encuadre. Tras la corrección quedan cero en los tres grupos.

## Qué se conserva

- Las casas visibles vienen de [la tesela 6-2](../../../public/geodata/casas-6-2.bin), con 2821 registros. [El generador](../../../scripts/costa/relieve/casas.py) interpreta las alturas de objetos PNOA de 2009–2010 y los colores de cubierta en la ortofoto de 2023. Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. Más detalle en [GEODATA](../../../GEODATA.md).
- [El relieve](../../../src/terrain.ts) mantiene el recorte de Rande de paso 8 m dentro de la malla de 32 m. [Las viviendas](../../../src/homes.ts) se cargan por celdas de 1024 m. En navegación sin aumento se dibujan completas hasta 3716,8 m del centro de la celda. Más lejos quedan los edificios grandes hasta 6500 m. El defecto ya aparecía con el detalle cercano cargado.
- La comparación en Node de `skyline` y `portObstacles` al construir el puerto dio las mismas listas antes y después, con 4569 entradas de silueta y 27 762 obstáculos. La [prueba geométrica](../../../tests/rande-tejados.test.mjs) detecta los 160 faldones en la versión anterior. También comprueba, en un radio de 250 m alrededor de cada grupo, que las bases de las fachadas generadas sobre el relieve llegan al suelo.

## Repetir la prueba

Capturas del 1 de enero de 2027 en Chromium con WebGL 2 por software. La comparación aísla el cambio de `village()` sobre `08807557` de `codex/bajo-rande`. En ambas capturas se mantuvieron el resto del código y los datos de esa revisión. Las franjas superior de 150 píxeles e inferior de 215 coinciden píxel a píxel, incluidas las bateas y el agua.

Con Vite en el puerto 5197, repetir [la vista del mapa](../../../scripts/mapas/vistas.mjs) en cada revisión y guardar los resultados en carpetas distintas. Indicar el ejecutable en `CHROME_PATH` si hace falta.

```sh
node --test tests/rande-tejados.test.mjs
RIA_DEV_PORT=5197 MAPA=rias SIZE=1120x630 CALIDAD=2 PINTADAS=10 \
  node scripts/mapas/vistas.mjs docs/revisiones/rande-tejados/vistas.json \
  tmp/rande-tejados redondela
```

Quedan por contrastar con fotos desde el mar la densidad de vegetación entre viviendas y el volumen de las fachadas más cercanas. Los alzados y las ventanas son aproximaciones del simulador.
