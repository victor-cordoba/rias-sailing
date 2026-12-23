# Velas y línea de agua de la flota

23 de diciembre de 2026 · [Cómo leer las cintas](../../JUGAR.md) · [Modelos de Blender y Vista rápida](../../../art/flota/) · [Estudio de las cubiertas](../../revisiones/j80-blender/)

[![Percebe Salvaje, Fariña, El Kraken y Cat 16 en la ría de Vigo](flota.jpg)](flota.jpg)

## Comparar las velas

[![El mismo J/80 de babor antes y después de ajustar el contraluz, las costuras y el tejido](contraluz.jpg)](contraluz.jpg)

El recorte de la izquierda pertenece al punto de partida de esta revisión, con el acabado de tripulación integrado en `19b1a0f`. A la derecha se ve el aparejo nuevo. Las tomas mantienen encuadre, hora, posición y escora. La primera se hizo con WebGL 2 y la segunda con WebGPU en Chromium por software. Las dos usan los materiales del juego.

El paso de luz por [el tejido](../../../src/sail-material.ts) se calcula según la orientación de cada zona del paño. La doble tela de los refuerzos transmite menos luz. La [textura de normales](../../../src/sailcloth.ts) recoge las costuras, los pliegues de los puños y el relieve de la trama. La anchura física de un píxel de tejido se reduce hacia el puño de driza.

### Dos caras del mismo foque

[Ver el foque en movimiento](foque.mp4) · MP4 de 12,5 segundos a 24 fotogramas por segundo.

En este estudio del J/80 se ha aislado el foque y se ha fijado la apertura de la mayor en 23°. Los dos lados se representan simultáneamente con la misma geometría. La cinta roja queda a sotavento en este bordo. El cambio de viento es deliberado para comprobar la reacción. Se han usado dos cámaras en WebGL 2 para grabar las cintas del juego. Los rótulos pertenecen a la prueba.

| Sin viento | Viento aparente de 48° |
| --- | --- |
| [![Las dos cintas cuelgan](foque-000.jpg)](foque-000.jpg) | [![Las dos cintas fluyen hacia popa](foque-055.jpg)](foque-055.jpg) |
| **82° con la escota demasiado cazada** | **17° con la escota demasiado suelta** |
| [![Se levanta la cinta roja de sotavento](foque-110.jpg)](foque-110.jpg) | [![Se levanta la cinta verde de barlovento](foque-213.jpg)](foque-213.jpg) |

El [cálculo de los paños](../../../src/sail-membrane.ts) tiene en cuenta el viento aparente, la tensión estimada y el corte de cada vela. Mantiene sujetos los tres puños y permite curvatura en el pujamen del foque. Las constantes son estimaciones del juego. La presión se resuelve de forma cuasiestática y las velocidades siguen las polares existentes.

Cada [cinta](../../../src/telltales.ts) nace sobre un triángulo de la vela ya deformada. La señal de trimado usa el viento aparente, la apertura y la banda. Los tres pares comparten el criterio de ajuste. La simulación no resuelve por separado la capa límite a cada altura del grátil.

## Comparar las dos bandas

Las ocho imágenes se tomaron con WebGPU en Chromium. Se han fijado el rumbo en 205°, el viento del 267° a 14 kn y la apertura de la mayor en 24°. El reloj del juego marca 2,4 s. Son poses de control para repetir el encuadre en calidad equilibrada. Las velocidades y la escora están fijadas para cada toma.

| Modelo | Velocidad y escora | Vistas | Fíjate en |
| --- | --- | --- | --- |
| J/80 · Percebe Salvaje | 6,3 kn · 13° | [Babor](j80-traves.jpg) · [Estribor](j80-orza.jpg) | Las costuras en diagonal y la franja bajo la regala |
| ILCA 7 · Fariña | 4,2 kn · 13° | [Babor](ilca-traves.jpg) · [Estribor](ilca-orza.jpg) | La sombra que sigue la carena sin entrar en la bañera |
| Oceanis 34.1 · El Kraken | 6,3 kn · 13° | [Babor](oceanis-traves.jpg) · [Estribor](oceanis-orza.jpg) | La línea roja del costado y los dos portillos oscuros |
| Cat 16 | 10 kn · 9° | [Babor](cat16-traves.jpg) · [Estribor](cat16-orza.jpg) | El agua libre entre patines y la mayor de sables largos |

