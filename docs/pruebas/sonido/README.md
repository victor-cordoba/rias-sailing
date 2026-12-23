# Prueba de escucha

[Escuchar la secuencia de prueba](ria-y-motor.wav) · WAV mono, 17,1 s.

| Segundo | Qué suena |
| ---: | --- |
| 0 | Dos campanadas al tocar el altavoz con el juego en pausa. |
| 0,8 | Mar, estela y viento, 5,4 nudos con 12 de viento. |
| 3,8 | Silencio. |
| 4,3 | Gaspar a bordo. |
| 7,3 | Planeadora al ralentí y aceleración con aviso de patrulla. |
| 11,7 | Silencio. |
| 12,2 | Moto de agua al ralentí y aceleración. |
| 16,6 | Silencio. |

El grafo de [audio](../../../src/audio-output.ts) se ejecutó fuera del navegador con [Web Audio Engine](https://github.com/mohayonao/web-audio-engine) en V8, usando 44,1 y 48 kHz, dos canales, bloques de 128 muestras y mandos a 30 Hz. La copia de escucha se obtuvo del primer canal de la primera ejecución a 44,1 kHz promediando bloques de cuatro muestras consecutivas. Se comprobó cada pausa sobre la salida PCM, dejando 140 ms de margen. Tras separar las mezclas de la salida, las muestras de los tres silencios fueron cero. No hay música de terceros ni grabaciones del micrófono.

La prueba de escucha no acredita una salida acústica en un teléfono ni la política de reproducción de Safari. El control de volumen en el juego dibuja una barra a partir de las muestras de un analizador situado justo antes del destino.
