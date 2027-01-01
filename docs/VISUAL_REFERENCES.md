# Referencias visuales de Bajo Rande

Consulta del 1 de enero de 2027. [Dirección de los seis planos](CINEMATIC_DIRECTION.md) · [La ría de Vigo](localizaciones/ria-de-vigo.md) · [Procedencia de los datos](../GEODATA.md).

La prueba principal consiste en reconocer el puente con la vista a la altura de un navegante. Para comprobar la escala hay que separar tres distancias. La mano está a un brazo, el tablero pasa a decenas de metros y el monte cierra el paso a kilómetros. Cada una pide una referencia distinta.

## El puente visto desde San Simón

[Fotografía de Miguel Riopa en Audasa](https://www.audasa.es/wp-content/uploads/MR_SUNSETRANDE_001-3.jpg) · [Captura del simulador antes de los cambios](pruebas/bajo-rande/contraluz/contraluz-antes.jpg) · [Cámara de control](pruebas/bajo-rande/contraluz/vistas.json)

![El puente de Rande desde la ensenada de San Simón en la versión 0.41.0 del juego](pruebas/bajo-rande/contraluz/contraluz-antes.jpg)

*Juego, 0.41.0, rama `codex/bajo-rande` en `51ecb98c`. Chromium, WebGL 2 por software, 900 × 600. Solo se incluye la captura propia. La [galería de Audasa](https://www.audasa.es/la-autopista/exposicion-rande-en-nueva-york/) reserva los derechos de las fotografías.*

La foto permite reconstruir un **encuadre aproximado**. El EXIF registra 200 mm equivalentes y el 7 de febrero de 2022 a las 18:48:36, sin coordenadas del fotógrafo. Suponiendo hora peninsular de invierno, [la posición solar](../src/solar.ts) da un acimut de 248,57°. Al medir sobre un ancho de 1200 píxeles, el disco cae cerca de x = 637 y los ejes de las torres en x = 190 y 829. La focal equivale a unos 6667 píxeles en ese ancho. El ángulo horizontal respecto al centro es `atan((x − 600) / 6667)`.

Restando el ángulo del disco a su acimut se obtiene una mirada de unos 248,25°. Prolongar hacia atrás los dos rayos que pasan por las [torres del juego](../src/navigation.ts), separadas 400 m, sitúa el ojo cerca de X 8963 y Z −6350. Se ha elegido Y 2,98 m. Una focal de 200 mm sobre 36 × 24 mm da un campo vertical de 6,87°. La hora de la cámara, un posible recorte y la refracción limitan la precisión. Esta vista sirve para inspeccionar la silueta a distancia. En la travesía se mira hacia San Simón y con un objetivo mucho más abierto.

| Qué se compara | Lectura de la foto y de la captura |
| --- | --- |
| Torres y horizonte | Los centros se sitúan al 16 % y 69 % del ancho por construcción. La línea de agua queda cerca de la mitad de la altura en ambas vistas. La coincidencia horizontal sirve para alinear la comparación. |
| Ladera derecha | En la foto tapa el pie de la torre. En el juego se ve la base y el acceso. Antes de retocar terreno, variar la posición del ojo y comprobar la oclusión con el relieve fino. |
| Tirantes | En la captura se fragmentan en puntos cerca de las torres. Repetir la vista con un giro lento y vigilar el parpadeo de líneas finas contra el cielo. |
| Luz y agua | En la fotografía el tablero corta el disco y el reflejo vertical se rompe en ondas pequeñas. El cielo `sunset` del juego corresponde al 21 de septiembre de 2026. El sol queda fuera del encuadre y dominan franjas horizontales de agua. Para juzgar color, destello y contraste falta igualar fecha, mar y exposición. |

Con Vite en el puerto 5191, [el script de vistas](../scripts/mapas/vistas.mjs) repite el encuadre sin tocar el guardado. Usar `CHROME_PATH` si Chromium se instala en otro lugar y `WEBGPU=1` para el segundo motor. La salida va a otra carpeta para conservar el original.

```sh
MAPA=rias SIZE=900x600 CALIDAD=2 PINTADAS=4 \
  node scripts/mapas/vistas.mjs docs/pruebas/bajo-rande/contraluz/vistas.json \
  tmp/rande-comparacion contraluz
```

## Al pasar por debajo

- [MC2, ampliación del puente](https://www.mc2.es/proyecto/a-t-d-o-ampliacion-puente-de-rande/) documenta la luz principal de 400 m y dos ampliaciones de 7,32 m. La [vista axial en obra de 2017](https://www.mc2.es/wp-content/uploads/MC-01114_06_2017-10-25cMC2.jpg) deja ver cielo entre las partes. Las grúas y los elementos de montaje son transitorios.
- [Grupo Puentes](https://www.grupopuentes.com/proyecto/puente-de-rande/) describe los cajones y las celosías metálicas de los laterales bajo la losa de hormigón. En la [transición, Miguel Riopa, 14 mm](https://www.audasa.es/wp-content/uploads/MR_PONTRANDE013.jpg), el cambio de sección se distingue por las franjas de cielo. La [vista a 105 mm](https://www.audasa.es/wp-content/uploads/MR_PONTRANDE005-e1587739418706.jpg) muestra la sucesión de travesaños y las casas entre apoyos. Las dos ópticas dan escalas aparentes muy distintas.
- En el paso conviene mirar primero con los materiales neutros. Desde el eje del canal, las uniones laterales deben dejar pasar luz. Desde una amura, la celosía debe leerse a contraluz. Para localizar defectos, seguir el mismo apoyo al entrar y al salir. Las cotas del juego son ilustrativas.

## De pie en el Oceanis 34.1

La [ficha de Beneteau](https://www.beneteau.com/oceanis/oceanis-341) da 10,77 m de eslora total y 3,57 m de manga. Los 9,96 m de [la flota](../src/fleet.ts) son la longitud de casco que emplea el juego. En las fotos [desde popa](https://www.beneteau.com/sites/default/files/oceanis341-ext3.jpg) y [desde arriba](https://www.beneteau.com/sites/default/files/oceanis341-ext1.jpg) se aprecia el paso entre las ruedas, la plataforma, la mesa y el contraste entre los aros oscuros y el gelcoat. El fabricante sitúa el aparejo de la mayor sobre el techo de la cabina y deja un winche por banda al alcance de quien gobierna.

Comparar con [la bañera del juego](galeria/detalle-cubierta-oceanis.jpg) y después bajar hasta el aro. Desde arriba se aprecia la disposición de los bancos. Desde los ojos se comprueba si los dedos llegan al tubo, si queda paso para las rodillas y si se distingue el instrumento al cambiar de luz. Revisar el reflejo ancho del gelcoat, el brillo estrecho del metal y las juntas mates de la teca antes de añadir suciedad. Las fotografías solo sirven de referencia.

## Qué aporta la secuencia naval de Brucky

Se consultaron las dos publicaciones de @danikkk_wqs y el artículo enlazado. X devolvió 403 en las páginas directas. Las vistas públicas de X y FxTwitter permitieron contrastar los textos y recuperar el artículo con sus nueve secciones.

| Fuente | Alcance de la consulta |
| --- | --- |
| [Secuencia naval, 31 de diciembre de 2026](https://x.com/danikkk_wqs/status/2138783255495131567) · [oEmbed de X](https://publish.twitter.com/oembed?url=https%3A%2F%2Fx.com%2Fdanikkk_wqs%2Fstatus%2F2138783255495131567) · [vista pública](https://api.fxtwitter.com/danikkk_wqs/status/2138783255495131567) | El autor atribuye el trabajo a GPT-6.3 Astra, Blender y Three.js durante 19 horas. Una grabación no permite verificar el desarrollo, el control del jugador, la técnica de animación ni la velocidad de renderizado. |
| [Publicación sobre el método, 27 de diciembre de 2026](https://x.com/danikkk_wqs/status/2136977256043905199) · [oEmbed de X](https://publish.twitter.com/oembed?url=https%3A%2F%2Fx.com%2Fdanikkk_wqs%2Fstatus%2F2136977256043905199) | Presenta el trabajo en fases y enlaza el artículo. Las valoraciones comerciales son del autor. |
| [Artículo sobre el estudio de cine 3D](https://x.com/i/article/2136872487270977536) · [texto en la vista pública del segundo mensaje](https://api.fxtwitter.com/danikkk_wqs/status/2136977256043905199) | Lectura del texto completo en el campo `tweet.article`, identificador `2136872487270977536`. Sus ejemplos ilustran el proceso. Los tiempos y costes de otras producciones no permiten presupuestar este simulador. |

**Alcance del análisis visual.** FFprobe identificó una pista de imagen H.264 de 87,144 s, 1272 × 720 y 30 fotogramas por segundo. Se inspeccionaron 44 muestras, una cada dos segundos, y cuatro intervalos a tres muestras por segundo con FFmpeg. Se midió la luma de la imagen cada décima con `fps=10,scale=318:180,signalstats`. La revisión fue por fotogramas, sin audio ni visionado continuo. Los resultados de sonido del juego necesitan una prueba independiente.

| Instante en la referencia | Qué se ve | Decisión para el simulador |
| --- | --- | --- |
| 8–12 s | Un costado cruza el fondo. La mano se mantiene cerca y hay agua en el hueco entre barcos. | Dejar una abertura entre rueda y jarcia por la que pasen la pila y la orilla a velocidades aparentes distintas. |
| 12–16 s | La mano acerca una fuente de luz al objeto. Tras el contacto llega el destello y después queda humo. | Separar el gesto de agarrar, el giro del aro y la respuesta del casco según el tiempo físico. El agua reacciona al barco, aunque la cámara mire a otro lado. |
| 41–45 s | La mirada sube siguiendo la jarcia y una tela tapa el campo. La luma media pasa de 140 a 20 entre 41,0 y 44,5 s. | La oclusión explica el cambio. En Rande aún entra luz por los lados. Conservar la lectura del compás y del horizonte al bajar la vista. Esa caída de luma sería excesiva aquí. |
| 50–54 y 56–60 s | Burbujas, línea de agua y dos reapariciones del mismo casco. Se vuelve a reconocer una escala en el costado. | En «Hombre al agua», mantener la misma banda y deriva al emerger. La ola decide cuándo se cruza la superficie. |
| 76–84 s | Al sumergirse, los brazos próximos y la silueta lejana pierden contraste a ritmos diferentes. | Conservar las manos legibles cerca de la cámara y atenuar antes el fondo según distancia y turbidez. |

## Del artículo a las pruebas

1. **Preparación y elección de herramienta, secciones 1–2.** Guardar la escena editable y los parámetros. Reservar Blender para comprobar forma, escala y articulaciones. Probar en Three.js el ángulo libre, el control táctil y el coste del material.
2. **Dirección y geometría, secciones 3–4.** Escribir lugar, hora, mirada, acción, luz y desgaste. Revisar en gris tres posiciones antes de dedicar tiempo a las texturas. En un juego hay que añadir la mirada contraria y el instante en que el jugador se para.
3. **Revisión y corrección, secciones 5–6.** Revisar movimiento, entorno y sonido por separado. Anotar el instante, cambiar una causa y volver a capturar ese tramo. La hoja de contacto sirve para localizar el fallo. Para juzgar inercia o sincronía hay que reproducir el intervalo.
4. **Continuidad, ejemplos y coste, secciones 7–9.** Acotar cada ensayo, guardar el punto de partida, comparar el mismo encuadre y medir tiempos en el equipo usado. Conservar la cámara y la semilla aunque cambie la calidad. Los recursos y las acciones del simulador son propios o cuentan con la procedencia recogida en [ASSETS](../ASSETS.md).
