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

## Lo que toca la mano

[![Aro antes y después de mojar los dos puntos de apoyo. La goma se oscurece en el borde y el acero refleja el cielo](aro-lluvia.png)](aro-lluvia.png)

*Izquierda, el volante anterior con la consola mojada. Derecha, la misma lluvia sobre la goma y el acero en [fe7ed290](https://github.com/victor-cordoba/rias-sailing/commit/fe7ed290). Recortes a tamaño de píxel de dos dibujos WebGPU. Fíjate en la luz de las varillas y junto al casquillo inferior.*

| Aro, pasamanos y teclas secos | Los mismos materiales mojados |
| --- | --- |
| [![La visera protege el cuadro](agarre-general.webp)](agarre-general.webp) | [![Las caras de las teclas y los apoyos del aro reflejan la luz](agarre-lluvia.webp)](agarre-lluvia.webp) |

El [acabado de los herrajes](../../../../src/launch-finish-fittings.ts) comparte la cantidad de agua de la consola. El roce diario pule dos zonas del aro y las caras altas de la goma de las teclas. Al virar, estos brillos giran con el volante. La peana, el pasamanos y la visera llevan una máscara de cuatro bytes por vértice. La pantalla conserva sus coordenadas de textura y la luz de las cifras.

[![El piloto sostiene el aro girado hacia estribor, con el sol a babor](acero-virada.jpg)](acero-virada.jpg)

*Virada real del simulador con dos contactos táctiles en Chromium. El centro de la rueda y el de la zona táctil se mantienen en la columna 597 a 1194 × 834. El volante gira 23,98°. Con la palanca en 34,4 y el tope en 30 nudos, el barco empieza a acelerar hacia los 8 solicitados. En la foto lleva 3 nudos y rumbo 294°.*

La prueba de taller conserva los 132.413 triángulos y las 51 llamadas de dibujo de la toma general, 48 en el detalle, en WebGL 2 y WebGPU. La máscara ocupa 48.796 bytes en el modelo de la prueba. En [esta primera versión](https://github.com/victor-cordoba/rias-sailing/commit/fe7ed290) no se generaba ninguna textura adicional. Queda por medir el coste en un iPad real.

## Al alcance del pulgar

En la cara interior del aro se distingue una línea fina de hilo. Sigue la curvatura de la rueda. El desgaste se concentra donde suelen descansar las manos.

| Detalle real en Interboot | Giro de A Voadora en WebGL 2 |
| --- | --- |
| [![Costura en la cara interna del aro y doble radio de acero junto al buje](pespunte-interboot.webp)](pespunte-interboot.webp) | [![Las dos varillas giran junto con las puntadas y las zonas de agarre](pespunte-virada.webp)](pespunte-virada.webp) |

*Fotografía de [MB-one](https://commons.wikimedia.org/?curid=139942975), 22 de septiembre de 2023. Recorte y conversión a WebP bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Los radios reales tienen abrazaderas y reflejos más marcados. El juego conserva la construcción de su propia rueda.*

La [primera prueba](pespunte-prueba.webp) dejaba una hilera naranja demasiado llamativa. Afiné el hilo y lo oscurecí. En el detalle se ve un surco entre las dos hileras de perforaciones. Con la lluvia, la luz se concentra en las zonas que más se pulen.

| Liso · WebGPU | Seco · WebGPU | Mojado · WebGL 2 |
| --- | --- | --- |
| [![Goma lisa sin la junta](pespunte-liso.webp)](pespunte-liso.webp) | [![Hilo tostado y superficie granulada](pespunte-seco.webp)](pespunte-seco.webp) | [![Brillo del aro y gotas sobre el salpicadero](pespunte-mojado.webp)](pespunte-mojado.webp) |

El [revestimiento](../../../../src/launch-finish-grip.ts) genera el grano, la rugosidad y el hilo a partir de las medidas de la rueda de A Voadora. En la circunferencia de la junta hay 120 puntadas separadas unos 7,3 mm. Es una estimación visual. La foto solo sirvió de referencia. Un mapa de 128 × 128 píxeles con sus versiones reducidas ocupa 87.380 bytes. Las coordenadas añaden 8.208 bytes. Se mantiene una malla de 2.576 triángulos para el volante.

En [`286fb760`](https://github.com/victor-cordoba/rias-sailing/commit/286fb760), repetí el plano general, la lluvia y tres detalles por motor. El plano general sigue en 132.413 triángulos y 51 dibujos. Los tres detalles dan 130.129 y 48 con los ojos a 1,653 m y un campo vertical de 21°. La cámara no se desplaza al llevar la rueda hasta su tope de 0,42 radianes.

## Por qué desaparecía el acero

Al rodar en WebGL 2 con Mesa se veía el pespunte pero el centro del volante quedaba negro. Separamos la rueda del oleaje y repetimos el plano con la misma iluminación. El aro recorre la textura y cada tubo utiliza una coordenada fija. En esa combinación, el filtro anisotrópico a 2 daba negro. Dejamos la interpolación trilineal y los niveles de detalle con anisotropía 1.

| Antes, en Mesa | Mismo plano con el filtro corregido |
| --- | --- |
| [![El buje y los tubos no reflejan luz](acero-negro.webp)](acero-negro.webp) | [![Se distinguen el acero y la cabeza de los tornillos](acero-mesa.webp)](acero-mesa.webp) |

En [`d6647e51`](https://github.com/victor-cordoba/rias-sailing/commit/d6647e51) repetimos la prueba con la versión anterior del aro y verificamos que la alarma saltaba con los dos radios negros. El [control de imagen](../../../../scripts/qa/voadora-finish.mjs) mide la luma de dos recortes en la captura de 1056 × 704, antes de pasarla a WebP. En cada zona la media tiene que superar 70 sobre 255 y menos del 5 % puede tener los tres canales por debajo de 4. Son umbrales de esta toma, a plena luz.

| Chromium por software | Seco, arriba y abajo | Con lluvia, arriba y abajo |
| --- | --- | --- |
| WebGL 2 · Mesa antes | 2,78 y 29,55 | Sin medir |
| WebGL 2 · Mesa | 116,49 y 124,91 | 116,10 y 123,45 |
| WebGL 2 · SwiftShader | 116,67 y 125,13 | 116,28 y 123,66 |
| WebGPU · SwiftShader | 116,66 y 125,13 | 116,27 y 123,66 |

## De la mesa de pruebas a la ría

| Rueda en el centro | Toque sobre el limitador |
| --- | --- |
| [![El tope de 70 nudos se lee encima de la palanca](patron-aro.webp)](patron-aro.webp) | [![Paseo, A fondo y Volando sin tapar el horizonte](patron-palanca.webp)](patron-palanca.webp) |

Dos fotogramas de la misma partida, separados un segundo. En el navegador táctil de prueba, de 1194 × 834, el eje del gesto sigue a 597 píxeles del borde izquierdo. Queda la comprobación sobre iPad.

## Repetición

El [guion de taller](../../../../scripts/qa/voadora-finish.mjs) dibuja la consola antes de recibir la sombra de contacto y espera su llegada. Se probaron cinco tomas en cada motor a 1056 × 704 en Chromium por software. [Detalle mojado en WebGPU](menisco-gpu-canto-lluvia.webp). La disponibilidad de los controles se comprueba [en la partida](../), por separado.

```sh
node --experimental-strip-types --test tests/voadora-finish*.test.mjs
WEBGPU=1 BASE=fe7ed290 node scripts/qa/voadora-finish.mjs /tmp/liso aro aro-lluvia
WEBGPU=1 node scripts/qa/voadora-finish.mjs /tmp/grano-gpu general lluvia aro aro-lluvia aro-giro
WEBGPU=0 node scripts/qa/voadora-finish.mjs /tmp/grano-gl general lluvia aro aro-lluvia aro-giro
node --experimental-strip-types scripts/qa/voadora-contact.mjs --vista /tmp/sombra.png
BASE=f727909a node scripts/qa/voadora-finish.mjs /tmp/antes general canto
WEBGPU=0 node scripts/qa/voadora-finish.mjs /tmp/despues-gl
WEBGPU=1 node scripts/qa/voadora-finish.mjs /tmp/despues-gpu
```

Para el control negativo en Mesa, `WEBGPU=0 BASE=adfe71ad node scripts/qa/voadora-finish.mjs /tmp/fallo aro` debe guardar `aro.png` y parar con «Radio de acero sin luz». Usa un Chromium configurado para Mesa a través de `CHROME_PATH`.

El guion `voadora-contact.mjs` contrasta el mapa existente con Blender 4.3, NumPy y Pillow. Añade `--hornear` para regenerarlo. Las imágenes de material representan [`a232c0e6`](https://github.com/victor-cordoba/rias-sailing/commit/a232c0e6). [Procedencia de la geometría y las texturas](../../../../ASSETS.md#gelcoat-de-a-voadora--1-1-2027).
