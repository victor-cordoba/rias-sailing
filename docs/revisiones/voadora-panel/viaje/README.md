# A Voadora · El puesto durante la partida

El [estudio del cuadro](../README.md) coloca el ojo a centímetros del cristal. Esta prueba conserva la cámara jugable, el patrón, el balanceo, la estela, el cielo y los controles del simulador. Las fotos muestran qué se puede leer desde la posición que ofrece **A bordo**.

[![El Capitán entre la cámara y el puesto. Mandos táctiles visibles en el pie de la pantalla](tarde-gl.webp)](tarde-gl.webp)

## El hombro tapa la lectura

[![A la izquierda la Defender real. A la derecha la visión de A Voadora desde la cámara de hombro](comparacion.webp)](comparacion.webp)

En la [Defender 25400](../defender.jpg) de LCDR Rich Condit, USCG, las dos pantallas quedan por encima del aro y las esferas se ven a través de él. En A Voadora el Capitán se interpone entre el ojo y el cuadro. Su hombro derecho deja ver una esquina del tope ámbar. La espalda oculta la cifra de nudos, el aro físico y las manos. Abajo se conserva el volante táctil.

Los recortes de 384 × 384 se muestran a escala de píxel. Son la consola vacía del barco real y el puesto ocupado del juego desde puntos diferentes. Se contrasta la línea de visión, sin deducir dimensiones del modelo a partir de la foto.

La primera lectura de WebGL 2 sitúa el ojo en (−0,01, 2,33, 3,44) m con un campo vertical de 51,05°. El área de lectura mide 63,73 × 37,13 píxeles antes de descontar la parte oculta. La cámara va 1,72 m por detrás de la cabeza. En la [toma de estudio desde los ojos](../ojos.webp) se ve el mismo puesto despejado.

El problema queda **abierto en esta versión**. Se propone conservar la vista de hombro y añadir la vista del patrón desde los ojos, verificando el campo hacia proa, el giro de ambas manos y el cuadro al acelerar.

## Dos dedos en marcha

| Elegir Paseo | Virar a estribor y acelerar |
| --- | --- |
| [![El selector táctil permite elegir 30, 70 o sin límite](limitador-gl.webp)](limitador-gl.webp) | [![Dos dedos en el volante y la palanca. El indicador rojo se mueve a estribor](giro-gl.webp)](giro-gl.webp) |

La marca roja del mando pasa de las doce a la derecha. Los dos dedos actúan a la vez. El mando de pantalla gira 76° con una orden de 63 sobre 100. El aro del modelo sigue la dirección filtrada y gira 14,22° hacia estribor. Los dos giros tienen recorridos distintos. El volante físico llega a unos 24° por banda para mantener el agarre.

En la muestra previa a la foto de giro, el instrumento y los mandos indican 2 kn, 3 km/h, 286° y tope de 30 kn. En la foto siguiente la proa ha llegado a 287° y la velocidad a 2,1 kn, que corresponden a 4 km/h redondeados. El redondeo de ambas unidades se calcula desde la velocidad de simulación.

[![A fondo. La marca del volante vuelve a las doce y el tope de 70 kn se ve sobre el hombro derecho y encima de la palanca](setenta-gl.webp)](setenta-gl.webp)

Al pasar de **Paseo** a **A fondo**, la palanca se mantiene en 34,4 sobre la escala del mando. El régimen pedido pasa de 8 a 18 nudos. La proa llega a 299°, los dos volantes vuelven a cero y el tope de 70 kn asoma sobre el hombro derecho. El patrón sigue tapando la cifra de velocidad. En el pie de la foto se leen 8 kn y 15 km/h.

## Qué coincidió durante la partida

Lecturas simultáneas del atlas y de los mandos durante el recorrido de WebGL 2. **Paseo**, **A fondo** y **Volando** cambian el límite de la palanca. El símbolo ∞ es el rótulo del juego. El motor sigue calculando una velocidad pedida finita.

| Toma | Nudos | km/h | Rumbo | Tope | Avante pedido | Giro físico a estribor |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A bordo | 1 | 1 | 285° | 70 kn | 0 kn | 0° |
| Menú | 0 | 0 | 285° | 70 kn | 0 kn | 0° |
| Paseo | 2 | 3 | 286° | 30 kn | 8 kn | 14,22° |
| A fondo | 7 | 14 | 299° | 70 kn | 18 kn | 0° |
| Volando | 23 | 43 | 299° | ∞ | 102 kn | 0° |
| Tripulante | 63 | 117 | 299° | ∞ | 102 kn | 0° |

## El puesto de noche

