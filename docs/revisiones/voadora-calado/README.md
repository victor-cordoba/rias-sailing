# A Voadora · Cómo se apoya la popa

Al soltar la palanca frente al Náutico de Vigo, los dos ejes de estribor de la lancha quedaban al aire al pasar una ola. Se aprecia en los dos puntos blancos bajo las carcasas negras. Ahora los ejes se sumergen y la popa sigue el paso de la ola. Sigue visible el perfil estrecho de las colas del modelo.

| Antes, WebGL 2 | Con el asiento de popa, WebGL 2 |
| --- | --- |
| [![Dos extremos de eje de estribor sobre el agua](antes.webp)](antes.webp) | [![Las cuatro colas atraviesan la superficie](ahora.webp)](ahora.webp) |

Comparación del 1 de enero de 2027 con la versión anterior `5df26c53`, en la rama `codex/voadora-calado`. [La misma toma corregida en WebGPU](webgpu.webp) da las mismas cuatro alturas que WebGL 2.

## Referencia de mar

[![La Terrazul III, con dos motores verticales y los ejes bajo el agua](terrazul.jpg)](https://commons.wikimedia.org/?curid=204373265)

En la semirrígida **Terrazul III**, vista desde la aleta, se ven las tapas y parte de las colas. El agua cubre los ejes. Tiene dos motores y lleva pasajeros. La foto sirve para comparar el encuentro del espejo y los motores con la superficie. Las distancias del ensayo se han medido en el juego.

[Stern view of the whale-watching boat Terrazul III off São Miguel](https://commons.wikimedia.org/?curid=204373265), Norbert Nagel, 24 de mayo de 2026, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Miniatura de Wikimedia Commons de 960 × 640 sin cambios. Solo en esta ficha.

## Qué fallaba

La inercia del J/80 se calcula hasta 3,68 m a popa del centro. En `planeadora.glb`, con el giro que aplica `runabout`, el espejo llega a 3,95 m y los extremos de los ejes quedan a 4,49 m. Sobre agua plana, a 0,6 kn, los ejes se sumergen unos 38 cm. Al pasar la ola, el cabeceo y el balanceo exageraban la elevación de esas últimas secciones. En esa toma la estela propia vale cero. El recorte del agua de la bañera y la espuma de la borda del J/80 ya estaban desactivados.

[El apoyo de popa](../../../src/launch-seat.ts) lee dos alturas del agua a 4,10 m del centro y a 85 cm a cada banda. La media corrige la altura y el cabeceo. La pendiente transversal corrige parte del balanceo. Se filtra la diferencia durante el tiempo de simulación con una constante de 80 ms. La corrección disminuye al planear, desaparece a 24 kn y se desactiva durante los saltos. Se mantienen el modelo, el giro, los golpes, la velocidad, los mandos y Fariña Express.

## Medidas

Salida **Vigo · Náutico**, tarde, rumbo 285°, viento 015° de 12 kn, marea de referencia y cámara de popa a 4,30 m. Fotograma 135 a 60 pasos por segundo, 2,25 s de simulación, 0,578 kn y posición local X 147,91 m, Z −60,56 m. El signo positivo indica que el extremo sale del agua.

| Altura sobre el triángulo de agua | Babor exterior | Babor interior | Estribor interior | Estribor exterior |
| --- | ---: | ---: | ---: | ---: |
| Antes | −10,6 cm | −5,0 cm | +6,0 cm | +19,6 cm |
| Ahora | −34,3 cm | −33,4 cm | −27,1 cm | −17,8 cm |

La ola continua que mueve el casco y la malla de triángulos con que se dibuja el agua difieren unos milímetros. Los valores de las tablas se miden en la malla.

| Ensayo con la malla | Pasos | Algún eje al aire antes | Ahora | Margen mínimo bajo la carcasa |
| --- | ---: | ---: | ---: | ---: |
| Punto muerto, rumbo 285°, viento de 12 kn, pasos 260 a 3600 | 3341 | 402 | 0 | 45,0 cm |
| Parada, rumbo 150°, viento de 24 kn por la aleta, pasos 0 a 1800 | 1801 | 547 | 76 | 5,3 cm |

En el primer ensayo los cuatro ejes emergían juntos en 98 pasos. Ahora su inmersión varía entre 11,6 y 61,8 cm. En el segundo, una ola fuerte todavía puede descubrir una cola. El margen bajo la carcasa se mide en los cuatro centros de motor a 0,78 m de altura local y 4,26 m a popa. Se trata de puntos de control del modelo visual.

## Repetición

```sh
MEDIR_CALADO=1 node --experimental-strip-types --test tests/launch-seat.test.mjs tests/launch.test.mjs tests/seaway.test.mjs
ANTES=1 ROOT="$BASE_ANTERIOR" node scripts/qa/voadora-calado.mjs tmp/antes
node scripts/qa/voadora-calado.mjs tmp/ahora
WEBGPU=1 node scripts/qa/voadora-calado.mjs tmp/ahora
```

`BASE_ANTERIOR` apunta a una copia de `5df26c53` con sus dependencias instaladas. El guion levanta Vite en un puerto libre y usa la escena del juego sin mandos. Avanza la simulación y la respuesta del casco en cada paso. Solo envía al renderizador el encuadre inicial y los instantes solicitados. Guarda la imagen y las cotas en JSON.

Revisé imágenes fijas en Chromium con SwiftShader a 1194 × 834. Ambas tomas WebGL 2 mantienen unas 730 000 caras, 149 llamadas de dibujo y 56 texturas. La prueba de movimiento es numérica. Queda contrastar la experiencia a bordo con Safari y hardware Apple.
