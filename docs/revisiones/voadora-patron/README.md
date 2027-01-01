# A Voadora desde el volante

[![El volante en el centro, el limitador sobre la palanca y tres topes a elegir](limitador.jpg)](limitador.jpg)

Toca el botón de cámara hasta leer **Patrón**. Gira el aro de la consola con un dedo. Con el otro, abre **Limitador** justo encima de la palanca. Elige **Paseo** para maniobrar en puerto, **A fondo** para salir de la ría o **Volando** para saltar con las olas. El menú se recoge al elegir y conserva el tope a la vista. También se cierra tocando fuera o con Esc.

La palanca se queda donde está. Si cambias de 30 a 70 nudos con la misma abertura, la lancha empieza a acelerar. En el cuadro de la consola el máximo elegido aparece en ámbar y la velocidad actual en blanco. El botón sobre la palanca repite el límite junto al icono de velocímetro.

| Puesto real de Interboot | En la ría, mirando por el parabrisas |
| --- | --- |
| [![Dos varillas por radio, goma oscura y palanca a la derecha en la consola real](../voadora-mandos/interboot.jpg)](https://commons.wikimedia.org/?curid=139942975) | [![La lancha en reposo con las dos manos en el volante](bordo.jpg)](bordo.jpg) |

*Foto de [MB-one](https://commons.wikimedia.org/?curid=139942975), Friedrichshafen, 2023. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Referencia del aro y la separación entre los mandos. [Procedencia del casco y adaptación del volante](../voadora-volante/).*

## Del límite de 70 nudos al giro a estribor

[![El volante y la palanca en el primer fotograma del plano secuencia](acabado/patron-aro.webp)](virada.mp4)

**[Ver la maniobra con sonido](virada.mp4)** · 9 s · 1194 × 834 · 24 imágenes por segundo · 9,6 MiB. La toma está en la documentación. El juego no descarga este vídeo.

| Instante | Qué mirar |
| --- | --- |
| 0–1 s | El aro coincide con el centro táctil. El cuadro muestra el límite en ámbar y la corredera en blanco. |
| 1–3 s | Al tocar el límite se ven los tres topes sobre la palanca. Se selecciona **Paseo**. El motor sigue al ralentí. |
| 4–6 s | Dos contactos independientes mueven la palanca y el volante. El reflejo del sol se desplaza a babor cuando la proa gira a estribor. |
| 7–9 s | El volante vuelve al centro y el barco sale de la curva hacia el norte a 14,4 nudos. La palanca se queda al 54 %. |

El [guion de rodaje](../../../scripts/qa/voadora-toma.mjs) pide los fotogramas de una partida con la física a 60 Hz. Playwright envía los toques en Chromium. FFmpeg monta la secuencia. El [sonido](../../../scripts/qa/voadora-toma-audio.mjs) se calcula con los módulos de motor y mar y los datos de cada instante, a 48 kHz en estéreo. Es una mezcla posterior sincronizada, sin música.

```sh
CHROME_PATH=/usr/bin/chromium node scripts/qa/voadora-toma.mjs /tmp/lancha
ffmpeg -i /tmp/lancha/voadora.mp4 -vf 'select=not(mod(n\,9)),scale=300:-2,tile=4x6' -frames:v 1 /tmp/lancha/hoja.jpg
```

En la revisión del 1 de enero de 2027 el eje se mantuvo en 597 px en las 216 muestras. Se revisaron la hoja de 24 imágenes, los detalles del agarre, las diferencias de luminancia entre fotogramas y el sonido completo. Solo el primer fotograma, sin anterior, dio diferencia cero. La velocidad y el rumbo se leyeron en `toma.json`. El pico de la mezcla antes de codificar fue de 0,506 sobre 1. Las 1.098 pruebas de la rama, tipos y compilación pasaron con Node 24. Se utilizó WebGL 2 por software. Los 24 fotogramas por segundo corresponden al vídeo exportado. Falta medir la navegación en hardware real.

## Al mantener el rumbo

Con la palanca quieta se seguían enviando a la GPU las posiciones y normales de todo el patrón. El giro de los brazos corresponde al esqueleto. Solo hace falta volver a enviar los vértices de las manos cuando se cierran o se abren los dedos.

| El [mismo giro](giro.json) de la toma | Antes | [Con la corrección](https://github.com/victor-cordoba/rias-sailing/commit/a1338461) |
| --- | ---: | ---: |
| Carga inicial de los dos búferes | 1.040.960 B | 1.040.960 B |
| Escrituras posteriores | 430 | 132 |
| Total posterior | 158.215.008 B | 4.090.944 B |
| De ese total, en las 149 muestras con la mano quieta | 154.124.064 B | 0 B |

El [ensayo de transferencia](../../../scripts/qa/voadora-trafico.mjs) se repite con `node scripts/qa/voadora-trafico.mjs` desde la raíz. **Alcance de la medida.** En Node, Three 180 procesa los 216 valores del volante con sus rutas WebGL 2 y WebGPU. Dos búferes en memoria reciben las escrituras en lugar del dispositivo. Se comprueba byte a byte que cada postura coincide con la de la malla en la CPU. Ambas rutas solicitaron las mismas cantidades. Esto mide las órdenes para estos dos búferes. Faltan los tiempos de fotograma en iPhone y iPad.

## Las manos y los dos dedos

[![Prueba del control del volante con la lancha en marcha](contacto/a-bordo.jpg)](contacto/)

[Dos fotografías reales y la prueba de las yemas contra la goma](contacto/). En un segundo rodaje, después del vídeo de arriba, probamos el cierre de los índices del Capitán y la palanca con dos dedos a la vez.

| Virada a estribor | De noche al quitar el tope |
| --- | --- |
| [![La mano izquierda sube y la derecha baja al dar gas](virada.jpg)](virada.jpg) | [![Dos mangas en sombra y cuadro iluminado con velocidad, rumbo y tope](volando.jpg)](volando.jpg) |

Las manos son las del tripulante elegido. [La cámara](../../../src/launch-pilot.ts) sigue el eje del volante con el movimiento de la lancha. El cuerpo entero sigue proyectando sombra. Al mirar desde fuera, el control táctil se centra abajo. Desde el puesto de gobierno se toca la rueda que mueve el piloto. El punto de giro queda fijo hasta levantar el dedo para que un golpe de mar no mueva el centro del gesto.

En el ensayo con Chromium y WebGPU por software a 1194 × 834, el eje horizontal del volante y el del control coincidieron a 597 píxeles del borde izquierdo. Durante la virada la palanca quedó en 34,4 sobre 100, el tope era de 30 nudos y se pidieron 8. La rueda de cubierta giró 20,37°. El barco todavía marcaba 1 nudo. En la toma nocturna el panel y los mandos indicaban 34 nudos, 63 km/h, 300° y ∞.

Las tres vistas de la ría son fotogramas del lienzo 3D de `dd6d3320`. La imagen inicial enseña también la interfaz. Con el piloto delante, la cámara [a bordo](../voadora-panel/viaje/) deja parte de la pantalla detrás del hombro. En **Patrón** se ven los cuatro campos del instrumento.

## Un fallo que duraba un fotograma

Al elegir un tope, el control volvía por un instante a la posición de la cámara exterior. Si tocabas la rueda en ese intervalo, un giro a estribor podía acabar en la banda contraria. Ahora [la lectura de las cifras](../../../src/launch-pad.ts) deja en su sitio el aro. La [prueba de dos dedos](../../../scripts/qa/voadora-patron-mandos.mjs) cambia el tope y arranca el gesto antes del siguiente dibujo. Fallaba antes del arreglo `f9972cab`. Después pasó las ocho ventanas, de 320 × 568 a 1440 × 900.

## Cómo repetir la maniobra

Con Node 24, Chromium, las dependencias instaladas y el servidor de desarrollo en el puerto 5173, ejecuta desde la raíz del repositorio.

```sh
node --experimental-strip-types --test tests/voadora-patron.test.mjs tests/voadora-viaje.test.mjs
node scripts/qa/voadora-patron-mandos.mjs
PATRON=1 WEBGPU=1 node scripts/qa/voadora-viaje.mjs /tmp/voadora-patron-gpu
PATRON=1 WEBGPU=0 node scripts/qa/voadora-viaje.mjs /tmp/voadora-patron-gl
```

Las dos últimas pruebas arrancan su propio servidor. Guardan las imágenes y las mediciones en `viaje.json`. La misma virada se repitió en WebGL 2 tras corregir el cambio de banda. Con dos dedos se midieron los mismos 20,37° de giro. [Comparación del salpicadero seco y mojado con el puesto real](acabado/). Queda por comprobar el tacto en un iPad físico.

## El pulgar y el limitador con las siete cartas integradas

| Referencia real de una palanca marina | Qué encuentra el pulgar en el juego |
| --- | --- |
| [![Mando de una lancha con balancín en la empuñadura](contacto/palanca-1024.jpg)](https://www.flickr.com/photos/26344495@N05/52307457496/) | [![Velocidad máxima abierta justo encima del limitador y el carril](contacto/tope.jpg)](contacto/) |

*Foto de [Ivan Radic, 9 de abril de 2022](https://www.flickr.com/photos/26344495@N05/52307457496/), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Sirve para estudiar el alcance del pulgar. El balancín de la foto es un mando de trimado. Los tres topes pertenecen al juego.*

En [`fdb12ed5`](https://github.com/victor-cordoba/rias-sailing/commit/fdb12ed5) se integró la 0.46 con los siete mapas. La instalación limpia, los tipos, 1.296 pruebas y la compilación dieron la huella `4953e9cb6030`. En el juego a 390 × 844 se volvió a comprobar la salida en lancha, el cambio de cámara, la palanca y el punto muerto en WebGL 2. Esta prueba de desarrollo se mantiene separada del dominio público.

La prueba táctil aislada utiliza los controles reales sobre fondo liso. Con Vite abierto durante la integración, una marca de tiempo en la dirección de `main.ts` hacía que Playwright arrancase todo el mundo en lugar del banco de mandos. Ahora se identifica la ruta por su nombre, también tras la recarga. Estas son las medidas obtenidas en la repetición con esa marca presente.

| Ventana en píxeles CSS | Centro del volante desde la izquierda |
| --- | --- |
| 1.194 × 834 · 834 × 1.194 | 597 · 417 |
| 390 × 844 · 844 × 390 | 195 · 422 |
| 320 × 568 · 568 × 320 | 160 · 284 |
| 1.024 × 768 · 1.440 × 900 | 512 · 720 |

Cada zona de pulsación del selector conserva al menos 44 × 44 píxeles CSS. A 568 × 320, la lista se abre al lado del botón para mantener despejado el recorrido de la palanca. En las ocho ventanas se pudo mantener el giro, cambiar de límite con otro dedo y soltar la rueda conservando el gas. También se comprobaron el teclado, el foco y el cierre con un toque fuera del menú.

En la integración previa `283c49ea`, al navegar en la ventana de 1.194 × 834, el aro 3D y la zona táctil compartían la abscisa 597 en WebGL 2 y WebGPU durante las cinco vistas de Patrón. La palanca permaneció al 34,4 % con los tres límites. Son mediciones de Chromium por software. Queda la prueba en el iPad físico.

```sh
AISLAR=1 OUT=/tmp/voadora-mandos node scripts/qa/voadora-mandos.mjs
node scripts/qa/voadora-patron-mandos.mjs
```

### Cuando el dedo cruza el centro

| El buje en la consola real | La zona donde empieza el giro |
| --- | --- |
| [![Detalle del aro y el centro de la rueda en Interboot](acabado/pespunte-interboot.webp)](https://commons.wikimedia.org/?curid=139942975) | [![Rueda de la lancha desde el puesto de Patrón](acabado/patron-aro.webp)](acabado/patron-aro.webp) |

*Detalle de la foto de MB-one en Interboot, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Toma completa y crédito](#a-voadora-desde-el-volante).*

En la vista de Patrón, arrastrar del píxel 596 al 598 a la altura del eje pedía todo el timón a estribor. El ángulo de la línea que une el dedo con el centro pasaba de −90° a +90°. Tras el ajuste, la misma prueba a 1.194 × 834 conserva la orden en cero.

La [medición del giro](../../../src/launch-turn.ts) reserva para el buje el cuarto central del diámetro. Sigue el segmento entre dos lecturas táctiles, incluso si la pantalla salta de un lado del aro al otro en una sola actualización. Al cruzar el buje conserva el ángulo que tenías y al salir toma como referencia el nuevo apoyo. Levantar el dedo o cancelar el gesto libera la rueda. El segundo dedo puede seguir acelerando.

[La prueba de navegador](../../../scripts/qa/voadora-patron-mandos.mjs) reproduce el gesto en las ocho ventanas y en las dos vistas. [La de geometría](../../../tests/launch-turn.test.mjs) recorre los cruces desde 72 direcciones y las dos bandas en cinco diámetros de volante. Son pruebas de Chromium y Node. Queda comprobar el tacto en un iPad físico.

El arreglo [`20449f2f`](https://github.com/victor-cordoba/rias-sailing/commit/20449f2f) pasó el chequeo de tipos, las 1.298 pruebas y la compilación. La huella `14ae46fb2ee2` corresponde a la rama de Patrón sobre la 0.46. La toma de nueve segundos es anterior a esta corrección. En ella el dedo permanece en el aro.

### Si chocas con el dedo en la palanca

| La consola de la Alkyone | A Voadora · mismo gesto en las dos versiones |
| --- | --- |
| [![Rueda, asiento y palanca de la Alkyone junto al pantalán](../voadora-mandos/alkyone.jpg)](https://commons.wikimedia.org/?curid=122501719) | [![Al mover el dedo un píxel después del golpe, la palanca volvía a avante. Ahora se mantiene en punto muerto.](punto-muerto.png)](punto-muerto.png) |

*Alkyone, [Antti Leppänen](https://commons.wikimedia.org/?curid=122501719), 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La fotografía sirve para apreciar cómo quedan la rueda y la palanca al alcance del piloto. Las cifras son órdenes de velocidad de A Voadora en el simulador.*

En **A fondo**, mantén el dedo sobre la palanca. Al chocar de frente, el control vuelve al centro. En la versión anterior el agarre seguía arriba. Un leve movimiento volvía a dar gas. Ahora hace falta levantar el dedo y coger la palanca de nuevo. Lo mismo ocurre si pulsas **N** o **0**. Elegir otro límite sigue respetando la posición de la palanca.

| Orden en nudos | Avante | Al chocar | Dedo aún apoyado, 1 px más abajo | Nuevo agarre |
| --- | ---: | ---: | ---: | ---: |
| [`bd03e230`](https://github.com/victor-cordoba/rias-sailing/commit/bd03e230) | 40,73 | 0 | 39,85 | 40,73 |
| [`54e1ee55`](https://github.com/victor-cordoba/rias-sailing/commit/54e1ee55) | 40,73 | 0 | **0** | 40,73 |

La prueba táctil usa Chromium a 1194 × 834 y una palanca de 214 px. Arrastramos del 50 al 19 % de su altura. La orilla de prueba es una línea recta a 12 m. La lancha avanza con [su propia física y sus contactos](../../../src/launch.ts) a pasos de 1/60 s. La tabla recoge la orden de los motores. El casco conserva su inercia.

Para repetirlo, con el servidor de desarrollo en marcha, ejecuta `node scripts/qa/voadora-patron-mandos.mjs`. El [ensayo](../../../scripts/qa/voadora-patron-mandos.mjs) carga los mandos sin el paisaje en ocho tamaños. Comprueba también un golpe antes de dibujar el primer avance de la palanca, el teclado y la pérdida de foco. En este último caso, la palanca se queda en su posición al salir de la ventana. Falta repetirlo en Safari físico.