| A bordo | Tripulante |
| --- | --- |
| [![Cielo de noche, luces de costa y el infinito en los dos limitadores](noche-gl.webp)](noche-gl.webp) | [![El Capitán de perfil, con las manos en el aro y los cuatro fuerabordas a popa](perfil-gl.webp)](perfil-gl.webp) |

Desde **Ajustes**, **Tiempo** y la opción nocturna se encendieron las luces de la costa. El símbolo ∞ se distingue en el cristal y sobre la palanca. La foto en marcha marca 26,8 kn en la cabecera y 27 kn y 50 km/h en el pie. En **Tripulante** se ven las manos en el aro. El parabrisas y el ángulo lateral dejan el cuadro fuera de lectura.

## La vista de hombro en WebGPU

[![A bordo en la misma partida desde WebGPU. La espalda se interpone entre el ojo y el puesto](tarde-gpu.webp)](tarde-gpu.webp)

En la primera muestra de **A bordo** el cuerpo intercepta las once líneas de visión medidas. Son el centro de cada una de las nueve casillas de las cifras, el del límite y el del buje. Se cuentan también las posiciones de decenas y centenas que quedan en blanco a poca velocidad. Un carácter puede asomar por un borde aunque su centro esté oculto.

Con el cristal proyectado en 63,83 × 37,23 píxeles, el buje cae en (527,78, 647,42) px. El control táctil de 150,11 px se centra en (597, 733,95) px. La separación entre ambos centros es de 110,81 px. El mando inferior permite gobernar incluso cuando la espalda tapa el puesto físico.

El primer intento en WebGPU devolvió los mandos sobre un fondo azul uniforme en dos capturas seguidas. El compositor de Chromium sin pantalla había perdido la capa 3D. Se volvió a tomar la imagen leyendo el lienzo directamente antes de presentar la textura. La foto superior muestra la partida sin la interfaz. El mando se comprobó en el DOM y las pulsaciones siguieron entrando sobre el juego activo. El guion descarta imágenes sin contraste en la zona central para evitar que el HUD oculte el fallo.

| Dedo en WebGPU | Punto de contacto en px | Elemento bajo el dedo | Receptor efectivo | Primera orden |
| --- | --- | --- | --- | --- |
| Volante | X 597 · Y 673,90 | Trazo SVG | `#launch-wheel` | 63 a estribor |
| Palanca | X 1111,81 · Y 702 | Contenedor de la empuñadura | `#launch-lever` | 34,4 · Avante 8 kn |

Los eventos llegaron como dos toques independientes. Los puntos se midieron justo antes del contacto y se confirmaron en los eventos `pointerdown`. Entre las dos primeras muestras el buje se desplazó hasta (460,63, 580,98) px por el movimiento del barco. El mando de pantalla mantuvo su centro.

[![El hombro tapa el cuadro en reposo y al virar. A la derecha quedan visibles el tope de 70 kn y parte del rumbo](hombro.webp)](hombro.webp)

Los tres recortes de WebGPU muestran la misma zona de 320 × 304 píxeles, sin ampliación. De izquierda a derecha se ve la lancha en punto muerto, el giro a estribor en **Paseo** y la salida de la curva en **A fondo**. Al virar quedan ocultos los once centros. Al salir solo se despejan los del tope y la última cifra del rumbo. Los nudos, los km/h y el buje siguen tapados.

| A bordo con WebGPU | Tripulante con WebGPU |
| --- | --- |
| [![Con WebGPU de noche se ve el límite infinito en ámbar junto al hombro derecho](noche-gpu.webp)](noche-gpu.webp) | [![De perfil se ven los dedos y el puerto iluminado](perfil-gpu.webp)](perfil-gpu.webp) |

En **Volando** de noche el único centro libre es el del tope. La lectura directa de ese fotograma da 26 kn, 49 km/h, 297° y ∞, con la palanca fija y el volante de nuevo en cero. El contraste de la zona central, medido como desviación típica de la luminancia de los píxeles de la captura, pasa de 70,35 en la salida de tarde a 32,08 de noche.

En **Tripulante** las diez líneas al cuadro quedan libres del cuerpo. La pantalla mira hacia popa y el marco la esconde en esta vista lateral. Conviene comprobar siempre las fotos junto a los datos.

| Muestra WebGPU | Nudos | km/h | Rumbo | Tope | Centros tapados por el cuerpo |
| --- | ---: | ---: | ---: | ---: | ---: |
| A bordo | 0 | 0 | 285° | 70 kn | 11 de 11 |
| Menú | 0 | 0 | 285° | 70 kn | 11 de 11 |
| Paseo | 1 | 2 | 285° | 30 kn | 11 de 11 |
| A fondo | 7 | 13 | 297° | 70 kn | 9 de 11 |
| Volando | 26 | 49 | 297° | ∞ | 10 de 11 |
| Tripulante | 64 | 118 | 297° | ∞ | 1 de 11 |

