# A bordo entre Rande y Rodas · 0.47.0

[Pasar bajo el puente](https://sailing.victorcordoba.com/?experiencia=rande) · [Adrizar el Láser](https://sailing.victorcordoba.com/?modo=vuelco) · [Las 71 vistas anteriores](../galeria/0.45.0/) · [La galería de esta entrega](../../galeria/)

## Entre las dos orillas

Fíjate en los bloques bajos que asoman por delante de las patas del puente. El agua pasa entre la base de cada pilono y sus defensas. [La vista desde el vano](../../revisiones/rande-cimentacion/reflejo/) permite distinguirlo de cerca.

[![Los dos pilonos de Rande, sus tirantes y los accesos sobre el mar](../bajo-rande/fotos/rande-cajones.jpg)](https://commons.wikimedia.org/?curid=105304001)

*Rande tras la ampliación, mayo de 2021. [HombreDHojalata](https://commons.wikimedia.org/?curid=105304001), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). El fotógrafo mira desde Domaio. En el juego nos acercamos a cada orilla con los prismáticos.*

| Domaio · pilono norte | Redondela · pilono sur |
| --- | --- |
| [![Vista del pilono norte desde la cubierta en el juego](pilono-norte.webp)](pilono-norte.webp) | [![La ladera y el pilono sur al girar los prismáticos](pilono-sur.webp)](pilono-sur.webp) |

A 1194 × 834 se puede señalar cada pilono por separado. Comprueba los cables, la base y la línea de agua. A la izquierda de la base de Redondela, el mapa de este ensayo aún necesita más detalle junto a los árboles. [La diferencia entre el ojo y el oído al girar la cabeza](../../revisiones/rande-audio/ab/).

## Por qué había desaparecido el patrón

El patrón seguía a bordo. Con la botavara a +24°, la mayor y la botavara cruzaban la línea de visión de **Tripulante**. La nueva cámara tiene en cuenta la banda donde se sienta el patrón y el espacio que ocupa la mayor al curvarse.

| Motor | 0.45.0 | 0.47.0 |
| --- | --- | --- |
| WebGL 2 | [![La botavara y la mayor ocultan al patrón](../0.45.0/camara-gl-ilca-crew-24.jpg)](../0.45.0/camara-gl-ilca-crew-24.jpg) | [![El patrón, la caña y la popa con el nuevo encuadre](camara-gl-ilca-crew-24.jpg)](camara-gl-ilca-crew-24.jpg) |
| WebGPU | [![El mismo fallo en el segundo motor](../0.45.0/camara-gpu-ilca-crew-24.jpg)](../0.45.0/camara-gpu-ilca-crew-24.jpg) | [![El asiento y el timón quedan a la vista en WebGPU](camara-gpu-ilca-crew-24.jpg)](camara-gpu-ilca-crew-24.jpg) |

Cuatro capturas verticales de 390 × 844. En el Láser la escora es de 14°, con 13 nudos de viento y 5,5 de velocidad. La prueba congela la maniobra en el segundo 2,4. [Prueba de cámaras](../../../scripts/cameras.mjs) · [La otra banda y el salto de Gaspar](../../revisiones/laser-camaras/).

## Coger la orza y recuperar la rueda

| Láser · adrizar desde el agua | Oceanis · gobernar desde la bañera |
| --- | --- |
| [![A flote junto al casco invertido, alcanzando la orza](adrizar.webp)](adrizar.webp) | [![La rueda del Oceanis girada en la prueba de flota](giro.webp)](giro.webp) |

En el ejercicio del Láser se provocó el vuelco y se nadó hasta la orza para adrizar y volver a bordo. En el Oceanis se probó el giro con el dedo en el mando y en la rueda del barco. También se comprobó el giro en pausa. [Guía de maniobras](../../JUGAR.md).

## Del arenal de Rodas a la boca del Lagares

| Rodas desde la playa | Rodas a través de los prismáticos |
| --- | --- |
| [![La franja de arena y el arbolado de Rodas vistos desde la orilla](../bajo-rande/fotos/rodas.jpg)](https://commons.wikimedia.org/?curid=48695675) | [![Un velero fondeado ante la arena y el pinar en el simulador](boyas-rodas.webp)](boyas-rodas.webp) |

*Islas Cíes, 16 de agosto de 2013. [Iago Casabiell González](https://commons.wikimedia.org/?curid=48695675), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Sirve para contrastar la arena clara, el borde de los pinos y el agua somera. Cambian el punto de vista y la luz.*

En la otra orilla de la ría, dos toallas parecían flotar. El objetivo de la cámara estaba metido en la arena. [La foto aérea del Lagares y las dos tomas del Láser](lagares.md) muestran dónde estaba el error. Ahora se comprueba que el ojo y el barco estén despejados antes de disparar.

## El cartel de Fariña Express

| Mientras se abre el telón | Después de la apertura |
| --- | --- |
| [![Primera foto del cartel oscurecido por la transición](farina-telon.jpg)](farina-telon.jpg) | [![Sito y el rótulo de Fariña Express con la transición acabada](../../galeria/farina-entrada.jpg)](../../galeria/farina-entrada.jpg) |

La toma se hacía al aparecer la pantalla, mientras todavía se abría el telón. [El fotógrafo de la galería](../../../scripts/galeria/juego.mjs) espera a que termine el movimiento. El juego conserva su transición.

## Repetir las pruebas

[Quince tomas en WebGPU y dos perfiles de costa reales](webgpu/) · [Guía de publicación](../../PUBLICAR.md) · [Revisión de imagen y sonido](../../VISUAL_QA.md) · [Fuentes fotográficas](../../ASSETS.md)

La compilación `bdcd7e56197b` pasó TypeScript, las 1.300 pruebas de Node y la comprobación de Vite. Las once pruebas en WebGL 2 produjeron 308 imágenes. Inicio, tripulación y cámaras en WebGPU aportaron otras 61. Se revisaron en hojas de contacto, con los detalles de los fallos por separado.

La primera pasada de flota perdió el contexto WebGL mientras se ejecutaban varios navegadores en Cloud. Se repitió la prueba entera, con menos carga y las mismas comprobaciones. Terminó sin errores y dejó 56 capturas. No se ha verificado la recuperación automática de aquella partida. Chromium por software permite comprobar las imágenes y los gestos. La respuesta y los tiempos de fotograma en Safari, iPad y iPhone siguen pendientes de medición en el dispositivo.
