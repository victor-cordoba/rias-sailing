# Cómo toma la rueda el patrón de El Kraken

Rama `codex/bajo-rande`. Oceanis 34.1, 97 m antes de pasar bajo el puente de Rande. Rumbo 095°, viento de 12 nudos, escora de unos 8,7° y luz de tarde. Se fija el reloj de la escena en 27 s para aislar la maniobra. Al mover la rueda, una mano carga el aro mientras la otra afloja las yemas, recorre el cuero y vuelve a cerrarse.

[![El agarre de un patrón con ropa de agua](../../pruebas/bajo-rande/fotos/patron-rueda.jpg)](https://commons.wikimedia.org/?curid=105000140)

*[Gegenan bei Schietwetter](https://commons.wikimedia.org/?curid=105000140)*, de Sadarama, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Skagerrak, 7 de mayo de 2021. Velero sin identificar. La foto orienta la posición de la muñeca y la ropa de agua. La [revisión de la consola](../rande-consola/) recoge la referencia específica del Oceanis.

## Del puño rígido al contacto

La rueda atravesaba las falanges. La cara interior de algunos puños casi alcanzaba el eje del tubo. Al sujetar la rueda ahora, los dedos de cada personaje se doblan sobre el cuero de 28 mm. La lente de control está a unos 27 cm de la empuñadura, con un campo vertical de 34°. Cada par conserva el centro del aro, el ángulo del mando y la distancia de la cámara.

| Arcilla, antes a la izquierda y después a la derecha |
| --- |
| ![El Capitán y Gabi sobre el aro, con la misma iluminación neutra](arcilla.webp) |

| Juego en WebGL 2, antes a la izquierda y después a la derecha |
| --- |
| ![Capitán en el puesto de estribor y en el de babor, y Gabi en estribor](contacto.webp) |

Se utiliza la malla del tripulante con sus huesos y mapas originales. La mano encuentra el centro y la tangente del aro en la postura de cada esqueleto. El cambio de apoyo sigue la posición de la rueda, también al invertir el sentido o al mover el control táctil. Durante la virada se separa primero el pulgar, se levanta la palma y se lleva el brazo a la cadera sin atravesar el volante de camino al otro puesto.

## Movimiento y mirada

![Apoyo, retorno de la mano, cierre y salida de la rueda](relevo.webp)

Planos del juego en WebGPU. De izquierda a derecha y de arriba abajo, rueda centrada, giro de 0,32 rad, cierre tras 0,55 rad y salida del puesto de estribor. Son posiciones de control reproducibles, sin interpolación de imágenes.

El patrón flexiona las rodillas 3,5 cm para mirar a proa y hasta 5,5 cm adicionales cuando necesita alcanzar la parte baja del aro. La cabeza acompaña el descenso, la mitad del desplazamiento lateral del cuello y tres décimas de su avance. Al mirar al suelo por la banda con la altura máxima, los ojos se apartan otros 3,75 cm del hombro.

![La manga de Nemo con la rueda al tope, durante la prueba y tras corregir el codo](manga.webp)

El antebrazo de Nemo se retorcía cuando la muñeca cruzaba la línea de un codo casi extendido. Ahora el codo del brazo que gobierna apunta hacia popa, un poco hacia fuera y abajo, en los ejes del pecho. Esta pareja en arcilla muestra el fallo intermedio y la corrección a 390 × 844, con ojos a 1,76 m, giro de 90° e inclinación adicional de −47,56°.

## Qué se midió

- La prueba proyecta los vértices de los dedos deformados por los huesos contra dos aros de 435 mm de radio y cuero de 14 mm de radio. Se mide la distancia al aro ideal más próximo. Quedan fuera los radios, el marcador y las posibles intersecciones entre vértices.
- Con los puños originales en el puesto de estribor, los puntos más profundos penetraban entre 12,73 y 13,76 mm según el tripulante. En las dos ruedas, nueve posiciones de giro y ambas cámaras, el máximo por persona baja a entre 0,35 y 0,73 mm. En los dedos cerrados, la yema o el segmento más próximo de cada dedo queda a 0,66 mm o menos de la superficie.
- En dos cambios de puesto de 144 pasos a 60 Hz, la penetración máxima muestreada fue de 1,16 mm. La velocidad de muñeca llegó a 3,32 m/s y su rotación entre pasos fue menor de 0,058 rad. Al barrer los 201 valores del mando, el mayor giro del brazo entre dos posiciones vecinas fue de 16,24°. En la revisión intermedia se alcanzaron 178°.
- Se proyectó el borde del cuello en 35.640 configuraciones. Seis tripulantes humanos, dos ruedas, once giros del mando, tres alturas, tres formatos, seis direcciones y cinco inclinaciones. Tras corregir la mirada lateral, el borde queda fuera de las 35.640 vistas. La comprobación estática anterior de la [ropa](../rande-mirada/) se mantiene.
- En J/80, ILCA, Oceanis sin ajuste y gesto del tráiler, las 24 componentes de posición de las muñecas coinciden con `4d2e43b1` dentro de 0,01 mm. El gesto devuelve los datos de los dedos antes de reanudar el giro. Gaspar mantiene su animación propia.
- Se pide el archivo de dedos existente de 142.416 bytes para el tripulante que gobierna. La postura estable evita subir posiciones y normales de nuevo. Durante el cambio de agarre, los rangos de ambos atributos suman 61.984 bytes o 96.720 bytes según la malla. En el plano de apoyo de estribor se registraron 102 dibujos y 69 texturas en WebGL 2 antes y después.

Queda por mejorar el borde texturado de la manga y el detalle de piel y uñas en macro. Chromium y SwiftShader permiten comprobar la imagen y la geometría. Falta medir el coste y probar el gesto táctil en hardware Apple.

## Reproducir

Se compara `4d2e43b1` con la geometría y el juego de `e6bc05f3` más los cambios del agarre de `1b9d8415`. Para reproducir la comparación con el mismo guion, `MANOS_ROOT` acepta la ruta a otro árbol con sus dependencias y su directorio `public`.

```sh
salida=$(mktemp -d)
node --experimental-strip-types --test tests/crew-wheel-hands.test.mjs tests/bajo-rande-ojos*.test.mjs
tomas="apoyo babor gabi recoge cierra sale entra ojos maniobra trailer vuelta"
node scripts/qa/rande-manos.mjs "$salida/arcilla" arcilla $tomas
node scripts/qa/rande-manos.mjs "$salida/gl" juego $tomas
WEBGPU=1 node scripts/qa/rande-manos.mjs "$salida/gpu" juego $tomas
OJOS=1.76 SIZE=390x844 node scripts/qa/rande-manos.mjs "$salida/manga" arcilla alCostado gabiCostado infiestaCostado
```

## El espacio entre el cuero y los radios

| Mano en un volante real | Puesto de estribor en el juego |
| --- | --- |
| [![El patrón sujeta el aro por encima del radio](../../pruebas/bajo-rande/fotos/patron-rueda.jpg)](https://commons.wikimedia.org/?curid=105000140) | ![Ciclo desde la mano apoyada hasta soltar el volante](relevo.webp) |

*[Sadarama, Gegenan bei Schietwetter](https://commons.wikimedia.org/?curid=105000140), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). La imagen del juego corresponde al ensayo de movimiento previo al ajuste de las horquillas.*

Un dedo puede descansar en el cuero y atravesar el carbono por el otro lado. Con la rueda centrada, los dos índices del Capitán se metían 1,18 y 1,23 mm en el radio. Al girar, un punto del dedo medio del Grumete Patoso llegó a entrar 8,59 mm. La bifurcación termina ahora en una pletina de 2,7 mm que se une al aro hacia popa, en el hueco entre los dedos curvados y el pulgar. Las medidas del remate son un ajuste del modelo. La foto de navegación permite contrastar el gesto pero no da el espesor de esa pieza.

En estribor, al recorrer el mando de −100 a 100 por enteros, el cálculo de intersecciones encontró las siguientes posiciones con al menos un triángulo de piel cortado por el carbono.

| Patrón | Antes de ajustar la horquilla | Tras el ajuste |
| --- | ---: | ---: |
| Capitán | 43 | 0 |
| Gabi | 61 | 0 |
| Infiesta | 63 | 0 |
| Grumete Patoso | 63 | 0 |
| Pirata | 63 | 0 |
| Nemo | 10 | 0 |

El [ensayo automático](../../../tests/oceanis-radios.test.mjs) carga los dedos articulados y prueba cada cara de las horquillas por sus dos lados. El control rápido recorre cinco posiciones en las dos ruedas. Con `BARRIDO_RADIOS=1` comprobamos 2.412 combinaciones en babor y estribor sin cruces. Los 48 vértices de las puntas siguen dentro del cuero en cada volante, con un margen medido entre 4,9 y 7,6 mm. Cada lote conserva sus 1.080 triángulos. El fotograma estático y el [rodaje con el mando centrado](../rande-video/abrigo/) solo comprueban una postura.

```sh
BARRIDO_RADIOS=1 node --test tests/oceanis-radios.test.mjs
```

### Por el lado de dentro

[![Antes a la izquierda y ahora a la derecha. Arriba, agarre del Capitán. Abajo, el dedo corazón de Patoso cuando cierra la mano sobre el radio horizontal](horquillas.jpg)](horquillas.jpg)

Al girar la rueda un 22 % de su recorrido hacia un lado, el corazón de Patoso se hundía en la horquilla. La rama de carbono se estrecha y se retira un poco hacia la consola al acercarse al aro. Fíjate en la luz que queda entre el dedo y la horquilla en la fila inferior. La mano y la cámara conservan la misma posición. El gris ayuda a ver el contacto sin que interfieran los reflejos.

Para repetir las vistas con la geometría anterior, prepara una copia de `7718cb44` con las dependencias instaladas y apunta `MANOS_ROOT` a esa carpeta. Para la segunda columna basta con la rama que contiene `031274ae` y esta prueba.

```sh
node scripts/qa/rande-manos.mjs /tmp/mirada arcilla radioCapitan radioBabor radioPatoso radioIzquierda
```
