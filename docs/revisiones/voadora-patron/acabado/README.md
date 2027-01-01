# Cómo se moja la consola de A Voadora

| En un puesto real | Al dar gas en la ría |
| --- | --- |
| [![Aro de goma, dos varillas por radio y palanca a la derecha en Interboot](../../voadora-mandos/interboot.jpg)](https://commons.wikimedia.org/?curid=139942975) | [![Patrón da gas y gira el volante mientras se ve el rumbo en el instrumento](giro.jpg)](giro.jpg) |

La foto de [MB-one en Interboot](https://commons.wikimedia.org/?curid=139942975), 2023, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), muestra cómo se separan el metal, la goma y el fondo claro. A la derecha, la prueba del mando de [`f9972cab`](https://github.com/victor-cordoba/rias-sailing/commit/f9972cab) en WebGL 2. En **Patrón** el eje del aro permanece en el centro de la pantalla al abrir y cerrar el limitador con el otro dedo.

## Desde el asiento de al lado

Esta cámara de taller se coloca a estribor para que se vea todo el salpicadero. El sol, el rumbo y el encuadre quedan fijos. Al mojar el casco se aprecia mejor qué cambia en la fibra.

| Antes · consola lisa | Ahora · fibra seca |
| --- | --- |
| [![La visera y las dos placas apenas proyectan sombra sobre la fibra](previa-general.webp)](previa-general.webp) | [![Sombra bajo la visera y en la junta de los interruptores](menisco-gl-general.webp)](menisco-gl-general.webp) |
| **Tras 12 segundos de lluvia** | **Tras 180 segundos de secado al sol** |
| [![El agua oscurece el frente y recoge el reflejo de la luz](menisco-gl-lluvia.webp)](menisco-gl-lluvia.webp) | [![Recuperación gradual de la rugosidad de la consola](menisco-gl-seco.webp)](menisco-gl-seco.webp) |

Bajo la visera se ve una sombra corta aunque la luz llegue de frente. [Blender](../../../../scripts/blender/voadora-contact.py) lanza 128 rayos por muestra alrededor de las piezas fijas hasta diez centímetros. La rueda gira y queda fuera del cálculo. El mapa ocupa 11 144 bytes. El encuadre general pasa de 49 a 51 llamadas de dibujo, incluida la sombra, con los mismos 132 413 triángulos.

## A unos centímetros de la fibra

| Borde seco | Las mismas marcas bajo la lluvia |
| --- | --- |
| [![Detalle seco junto a las dos tomas del tablero](menisco-gl-canto.webp)](menisco-gl-canto.webp) | [![Detalle del mismo canto con los bordes de las gotas a contraluz](menisco-gl-canto-lluvia.webp)](menisco-gl-canto-lluvia.webp) |

El [acabado de la consola](../../../../src/launch-finish.ts) combina las irregularidades del poliéster con una segunda capa de brillo. La inclinación de la superficie de cada gota desvía el reflejo. Su borde reparte la luz en función de la orientación de la pieza al sol. En la primera prueba apenas se distinguían las gotas.

El [estado del agua](../../../../src/launch-finish-wet.ts) integra la lluvia, el roción mientras hay contacto con el mar y un pulso al caer de un salto. La velocidad y el sol acortan el secado. La lluvia lava los depósitos de sal. En pausa se detienen los regueros. El dibujo de gotas se repite cada 21 cm. La cantidad de agua es una aproximación común a toda la consola.

## Repetición

El [guion de taller](../../../../scripts/qa/voadora-finish.mjs) dibuja la consola antes de recibir la sombra de contacto y espera su llegada. Se probaron cinco tomas en cada motor a 1056 × 704 en Chromium por software. [Detalle mojado en WebGPU](menisco-gpu-canto-lluvia.webp). La disponibilidad de los controles se comprueba [en la partida](../), por separado.

```sh
node --experimental-strip-types --test tests/voadora-finish.test.mjs
node --experimental-strip-types scripts/qa/voadora-contact.mjs --vista /tmp/sombra.png
BASE=f727909a node scripts/qa/voadora-finish.mjs /tmp/antes general canto
WEBGPU=0 node scripts/qa/voadora-finish.mjs /tmp/despues-gl
WEBGPU=1 node scripts/qa/voadora-finish.mjs /tmp/despues-gpu
```

La segunda orden contrasta el mapa existente con Blender 4.3, NumPy y Pillow. Añade `--hornear` para regenerarlo. Las imágenes de material representan [`a232c0e6`](https://github.com/victor-cordoba/rias-sailing/commit/a232c0e6). [Procedencia de la geometría y las texturas](../../../../ASSETS.md#gelcoat-de-a-voadora--1-1-2027).
