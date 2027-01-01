# A Voadora · Las manos en el volante

Al virar a babor, el radio inferior se desplaza a la derecha y la mano izquierda baja con el aro. Al soltar el mando, las dos manos acompañan la vuelta al centro. La columna y el panel se quedan fijos.

| Antes | Ahora |
| --- | --- |
| [![Puño de babor fuera de la goma y puño derecho dentro](antes.webp)](antes.webp) | [![El Capitán toma el volante por encima de los radios dobles](centro.webp)](centro.webp) |

## La referencia y el barco

| Puesto de gobierno de Interboot | Volante sin piloto, todo a estribor |
| --- | --- |
| [![Goma negra, radios dobles pulidos y núcleo oscuro](../voadora-mandos/interboot.jpg)](../voadora-mandos/interboot.jpg) | [![A Voadora con el aro separado de la consola](volante.webp)](volante.webp) |

El [puesto de Interboot](https://commons.wikimedia.org/?curid=139942975), fotografiado por MB-one en 2023, sirve de referencia para la goma mate, las parejas de varillas y la tapa central. Foto de Wikimedia Commons, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [La Alkyone](https://commons.wikimedia.org/?curid=122501719), foto de Antti Leppänen de 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), muestra la [inclinación de un puesto de gobierno](../voadora-mandos/alkyone.jpg). Las medidas se tomaron en la lancha del juego.

El casco procede de [Zodiac](https://sketchfab.com/3d-models/zodiac-c95fc3bf29e947bfb9f12a8d68066ccc), de DenisGLabrecque, copia de Objaverse, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La [adaptación previa de Rías Sailing](../../../ASSETS.md) duplicó la escala hasta 9,3 m, retiró dos bancos de proa, pasó de dos a cuatro fuerabordas y redujo la malla a 38 400 triángulos.

El volante antiguo compartía malla con los interruptores y los motores. En la copia de A Voadora se apartan sus 672 triángulos al vestir el casco. La nueva pieza gira alrededor del centro medido, en metros de la lancha, X −0,27007, Y 1,46828 y Z 1,23201. El eje apunta hacia popa y sube 25,3°. El radio al centro de la empuñadura mide 154,3 mm. La sección de goma pasa de unos 47 a 32 mm de diámetro. Si la malla deja de coincidir o un triángulo cruza el corte, queda el volante íntegro y fijo. El GLB se mantiene intacto.

## Prueba de giro

[![Arcilla antes y después con el Capitán y el barco nivelado](arcilla.webp)](arcilla.webp)

En la arcilla de la izquierda se ve el desfase de las manos. Al centrarlas por primera vez se tocaban los pulgares. La posición final separa los agarres 53,3° a cada lado de la vertical y deja libres las falanges sobre los dos radios laterales.

[![Virada completa en tres posiciones, de babor al centro y a estribor](recorrido.webp)](recorrido.webp)

Las columnas muestran babor, centro y estribor. Arriba está la versión anterior con WebGL 2, en medio la nueva con WebGL 2 y abajo la nueva con WebGPU. La misma disposición por filas permite revisar de perfil los dos topes.

[![Perfil de babor a la izquierda y perfil de estribor a la derecha](perfiles.webp)](perfiles.webp)

El mando táctil conserva su recorrido de unos 120° por banda. En cubierta las manos disponen de 24° por banda sin necesidad de cambiar de agarre. La rueda sigue la dirección filtrada de los motores, con una constante de tiempo de 0,16 s. La sensibilidad táctil y la física de navegación se conservan.

[![Gabi a la izquierda y Gaspar a la derecha, con WebGL 2 arriba y WebGPU abajo](tripulacion.webp)](tripulacion.webp)

Se articulan las manos de los seis patrones humanos cuando llegan las falanges. Hasta entonces conservan el puño de su archivo. Gabi deja los dedos de la mano derecha más abiertos que el Capitán. Gaspar conserva la postura original de las aletas.

[![Comprobación independiente del puesto original de Fariña Express con WebGL 2 y WebGPU](farina.webp)](farina.webp)

Después de cargar A Voadora, Fariña Express conserva la consola oscura, los tres radios originales y los puños de su propio montaje. En este modo sigue visible el antiguo desfase. El guion verifica que la pieza de metal negro conserva sus 18 168 caras y que el actor sigue usando la geometría de su archivo.

## Medidas y límites

Prueba del 1 de enero de 2027 en `codex/voadora-gobierno`. Antes en [d0c79bec](https://github.com/victor-cordoba/rias-sailing/commit/d0c79bec), cambio de modelo y agarre en [ea397af0](https://github.com/victor-cordoba/rias-sailing/commit/ea397af0).

- La prueba de dirección recorre 220 pasos de simulación a 60 Hz entre ambos topes y la suelta. El centro de cada agarre conserva su posición y la tangente del aro.
- Se midieron 41 posiciones para cada uno de los seis patrones a dos velocidades de animación, con ambas manos. La separación transversal mínima entre dedos de manos opuestas fue de 32,41 mm y el margen mínimo sobre los radios, de 15,28 mm. El mayor cambio de orientación entre muestras contiguas fue de 1,55°.
- Se toman vértices de las falanges ligados en más del 98 % al hueso de la mano y se mide su distancia a la sección circular ideal de la goma. El dedo más cercano de cada mano quedó como máximo a 0,27 mm del aro. La mayor penetración fue de 1,86 mm y la mayor holgura de un dedo individual, de 5,42 mm. Es una comprobación geométrica aproximada. No se simula la compresión de la piel.
- En el primer plano central se pasó de 110 471 a 112 375 triángulos y de 16 a 17 llamadas de dibujo en WebGL 2. WebGPU dio también 112 375 y 17. El volante reúne sus 2576 triángulos en una sola malla. La copia articulada del Capitán dedica 1 040 960 bytes a posiciones y normales, conserva los demás atributos compartidos y marca para actualización una franja de 61 984 bytes cuando cambia la postura de los dedos.
- Son capturas del modelo interactivo en un estudio de luz fija, con Chromium y SwiftShader. Se revisaron fotogramas y trayectorias numéricas. Queda comprobar el tacto y los tiempos de cuadro en Safari sobre hardware real. La pantalla y los pulsadores negros quedan para la siguiente revisión del puesto.

## Repetir la inspección

El [guion](../../../scripts/qa/voadora-volante.mjs) coloca la lancha nivelada. Usa 1056 × 672 píxeles, luz de hemisferio y dos direccionales. En metros de la lancha, mira hacia (−0,27, 1,47, 1,23). El primer plano parte de (−0,27, 1,865, 1,54) con 55° de campo vertical y plano de recorte a 17 cm para librar el cuello. Los perfiles parten de X −1,15 o 0,61, Y 1,72 y Z 1,78, con 36° y recorte a 1,8 cm.

Desde la raíz del repositorio con Node 24 y Chromium, usar una carpeta de salida distinta en cada ejecución. La última orden admite una segunda copia de la rama en `d0c79bec` con sus dependencias instaladas y la ruta en `BASE_ANTERIOR`.

```sh
MEDIR_VOLANTE=1 node --test tests/launch-helm.test.mjs
node --test --test-concurrency=1 tests/launch*.test.mjs tests/express*.test.mjs tests/crew-fingers.test.mjs tests/crew-reach.test.mjs tests/engine-lever.test.mjs
node scripts/qa/voadora-volante.mjs salida/webgl
WEBGPU=1 node scripts/qa/voadora-volante.mjs salida/webgpu
ROOT="$BASE_ANTERIOR" node scripts/qa/voadora-volante.mjs salida/antes arcilla centro babor estribor perfil-b perfil-e aro
```

Pasaron TypeScript, las 94 pruebas de lancha, Express, dedos, alcance y palanca, y los dos recorridos de captura. La revisión de esta pieza no cubre el resto de la entrega.
