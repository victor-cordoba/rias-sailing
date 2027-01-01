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
| En el eje al pie de Rande | El reflejo se deslizaba como una placa plana sobre las crestas. | `f291c09c`. Calcular el rayo reflejado en la normal del agua y conservar la sombra de la carretera por separado. | [Comprobación por silueta](../scripts/qa/rande-espejo-medidas.mjs). [Comparación en siete vistas](revisiones/rande-espejo/). |
| A los 28,21 segundos del ensayo de tráfico | La cabina del camión se confundía con la caja y no seguía la pendiente. | `9ddb8c48`. Orientar el bastidor y los faros con la carretera. | [Seis muestras de movimiento, día y noche](revisiones/rande-vehiculos/). La prueba sigue la puerta en intervalos de 1/12 s. |
| A ambos lados de la vertical, en el ensayo de audio local | El motor y el eco tenían que cruzar en el orden de los vehículos visibles. | `e089155c`. Seis carriles con retardo por distancia y reflexión independiente en la lámina de agua. | [Escuchar 20 s de la mezcla estéreo](revisiones/rande-audio/travesia.mp3). Al invertir la mirada, la diferencia de nivel entre canales pasa de +6,33 a −6,26 dB. El primer retorno de la prueba de impulsos llega a 265,29 ms. |
| Sexta combinación al pasar del J/80 al Oceanis de regata | El muestreador perdía una textura y podía quedar la imagen anterior. | `ae6f0c34` conserva las dos caras al cambiar de tinta. `79c6a5bb` detiene la galería si falla la captura. | [Doce cambios en cada uno de tres recorridos y dos fotos reales](revisiones/rande-integracion/panol/). Superado. |
| Cámara fija en el dique de Rodas | En `60889536` variaban 15 píxeles entre controles. A 64 m se mezclaban escalas de textura en la estimación del detalle. | `3140ccfc` calcula el detalle dentro de cada escala. | [Foto real, detalle y repetición](revisiones/rande-integracion/cies/). Diferencia cero en los ocho pares de cada motor. |
| Vuelco del ILCA, desde el aviso hasta volver a bordo | Confirmar que la pausa no permite seguir nadando y que el patrón vuelve por la borda después de adrizar. | [Dos fotografías reales y el ejercicio](pruebas/0.45.0/#volcar-y-volver-a-bordo) de `4a89f978`. | Recorrido táctil completo en WebGL 2 y entrada al agua en WebGPU. Ambos por software. |
| Visita de Gaspar en el ILCA, 8,43 s | La cámara de Amura coincide con la trayectoria sobre la roda y el cuerpo ocupa toda la imagen. | [La foto de Gaspar y las tres proas](pruebas/0.45.0/#el-salto-de-gaspar). Detectado en la 0.45.0 en `4a89f978`. | Pendiente en [la rama de cámara](https://github.com/victor-cordoba/rias-sailing/tree/codex/bajo-rande). Afecta a este encuadre del salto. |
| Tripulante del ILCA, al abrir con botavara a +24° | El plano inicial de la cámara corta la mayor y la botavara. A −24° se ve la cara. | [Mismo fallo con WebGL 2 y WebGPU](pruebas/0.45.0/#la-botavara-delante-del-rostro) en `4a89f978`. | Ajuste de la banda y la altura pendiente en la rama de cámara. |

El fragmento de audio se generó con [Web Audio](../scripts/qa/rande-audio.mjs) en Chromium 156 a 48 kHz. La posición del oyente sigue una trayectoria sintética de prueba. El MP3 se codificó desde el WAV del ensayo, con señales propias del simulador. Los tiempos de los ecos y los niveles se midieron antes de la compresión. Los tiempos de GPU por software no son mediciones de un iPad.
