# El camión que pasa por encima de la rueda

[![El entramado de la calzada y los tirantes de Rande después de la ampliación](../../rande-cimentacion/reflejo/rande-ampliado.jpg)](https://www.flickr.com/photos/juantiagues/42606824885/)

*Rande, 2018. [juantiagues](https://www.flickr.com/photos/juantiagues/42606824885/), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). El tráfico de la muestra se sintetiza en el juego.*

[Escuchar A y B en estéreo · WAV de 8,4 segundos](camion-42-ab.wav)

Prueba con auriculares. Sigue el tráfico desde la izquierda hasta la derecha mientras el Oceanis 34.1 pasa bajo Rande. Tras una pausa breve se repiten los mismos cuatro segundos. El cambio es sutil. La carretera entera sigue sonando en las dos tomas.

| Toma | En el archivo | Cómo orientamos el sonido | El carril cruza el centro |
| --- | --- | --- | --- |
| A | 0,0–4,0 s | Solo el rumbo horizontal de la mirada | A los 2,079 s del archivo |
| B | 4,4–8,4 s | También la inclinación de la cabeza durante la escora | A los 6,379 s del archivo |

![La voz del carril del camión 42 pasa por el centro a los 40,579 s con rumbo horizontal y a los 40,479 s al incluir la inclinación de la cabeza.](camion-42.svg)

El gráfico usa el **reloj de la travesía**. En B, el sonido del carril cruza el centro **99,2 ms antes**. El patrón mira hacia arriba y basta una inclinación pequeña para que una fuente elevada cambie de lado. El eje vertical va de −0,20 a +0,20 en el control de panorámica del carril del camión 42, a 6,55 m del eje de la calzada. En el WAV se oyen los seis carriles, así que el volumen total de los dos oídos puede igualarse en otro instante.

## Cómo lo medimos

Repetimos la entrada de `?experiencia=rande` a 60 pasos por segundo, al atardecer, con el viento de la ría y el abrigo del relieve. Tomamos el tramo de 38,50 a 42,50 s de la señal de carretera del propio juego. Conservamos el oleaje en la posición de la rueda y dejamos fuera el sonido del agua y del viento para distinguir los vehículos. Todo sucede en cubierta.

El [motor del puente](../../../../src/rande-audio.ts) calcula la distancia recorrida por el sonido y el movimiento de los vehículos en ambas pasadas. La única diferencia es si recibe la orientación completa de la cámara. El objetivo del carril atraviesa el centro a los 40,502 s en A y a los 40,394 s en B. La cadencia de actualización y el suavizado de Web Audio añaden 77 y 85 ms respectivamente. Medimos el paso por cero entre muestras consecutivas del control estéreo. Los tiempos son estimaciones de esa simulación.

El archivo reúne dos recortes originales del simulador sin música ni grabaciones externas, con 400 ms de silencio entre ellos. Aplicamos una entrada y salida de 12 ms por recorte y una sola ganancia para ambos canales de cada toma. Las dos dan −21,00 dBFS RMS y −18,8 LUFS integrados. Los picos reales son −7,0 y −7,2 dBTP. El WAV es PCM estéreo de 16 bits a 48 kHz. No se modificó el tiempo de ninguna pista.

## Repetir el ensayo

Desde la raíz de la rama con la [corrección de orientación](https://github.com/victor-cordoba/rias-sailing/commit/139ad9df4fef2f63432f4f9ca4a044e341d8db7e), usa Node.js 24, las dependencias del proyecto y Chromium. Si el ejecutable de tu sistema tiene otro nombre, define `CHROME_PATH` con su ubicación.

```sh
salida=$(mktemp -d)
export CHROME_PATH="${CHROME_PATH:-$(command -v chromium)}"
node --test tests/bajo-rande-abrigo.test.mjs tests/rande-audio-oido.test.mjs
node scripts/qa/rande-audio-ab.mjs "$salida"
```

El [guion](../../../../scripts/qa/rande-audio-ab.mjs) crea el WAV y el SVG en la carpeta de salida. Usa un solo Chromium sin gráficos y calcula el audio en memoria con `OfflineAudioContext`. La referencia usa Chromium 156 sobre Linux. Al repetir el ensayo en [41bafbe8](https://github.com/victor-cordoba/rias-sailing/tree/41bafbe8), el gráfico y los instantes de cruce coincidieron. El audio varió como máximo tres unidades de PCM de 16 bits en las 41 muestras afectadas de 806 400. Queda por contrastar con altavoces y auriculares en el iPad.
