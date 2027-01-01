# Doce miradas desde el agua

[Las doce vistas con fotografías](pruebas/bajo-rande/vistas/) · [Cámaras](pruebas/bajo-rande/puntos.json) · [Método de trabajo](PHOTOREALISM.md) · [Créditos de las fotografías](ASSETS.md)

| Punta de Monteferro desde Baiona | Monteferro desde el Oceanis, mirando al 020° |
| --- | --- |
| [![Monteferro, con el saliente rocoso a la izquierda y las casas a la derecha](pruebas/bajo-rande/fotos/monteferro.jpg)](https://commons.wikimedia.org/?curid=170672364) | [![Silueta de la península, arbolado y mar de tarde](pruebas/bajo-rande/vistas/monteferro.webp)](pruebas/bajo-rande/vistas/monteferro.webp) |

*Fotografía de [Joseolgon](https://commons.wikimedia.org/?curid=170672364), julio de 2025, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El juego mira desde la bahía con los ojos a 2,67 m. La cámara de tierra está más alta.* Comprobar dónde se rompe el perfil de las copas y dónde empieza la franja de viviendas. En el juego los árboles de la cresta quedan muy separados y tienen alturas demasiado parecidas. La [comparación de San Simón](VISUAL_REFERENCES.md) sí incluye una calibración del encuadre.

## Selección de costa y travesía de la 0.45

[Registro de investigación con todos los ensayos de cámara](https://github.com/victor-cordoba/rias-sailing/blob/7b4436ec/docs/VISUAL_QA.md) · [Prueba de mar del proyecto](../VISUAL_QA.md)

El registro del 1 de enero de 2027 distingue las pruebas de `codex/bajo-rande` de lo comprobado en `codex/costa-vigo` sobre la 0.44. En esta entrega se conserva la cámara de rueda publicada. Los ensayos de manos, encuadre sumergido y montaje se pueden revisar en la rama de investigación.

| Cuándo | Problema y causa | Intervención y versión | Evidencia y estado |
| --- | --- | --- | --- |
| Al regresar a una ortofoto en Roses o Eivissa | La textura prestada podía tener niveles de compresión incompatibles. Una carga tardía gastaba memoria de primer plano incluso a distancia. | `6d1bd60e`. Separar tamaño, formato y niveles. Al alejarse queda una copia de 384 px y la imagen de carta conserva su detalle. | [Dos comparaciones con el PNOA](revisiones/rande-integracion/ortofotos/). En el ensayo de alternancia forzada no hubo errores ni avisos en WebGL 2 o WebGPU en ninguno de los tres mapas. |
| Al pausar frente a Cangas | Algunas manzanas se quedaban vacías si la primera petición del edificio fallaba. | `742a37f1`. Volver a pedir la celda sin duplicar edificios. | [Antes, después y foto de la orilla](revisiones/rias-horizonte/carga/). Comprobado con una respuesta 503. |
| En el eje al pie de Rande | El reflejo se deslizaba como una placa plana sobre las crestas. | `f291c09c`. Calcular el rayo reflejado en la normal del agua y conservar la sombra de la carretera por separado. | [Comprobación por silueta](../scripts/qa/rande-espejo-medidas.mjs). La comparación entre máscaras está en la ficha del reflejo. |
| A los 28,21 segundos del ensayo de tráfico | La cabina del camión se confundía con la caja y no seguía la pendiente. | `9ddb8c48`. Orientar el bastidor y los faros con la carretera. | [Seis muestras de movimiento, día y noche](revisiones/rande-vehiculos/). La prueba sigue la puerta en intervalos de 1/12 s. |
| A ambos lados de la vertical, en el ensayo de audio local | El motor y el eco tenían que cruzar en el orden de los vehículos visibles. | `e089155c`. Seis carriles con retardo por distancia y reflexión independiente en la lámina de agua. | [Escuchar 20 s de la mezcla estéreo](revisiones/rande-audio/travesia.mp3). Al invertir la mirada, la diferencia de nivel entre canales pasa de +6,33 a −6,26 dB. El primer retorno de la prueba de impulsos llega a 265,29 ms. |

El fragmento de audio se generó con [Web Audio](../scripts/qa/rande-audio.mjs) en Chromium 156 a 48 kHz. La posición del oyente sigue una trayectoria sintética de prueba. El MP3 se codificó desde el WAV del ensayo, con señales propias del simulador. Los tiempos de los ecos y los niveles se midieron antes de la compresión. Los tiempos de GPU por software no son mediciones de un iPad.
