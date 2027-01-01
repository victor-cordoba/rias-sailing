# A Voadora · Las cuatro colas

En la vista por la aleta se veían cuatro tapas sobre aletas finas y los ejes terminaban en punta. Las nuevas colas se apoyan en el espejo de popa. Bajo cada una gira una hélice de tres palas.

| Antes, con el asiento de popa ya corregido | Ahora, con el mismo asiento y encuadre |
| --- | --- |
| [![Ejes sin palas y aletas estrechas](antes.webp)](antes.webp) | [![Soportes, colas y hélices de A Voadora](ahora.webp)](ahora.webp) |

Banco de inspección fuera del agua, 1 de enero de 2027. La cámara mira desde la aleta de babor con 26° de campo vertical. [La prueba](../../../scripts/qa/voadora-colas.mjs) utiliza el modelo del juego con iluminación de estudio. La comparación entre `51e4311b` y `91b03b25` corresponde a la rama `codex/voadora-colas`.

## Referencias desde popa

[![Tres motores en una lancha en seco](tres-motores.jpg)](https://commons.wikimedia.org/?curid=3911848)

La foto permite comparar el estrechamiento bajo las tapas, los cierres, las juntas, el filete de color, las tomas de agua y la separación de las hélices respecto a las placas. La embarcación de la foto lleva tres motores. Las dimensiones del montaje del juego se han medido en su modelo de cuatro motores.

| Apoyo, pistón y latiguillos | Palas, buje y holgura bajo la placa |
| --- | --- |
| [![Fueraborda visto desde la aleta de estribor](estribo.jpg)](https://commons.wikimedia.org/?curid=186915757) | [![Hélice de tres palas con su tuerca a la vista](helice.jpg)](https://commons.wikimedia.org/?curid=4640983) |

Las tres miniaturas de Wikimedia Commons se conservan sin cambios y solo aparecen en esta ficha.

- [Yamaha Outboard Motors 001](https://commons.wikimedia.org/?curid=3911848), Tennen-Gas, 29 de marzo de 2008, 1280 × 845, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Mercury OptiMax 90 hp outboard](https://commons.wikimedia.org/?curid=186915757), Stug.stug, 12 de noviembre de 2011, 500 × 750, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Aussenborder Schraube 01(RaBoe)](https://commons.wikimedia.org/?curid=4640983), Ra Boe, verano de 2008, 500 × 399, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

Se mantiene intacto el [modelo adaptado de Zodiac](../../../ASSETS.md), de [DenisGLabrecque](https://sketchfab.com/3d-models/zodiac-c95fc3bf29e947bfb9f12a8d68066ccc), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El [nuevo equipo](../../../src/launch-outboards.ts) se monta al cargar A Voadora. Fariña Express sigue usando el modelo compartido sin este montaje.

## Inspección del montaje

| Volumen en gris | Apoyo a estribor |
| --- | --- |
| [![Fundición, placas y holgura](arcilla.webp)](arcilla.webp) | [![Tornillos, latiguillo, pistón y placa](detalle.webp)](detalle.webp) |

En la primera pasada de arcilla sobresalía parte del motor original por la cara de popa. Se midió su fondo a varias alturas y se ajustaron las secciones. La junta intermedia también se entrecortaba al rodear la cola. Ahora sigue los mismos radios y divisiones que la fundición.

La prueba lanza rayos contra el espejo a tres alturas en cada una de las ocho orejas. En los 24 puntos hay contacto. Las carcasas nuevas dejan al menos 29 mm entre motores. Un mapa de 128 × 128 comparte los canales de oclusión, rugosidad y metal. La variación de la pintura es más visible cerca de la línea de agua y en los cantos. La sal y el desgaste son fijos.

## Giro a tres cuartos

[![Arranque de las cuatro hélices en los pasos 0, 4, 8 y 12](giro.webp)](giro.webp)

De izquierda a derecha y de arriba abajo, al poner la palanca al 85 %, las palas arrancan y aceleran. Los cuatro fotogramas corresponden a 0, 67, 133 y 200 ms del reloj de simulación. El casco está sujeto en el banco. A babor las palas giran en sentido antihorario vistas desde popa. A estribor se invierten el giro y el paso para que las dos bandas impulsen el agua hacia popa en avante.

El disco de cada hélice mide 340 mm de diámetro. Su eje queda 180 mm por debajo de la placa antiventilación, con 10 mm libres al pasar la punta de la pala. La tuerca procede del modelo original. La animación limita la velocidad aparente a 16 rad/s para reducir el efecto estroboscópico. Al poner punto muerto pierde giro por inercia. Al pausar conserva la fase. La propulsión, el gobierno y el asiento se siguen calculando como antes.

## Navegación en Vigo

| Asiento corregido, WebGL 2 | Asiento y colas, WebGL 2 |
| --- | --- |
| [![Colas estrechas en la salida del Náutico](../voadora-calado/ahora.webp)](../voadora-calado/ahora.webp) | [![Popa con los ejes sumergidos y las cuatro colas](vigo.webp)](vigo.webp) |

La [prueba del asiento](../voadora-calado/README.md) parte del mismo punto del Náutico. Viento 015° de 12 kn, rumbo 285°, cámara de popa y 135 pasos de 1/60 s. En ese instante la lancha avanza a 0,578 kn. Las hélices quedan bajo la superficie. El banco permite inspeccionarlas por separado.

| Profundidad bajo la superficie | Babor exterior | Babor interior | Estribor interior | Estribor exterior |
| --- | ---: | ---: | ---: | ---: |
| Extremo del eje | 34,3 cm | 33,4 cm | 27,1 cm | 17,8 cm |
| Vértice de hélice más próximo a la superficie | 19,5 cm | 21,3 cm | 10,2 cm | 4,5 cm |

La segunda fila se midió en CPU con la palanca en punto muerto y el mismo paso 135. Se transformaron los 524 vértices de cada hélice por las matrices de instancia, banda y casco. En cada posición se restó la altura del vértice a la del triángulo de agua correspondiente, según [la prueba de calado](../../../tests/launch-seat.test.mjs). El margen mínimo de 4,5 cm corresponde solo a este instante.

En WebGL 2 y WebGPU los extremos de los ejes permanecen a las mismas profundidades en ambos montajes. Las imágenes de WebGPU permiten comparar [el asiento anterior](../voadora-calado/webgpu.webp) y [el mismo fotograma con las colas](vigo-gpu.webp). En la vista completa a 1194 × 834, con la pasada de sombras activa, el contador del juego pasa de unos 730 000 triángulos y 149 llamadas de dibujo a unos 762 000 y 155. En esa toma el contador de texturas pasó de 56 a 57 en WebGL 2 y marcó 56 en las dos capturas de WebGPU.

## Repetición

```bash
node --experimental-strip-types --test tests/launch-outboards.test.mjs tests/launch-seat.test.mjs tests/launch.test.mjs tests/seaway.test.mjs
ROOT="$BASE_ANTERIOR" node scripts/qa/voadora-colas.mjs tmp/antes aleta
for api in 0 1
do
  WEBGPU=$api node scripts/qa/voadora-colas.mjs tmp/colas arcilla aleta detalle popa giro-0 giro-4 giro-8 giro-12
  WEBGPU=$api node scripts/qa/voadora-calado.mjs tmp/agua 135
done
cat tmp/colas/giro-{0,4,8,12}-gl.jpg | ffmpeg -f mjpeg -i pipe:0 -vf 'scale=704:448:flags=lanczos,tile=2x2:padding=4:color=#e6eef2' -frames:v 1 -c:v libwebp -quality 93 tmp/giro.webp
```

`BASE_ANTERIOR` apunta a una copia de `51e4311b` con las dependencias instaladas. El guion de estudio levanta Vite en un puerto libre y carga el mismo modelo que el juego. La serie usa cuatro fotogramas del arranque. Las pruebas comprueban también la marcha atrás, la inercia, la pausa y la igualdad de fase con 30 y 60 actualizaciones por segundo.

En la vista por la aleta se pasa de 44 475 triángulos y 21 llamadas de dibujo a 60 315 y 24. Las cuatro colas comparten una malla y las dos parejas de hélices comparten geometría y material. El mapa nuevo ocupa 64 KiB antes de la subida a la GPU. Pasaron la comprobación de tipos y las 28 pruebas indicadas. Se han inspeccionado capturas y una secuencia de cuatro fotogramas en Chromium con SwiftShader en WebGL 2 y WebGPU. Queda medir la fluidez en Safari y en dispositivos Apple.