Los cuatro campos del cuadro coincidieron con los mandos en las seis muestras de cada motor. Ambas partidas terminaron sin errores de página, recursos ni validación de shaders. La pasada de WebGL 2 se hizo antes de añadir el registro de los receptores y los segmentos de visibilidad. Esos datos se tomaron en la de WebGPU.

## Referencia de la consola

[![Vista desde detrás del volante. Cristal, arco y caja de mandos de la Defender 25400](../defender.jpg)](../defender.jpg)

[USCG RB-S 25400 view of bow](https://commons.wikimedia.org/?curid=1545403), LCDR Rich Condit, USCG Visual Imagery. Port Orchard, 19 de septiembre de 2003. Obra oficial de la Guardia Costera en [dominio público en Estados Unidos](https://www.law.cornell.edu/uscode/text/17/105). Se enlaza la copia de la [ficha de instrumentación](../README.md). La Defender lleva dos fuerabordas y A Voadora cuatro. Se compara la posición de las pantallas respecto al aro y los ojos del piloto.

## Repetir la prueba

Partida de `711808ee` en `codex/voadora-gobierno`. El [guion de viaje](../../../../scripts/qa/voadora-viaje.mjs), su [medición de visibilidad](../../../../scripts/qa/voadora-viaje-visor.mjs) y sus pruebas están en `0016ba4a`. Se usaron Node 24.22.3 y Chromium 156.0.8078.79 en Linux. Tras `npm ci`, indicar una carpeta distinta por motor.

```sh
node --experimental-strip-types --test tests/launch*.test.mjs tests/voadora-viaje.test.mjs
node scripts/qa/voadora-viaje.mjs /tmp/voadora-viaje/gl
WEBGPU=1 node scripts/qa/voadora-viaje.mjs /tmp/voadora-viaje/gpu
```

El guion abre Vite en un puerto libre y Chromium con SwiftShader. Admite `CHROME_PATH` para elegir el ejecutable. No sustituye módulos, no crea otra escena y no escribe en la partida guardada. Abre una sesión efímera, arranca con `?barco=lancha&tripulante=capitan` y fuerza `&motor=webgl` solo para la pasada de WebGL 2. Cada ejecución guarda las capturas y `viaje.json`.

Pasaron 31 pruebas de Node. Las tres del [visor](../../../../tests/voadora-viaje.test.mjs) cubren la deformación mediante la paleta del piloto, el recorte cercano, los triángulos tras la consola, la capa de sombras y el giro de la cabeza hacia una banda.

- Retoma los gestos de [voadora-mandos](../../../../scripts/qa/voadora-mandos.mjs) y la comparación de [voadora-panel](../../../../scripts/qa/voadora-panel.mjs). Con un dedo avanza la palanca y con el otro gira a estribor. Comprueba que el giro vuelve al centro al soltar y que el limitador conserva la posición de la palanca.
- El evento de observación de Three proporciona la cámara, el volante y la consola de la propia partida. Se leen las coordenadas de textura de los diez glifos y se contrastan con los cuatro indicadores en el mismo instante. La lectura del atlas verifica los datos enviados al dibujo. La visibilidad se evalúa en las fotos.
- El tamaño se mide en pantalla proyectando las dos aristas que salen de la esquina superior izquierda del cristal de 186 × 108 mm. La posición de los ojos está en metros locales de la lancha con X hacia estribor, Y hacia arriba y Z hacia popa.
- El campo `sight` comprueba los segmentos del ojo al centro de cada cifra, al tope y al buje mediante los triángulos deformados del patrón, incluidos los cambios de agarre. Usa la paleta de huesos real y descarta las capas de sombra que la cámara no ve. Una casilla libre aún puede quedar oculta bajo el aro o una ventana de interfaz.
- En versiones que ofrezcan **Patrón**, `PATRON=1` repite la secuencia desde esa cámara. `controls.beforeTurn` mide el área táctil al iniciar el gesto y `target` compara el centro del mando con el del aro en cada muestra. El mando táctil debe volver a estar centrado al salir de Patrón.
- `controls.rim` y `controls.stick` registran el elemento bajo cada dedo antes de pulsar. `controls.touches` identifica los receptores efectivos de los dos toques. `moving` y `held` conservan la orden al desplazar los dedos y cuando el aro ya ha empezado a girar.
- La partida avanza durante la captura. En WebGL 2 pueden variar velocidad, rumbo y ola entre una lectura y la foto que la sigue. En WebGPU la lectura y la captura directa del lienzo se realizan en el mismo fotograma. Se repite la misma secuencia de toques. Esta emulación de 1194 × 834 no mide la fluidez ni el tacto de Safari o de un dispositivo físico.
