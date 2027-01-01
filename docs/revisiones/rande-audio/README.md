# El paso de dos camiones sobre el Oceanis

[![Tablero principal y ampliaciones del puente de Rande sobre la ría](../../pruebas/bajo-rande/fotos/rande-cajones.jpg)](https://commons.wikimedia.org/?curid=105304001)

*Fotografía de [HombreDHojalata](https://commons.wikimedia.org/?curid=105304001), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Mayo de 2021, después de la ampliación. La distancia entre el agua y la cara inferior del tablero condiciona el retardo. El sonido se sintetiza en el juego.*

Prueba del 1 de enero de 2027 en `codex/bajo-rande`, sobre la versión 0.41.0. [Dirección del plano](../../CINEMATIC_DIRECTION.md) · [Trayectorias](../../../src/rande-traffic.ts) · [Acústica](../../../src/rande-audio.ts) · [Mezclador](../../../src/seascape-audio.ts).

Desde Vigo, mirando al 95,32°, se oyen dos camiones a babor. Las frecuencias altas pierden fuerza al entrar bajo las vigas. El sonido grave se desplaza a estribor. Al salir, la respuesta breve de la cubierta desaparece antes que el tráfico. Al girar la cabeza media vuelta se invierten los lados.

Los 50 vehículos y sus tiempos son los de la [recreación del puente](../../../src/rande.ts). Se estiman distancia, retardo a 343 m/s, velocidad radial y dirección desde la cámara. Los vehículos se agrupan por potencia en seis carriles. Cuatro admiten camiones, cuyos motores tienen un pulso irregular de seis cilindros. La rodadura y los motores se sintetizan aquí, sin grabaciones ni descargas. Las dos fuentes mono a 12 kHz ocupan 312 000 bytes de muestras. Se crean al acercarse con sonido activo y se desconectan en pausa o al salir.

El primer rebote depende de la altura del oído y de la cara inferior del tablero. El segundo añade el recorrido entre el tablero y el nivel de la marea. El envío lleva el agua junto al casco, la estela, el motor del barco, la lluvia en cubierta, las salpicaduras, los golpes y la bocina. Se conserva la mezcla directa. Las cotas y la acústica son aproximaciones para el juego.

[Escucha cómo cambia el cruce de un camión al mirar hacia arriba](ab/) · Dos tomas comparables en estéreo y el gráfico de la inclinación de la cabeza.

## Repetir la escucha

Ejecuta el ensayo desde la raíz del repositorio con Node.js 24, las dependencias del proyecto y Chromium disponible en `CHROME_PATH`.

```sh
salida=$(mktemp -d)
node --experimental-strip-types --test tests/rande-audio.test.mjs
node scripts/qa/rande-audio.mjs "$salida"
ffmpeg -i "$salida/rande-paso.wav" -af ebur128=peak=true -f null -
```

El [ensayo](../../../scripts/qa/rande-audio.mjs) abre su propio servidor local. Produce `rande-antes.wav`, `rande-paso.wav` y `rande-audio.json`. Los dos WAV salen del mezclador del juego a 48 kHz y 16 bits en estéreo con la misma semilla y volumen 0,6. En el primero se omite el oído de Rande para aislar la contribución del puente. El ensayo también activa la salida de Web Audio con un clic de Playwright, comprueba el medidor y vuelve a pausar.

Para acompañar vídeo se añaden el JSON de cámara y la frecuencia de captura, por ejemplo `node scripts/qa/rande-audio.mjs "$salida" camara.json 24`. El JSON es una lista con un objeto por fotograma. Se guardan las coordenadas finales de cámara `x`, `y`, `z` en metros, el rumbo de la mirada `sight` en grados, el reloj `time` en segundos, `speed` y `wind` en nudos. Se admiten la marea `waterLevel` en metros, la potencia `engine` y el indicador de temporal `stormy`.

## Control de referencia

Chromium 156 de Cloud. Recorrido rectilíneo de control de 20 s, 24 fotogramas por segundo, 6,5 nudos, viento de 12 nudos, ojos a cota 2,05 m y marea cero. El eje del puente se cruza en el segundo 27,2 de juego, a los 10 s del archivo. La prueba de impulsos mantiene la cámara fija en el eje.

| Instante o condición | Resultado |
| --- | --- |
| Segundo 26,756 y 27,490 de juego | Los dos camiones cruzan el eje. El retardo de propagación hasta el oído ronda los 140 ms. |
| Segundos 7–8 y 12–13 del WAV | Al restar la toma de control, el canal izquierdo domina por 6,33 dB y luego el derecho por 6,26 dB. |
| Giro de 180° | Error máximo al intercambiar canales inferior a 0,000001 sobre escala unitaria. |
| Impulso bajo la losa a cota 47,55 m | Retornos a 265,29 y 542,56 ms, con menos de una muestra de error respecto al cálculo. |
| Sin activar, pausa, volumen cero, apagado | Pico cero en los cuatro intervalos. La salida vuelve en cada reanudación. |
| Salto a Vigo, mapas de Creus y Eivissa | Silencio del puente al alejarse. En ambos mapas mediterráneos se omite la acústica de Rande. |
| Medición de FFmpeg | Control a −21,7 LUFS y −10,6 dBTP. Paso a −20,5 LUFS y −9,7 dBTP. |

La primera escucha confundía la rodadura con el viento. Se añadió el pulso diésel y se repitió el intervalo de los dos camiones. Al abrir el intradós en el modelo se corrigió la altura del primer rebote. Queda contrastar la mezcla en Safari con altavoces y auriculares reales. La trayectoria de control sirve para comparar cambios de sonido y difiere de una travesía con oleaje y gobierno manual.

## Travesía de control de la 0.45

[Escuchar el ensayo estéreo de 20 segundos](travesia.mp3) · [Ver seis fotogramas de la calzada](../rande-vehiculos/#el-tráfico-de-rande-desde-el-agua)

En la selección de costa se repitió la prueba de sonido de `e089155c` con Chromium 156. La [prueba sin vídeo](../../../scripts/qa/rande-audio.mjs) recorre una trayectoria recta en 480 muestras de posición a 24 Hz. Al mirar en sentido contrario, la ventaja de 6,33 dB del canal izquierdo pasa al derecho, ahora de 6,26 dB. El retorno del primer impulso en el eje se midió a 265,29 ms. El pico de la mezcla del paso quedó en 0,328 sobre 1. Estas medidas describen el WAV original de 48 kHz. El enlace ofrece una copia a 160 kbit/s.

La mezcla del juego sigue al oyente de la cámara que elige quien navega. El fragmento es una demostración hecha en el navegador, sin grabaciones del tráfico real.
