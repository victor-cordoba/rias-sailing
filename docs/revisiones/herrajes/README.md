# El puesto de maniobra

Estudios de las mallas de Three.js en la rama de desarrollo. La referencia anterior es `2a72ab1`. Se proyectaron por software con dos muestras por eje y los mismos encuadres en cada par. Se usaron las posiciones, normales, UV y materiales del modelo. La luz, el reflejo y la teca del suelo son aproximaciones para inspeccionar las piezas. No son capturas del navegador. Estas vistas no permiten juzgar la tasa de fotogramas, el filtrado de texturas en movimiento ni las sombras finales.

## J/80 · escota de babor

| Antes | En la rama |
| --- | --- |
| ![Centro plano y brazo sin remate](winche-base.png) | ![Ocho puntas, brazo, tornillería y funda de la escota](winche.png) |

La primera revisión descubrió un extremo cortado a escuadra en el brazo. La pieza final tiene cantos redondeados, dos tornillos y un soporte que baja hasta el pedestal. La escota mantiene su paso físico al cambiar de la parte móvil a las vueltas del tambor. El tinte del hilo claro es independiente del relieve. Los dos cabos conservan los colores de babor y estribor.

## Oceanis · escota de estribor

![Escota azul y soporte sobre la base del winche](oceanis.png)

En los dos barcos se ha comprobado con rayos el alojamiento de la manivela a ocho ángulos, las caras entre puntas y el fondo a 11,5 mm del borde. Esta cota pertenece al modelo. Falta contrastar las medidas del herraje de referencia en cada embarcación.

## J/80 · caña

![Caña anterior con resaltes longitudinales](cana-base.png)

![Caña con láminas integradas en la sección curva](cana.png)

La madera, el agarre y la mano parten de una curva común. Las láminas pierden contraste a distancia. El barniz queda limitado al fuste. La empuñadura de goma, los pernos y la pala conservan sus materiales.

## Qué se comprobó

| Modelo | Mallas antes y después | Triángulos antes | Triángulos después |
| --- | ---: | ---: | ---: |
| J/80 | 20 | 85 052 | 87 252 |
| Oceanis | 14 | 105 316 | 108 268 |
| ILCA | 10 | 33 608 | 33 608 |

Recuento de las mallas del barco del jugador, con instancias y sin tripulación ni escenario. No equivale a llamadas de dibujo medidas por el controlador. El generador de nodos de Three.js r180 produjo GLSL y WGSL para los materiales del aparejo con luz solar y hemisférica. Falta la compilación del controlador, la inspección en navegador y el contraste con fotos tomadas a bordo.

Para reproducir las cámaras del juego con Vite en el puerto 5173, ejecutar `node scripts/closeups.mjs winche gobierno` y repetir con `WEBGPU=1`. En la aplicación, usar la vista de detalle del winche, girar alrededor de la escota y cambiar a la vista de gobierno. Comprobar el reflejo de las dos velas al cambiar de banda y la ausencia de reflejos del foque en el ILCA. Se aproxima cada vela por el triángulo de sus puños. El reflejo no reproduce la curvatura completa del paño.