El [reflejo](../../../src/hull-reflection.ts) de calidad equilibrada aproxima el costado con las secciones del casco. La sombra de contacto sigue la superficie de cada ola y el patín alto pierde contacto al levantarse. El modo cinematográfico conserva su cámara de reflexión. Este cambio afecta al aspecto del agua y mantiene el cálculo de flotación.

## Repetir la revisión

Con el servidor de desarrollo en 5173, el ejecutable de Chrome en `CHROME_PATH` y las dependencias instaladas, ejecuta los comandos desde la raíz del repositorio.

```sh
node scripts/closeups.mjs traves orza
WEBGPU=1 node scripts/closeups.mjs traves orza
node scripts/blender/marks.mjs art/j80/build/velas
node --test tests/sail-trim.test.mjs tests/guards.test.mjs tests/hull-reflection.test.mjs
```

El programa `marks.mjs` aísla una cara del paño en luz neutra. Para reproducir el cambio del vídeo, deja el barco parado, con proa al norte y botavara a −23°. Eleva el viento de 0 a 14 kn desde 48°. Rola a 82°, vuelve a 48°, pasa a 17° y recupera los 48°.

## En la compilación del juego

En la [vista de tableta](tableta.png) de la compilación local `8d4cc51be313` se ve el J/80 desde la aleta. Se comprobaron el cambio de cámara, la inspección del barco, el viento, la caña, la escota, la pausa, el reinicio y la selección de Gaspar. Los botones de patrón, prismáticos, vista y pausa quedaron dentro de la pantalla a 390 × 844, 1194 × 834 y 1440 × 900 píxeles CSS. Se usó Chromium con WebGL 2 por software y densidad reducida.

El ensayo completo `node scripts/fleet.mjs --cat16` agotó los 30 s de espera en la pantalla inicial del Oceanis. Con una espera de hasta 420 s y densidad de 0,48 se repitió por separado el bloque del Cat 16. Al abrir `/?barco=cat16&trapecio=doble&tripulante=nemo` a 20 kn se vieron los dos tripulantes fuera. Se comprobó la sincronización del selector rápido y el de Ajustes al poner un solo tripulante en el trapecio, devolver a los dos a cubierta y repetir la prueba al través.

En las cuatro capturas, el centro del selector responde al toque y su zona de al menos 44 × 44 píxeles CSS queda libre de la caña y la escota.

[393 × 852](trapecio-393.png) · [1194 × 834](trapecio-1194.png) · [1440 × 900](trapecio-1440.png) · [844 × 390](trapecio-844.png)

En la misma salida se cambió del Cat 16 al [Oceanis 34.1 con rueda](oceanis-mando.png) y de ahí al [ILCA 7 con caña](ilca-mando.png). Ambas etiquetas se comprobaron en el mando de gobierno. No se detectaron errores de consola en esta secuencia.

## Los cuatro barcos en Blender

[![Comparación en estudio con cámara ortográfica y los cuatro barcos a escala común](estudio.jpg)](estudio.jpg)

La [escena de comparación](../../../scripts/blender/lineup.py) reúne los cuatro modelos a escala unitaria y apoya los apéndices en el mismo suelo. Cada colección tiene un objeto vacío para mover el barco entero. La imagen se ha generado con Blender 4.3.2, Cycles y Open Image Denoise. Las vistas de navegación de arriba proceden del simulador.

Blender reabrió los cuatro estudios individuales y la escena de conjunto. Se comprobaron las siete claves de forma y los anclajes en las posiciones 0, 0,5 y 1. Las cuatro copias USDZ incluyen color, normales y rugosidad de cada vela. El validador de OpenUSD ejecutó 30 comprobaciones sobre cada archivo. Queda pendiente probar Vista rápida y medir la fluidez y la memoria en Safari de un iPad físico.

En los estudios individuales, [la prueba de Blender](../../../scripts/blender/verify.py) mide cuánto se desplaza el vértice que más se mueve al pasar de una vela llena a *Desventada*. La medida sirve para detectar una clave de forma rota. Se refiere a las dos poses de la malla de 925 vértices y no expresa la profundidad del perfil en navegación.

| Barco | Mayor | Foque | Mapas empaquetados |
| --- | ---: | ---: | ---: |
| Percebe Salvaje | 518 mm | 249 mm | 15 |
| Fariña | 314 mm | — | 9 |
| El Kraken | 751 mm | 418 mm | 13 |
| Cat 16 | 416 mm | 189 mm | 12 |
