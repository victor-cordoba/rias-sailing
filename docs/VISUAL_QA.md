# Doce miradas desde el agua

[Las doce vistas con fotografías](pruebas/bajo-rande/vistas/) · [Cámaras](pruebas/bajo-rande/puntos.json) · [Método de trabajo](PHOTOREALISM.md) · [Créditos de las fotografías](ASSETS.md)

| Punta de Monteferro desde Baiona | Monteferro desde el Oceanis, mirando al 020° |
| --- | --- |
| [![Monteferro, con el saliente rocoso a la izquierda y las casas a la derecha](pruebas/bajo-rande/fotos/monteferro.jpg)](https://commons.wikimedia.org/?curid=170672364) | [![Silueta de la península, arbolado y mar de tarde](pruebas/bajo-rande/vistas/monteferro.webp)](pruebas/bajo-rande/vistas/monteferro.webp) |

*Fotografía de [Joseolgon](https://commons.wikimedia.org/?curid=170672364), julio de 2025, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El juego mira desde la bahía con los ojos a 2,67 m. La cámara de tierra está más alta.* Comprobar dónde se rompe el perfil de las copas y dónde empieza la franja de viviendas. En el juego los árboles de la cresta quedan muy separados y tienen alturas demasiado parecidas. La [comparación de San Simón](VISUAL_REFERENCES.md) sí incluye una calibración del encuadre.

## Qué impedía ver el paso de Rande

Revisión del 1 de enero de 2027 en `codex/bajo-rande`. Los tiempos de una **escena** pertenecen al reloj del juego. Los de un **plano** se cuentan desde la primera imagen exportada. Las fotos indican forma, escala, luz o movimiento según la leyenda. Se conservan las diferencias de estación, tiempo y perspectiva.

| Instante | Qué se veía y por qué | Intervención y prueba | Estado |
| --- | --- | --- | --- |
| Escena, 27 s, 97 m antes del puente | En el mando Rueda, la espalda del patrón tapaba el puesto. Se usaba la cámara de popa. | Ojos en el puesto de estribor, horizonte compensado y control del recorte de la cabeza en [`eb5c9df9`](pruebas/bajo-rande/). | Comparado de tarde y al ponerse el sol. Pendiente de valoración del propietario. |
| Escena, 27 s, al girar el timón | Faltaba la referencia del compás. Al cambiar de patrón, algunos dedos atravesaban el aro. | Bitácoras [`1c9f34b5`](revisiones/rande-consola/), contacto y relevo de [seis patrones en `1b9d8415`](revisiones/rande-manos/). | Verificado con arcilla, luz diurna y manos en movimiento. Falta revisar con el propietario. |
| Aproximación y paso por el eje | Poca profundidad bajo el tablero y pilonos bajos. Se había medido desde el mar una cota que parte del cimiento. | [Entramado en `adc02bdd`](revisiones/rande-estructura/) y [cota de coronación en `845cf804`](revisiones/rande-cotas/). | Comparado con el alzado y con fotos anteriores y posteriores a la ampliación. |
| Escena, 156 a 217 m después del eje | Con el sol bajo, la luz continuaba iluminando la cubierta tras entrar en la sombra geométrica. Tampoco se percibía el tráfico por encima. | [Proyección del tablero en `be180206`](pruebas/bajo-rande/#la-sombra-llega-más-tarde) y [tráfico, oclusión y retorno en `63943b97`](revisiones/rande-audio/). | Entrada y salida visibles. Revisar la continuidad con un segundo plano desde la rueda. |
| Plano, 5,567 s, al alzar la vista a estribor | La ladera se leía como una mancha. Los tejados apoyaban mal y faltaban copas y sombras junto a las casas. | [Cubiertas en `f6d32520`](revisiones/rande-tejados/), [copas en `dadf0839`](revisiones/rande-arbolado/), [bases en `c19c411d`](revisiones/rande-contacto/). | Mejor lectura cerca. Sigue pendiente el contraste de la orilla opuesta. |

## Tres revisiones del mismo plano

[Fotogramas y guion de rodaje](revisiones/rande-video/) · [Ensayo de sonido sin imagen](revisiones/rande-audio/). El plano de 18 s contiene 540 imágenes a 30 por segundo. La revisión visual se hizo en fotogramas seleccionados y hojas de contacto. La comprobación automática recorre el archivo completo.

1. **Movimiento.** Desde 0,000 s hasta 5,567 s, seguir la rueda, el paso de la mano y el giro de la mirada hacia la mayor. Se aisló el máximo cambio de luz en el fotograma 167. Coincide con la entrada del tablero en cuadro. No se ha usado ese cambio como medida de rendimiento.
2. **Entorno.** A 5,567 s y al cruzar el eje, seguir las diagonales del entramado, la continuidad de las cuatro teselas y las fachadas. Las [fotos de la plataforma de Coto Wagner](revisiones/rande-cargadero/) guiaron la siguiente corrección. El paso de 18 s se rodó antes de esa reforma, en `1c9f34b5`.
3. **Sonido.** En el WAV de prueba, comparar 7–8 s con 12–13 s. Al restar la toma sin vehículos, domina primero la izquierda por 6,33 dB y después la derecha por 6,26 dB. Se corrigió la atenuación del trayecto oblicuo por la losa. El MP4 con la última mezcla dio −20,9 LUFS y −10,7 dBTP. Queda la escucha en altavoces reales de tableta y teléfono.

## Incidencias de la serie geográfica

| Lugar e instante | Causa y resultado | Estado |
| --- | --- | --- |
| Cangas hacia Vigo, inicio y actualización 148 | El caserío entraba por distancia, una celda por actualización. Se conserva la cámara y se deja completar la carga antes de comparar materiales. [La foto desde el dique](pruebas/bajo-rande/fotos/cangas-vigo.jpg) da una referencia para el perfil. | Medir también cuántas actualizaciones tarda en verse la primera fachada, sin esperar. |
| Rande al volver de Baiona, en cuanto acaba la descarga | Una textura ASTC podía recibir una foto RGBA. La tarjeta conservaba la costa anterior. [Comparación con la ortofoto en `9fa0f4e8`](revisiones/rande-texturas/). | Reproducción controlada en los dos motores, con y sin compresión. |
| Cíes, 27 s, a 1,25 m bajo la superficie media | La obra viva se recortaba sobre un plano gris. El material del mar estaba pensado para mirarlo desde arriba. [Captura inicial](pruebas/bajo-rande/vistas/sumergida.webp). | Abierto. Comprobar quilla, timones, fondo, borde de refracción, inmersión y regreso a cubierta. |

## El orden de llegada también cuenta

| Momento · 1 de enero de 2027 | Problema y causa | Corrección y evidencia | Estado |
| --- | --- | --- | --- |
| Primer dibujo en pausa tras retrasar 19 archivos en Cangas | La cámara se detenía antes de que llegasen los edificios y se quedaba sin casas. | [a8f1b0c8 y control de pausa](revisiones/rias-horizonte/caserio/). Dos dibujos de actualización muestran 146 mallas. Los cuatro paneles comprobados conservan su contador. | Verificado en la lonja. Revisar la cámara libre con el menú de cine. |
| Tras visitar Rodas, al mirar a Monteferro y luego a Vigo | El giro de una roca se aplicaba a las copas nuevas. | [b43895c8, rutas y fotografía](revisiones/rias-horizonte/monte/). En Monteferro quedan cero giros heredados de 37 814 y en Cangas cero de 87 417. | Reproducido y corregido en WebGL 2. |
| Cangas y Náutico con el horizonte ya cargado | El monte y los barrios tenían el mismo tono a distancia. | [6eb700e6, cinco comparaciones](revisiones/rias-horizonte/monte/). Se usan la densidad real de arbolado y las cubiertas. En las muestras de cielo y agua la diferencia es cero. | Prueba visual en ambos motores. Las copas aún se repiten de cerca. |
| Segunda pintura de un mismo fotograma en Baiona | El contador omitía 29 dibujos y 208 025 triángulos de la sombra del Oceanis. | [Guion](../scripts/qa/rande-referencias.mjs). Se espera un fotograma del navegador antes de medir. En la prueba WebGPU vuelven los 107 dibujos y 595 mil triángulos redondeados. | Es una corrección de medida. No se ha acelerado el render. |

## De cubierta al agua en Rodas

| Instante en la prueba | Qué se observó y por qué | Cambio y versión | Evidencia y estado |
| --- | --- | --- | --- |
| Inicio y parada, ocho vistas por motor | WebGPU avisaba al enviar la base del tripulante y la estela sin índices. | En `dd0cfff1` cada lote se oculta mientras está vacío. Se conservan las sombras y los objetos hijos. | [Revisión desde el agua](revisiones/rande-inmersion/). WebGPU pasa de 150 a 147 dibujos en reposo y de 100 a 98 en tres vistas desde la rueda, con JPEG idénticos en esas tres. Al arrancar vuelven los 7.545 índices de espuma. Repetido en WebGL 2. |
| Segundo 27, a 60, 34 y 1 mm de la cresta | Una distancia única para todo el ojo dejaba una banda gris, teñía el cielo y aclaraba la arena. | En `e3a9e52f` se calculan las cuatro esquinas y el recorte de la cara superior e inferior. | [Tres pares de fotos](revisiones/rande-inmersion/#cuando-media-lente-está-en-el-agua). Diez alturas de control superadas al bajar en WebGL 2 y al subir en WebGPU. |
| 2,21 s de la toma | La quilla parecía separada del casco. | Se midió el primer cruce real de la malla de agua en la columna al 40 % del ancho, sin alterar la quilla. | [Vídeo](revisiones/rande-inmersion/inmersion.mp4). La cresta pasa a 5 cm de la cámara en la fila al 55 % de la altura. Oclusión comprobada en el fotograma 53. |
| 2,50 y 2,54 s | Una cuadrícula cortaba la luz bajo la ola al restar coordenadas lejanas en precisión simple. | En `d531d8b4` el rayo se orienta desde el espacio de la cámara. | [Detalle del fotograma 61](revisiones/rande-inmersion/luz-61.webp). En el mismo recorte quedan tres cambios aislados por fotograma frente a 661 y 454. Medido en JPEG de WebGL 2. |
| Del aire al agua y vuelta | El oído permanecía en cubierta aunque la cámara se sumergiera. | En `be3ed2af` manda la misma altura sobre la ola que en la imagen. | [Medición a dos frecuencias](revisiones/rande-inmersion/#el-oído-baja-con-el-ojo). Comprobado en Chromium a 44,1 y 48 kHz. Pendiente escuchar en el dispositivo. |

La revisión de movimiento y luz de los cuatro segundos se hizo sobre hojas de contacto de los 96 fotogramas y recortes. El sonido se midió en la señal. La [comparativa con fotos reales](revisiones/rande-inmersion/#mirar-desde-abajo) muestra qué luz se buscaba.

## Bajo las naves de Cangas

| Instante | Observación y causa | Cambio y versión | Evidencia y estado |
| --- | --- | --- | --- |
| 27 s, lateral de la galería | Con el nuevo revoco, un muro que coincidía con el límite de dos acabados alternaba de textura. | Se ocultó el cambio 35 mm detrás de la bajante en `110e68d4`. | [Foto, recortes y materiales](revisiones/cangas-salgueiron/acabado/). Comprobadas tres cámaras y las cuatro descargas de proximidad. |
| 27 a 27,3 s, a 4,5 m del muro | Las dos manchas claras de la foto de 2013 faltaban y las bocas quedaban desplazadas. | Se contrastaron tres vuelos. La escorrentía de `0b4bb609` busca el primer cruce de su trayectoria con la ola o el talud. | [Instantes, marea y cielo](revisiones/cangas-salgueiron/desagues/). Ocho vistas conjuntas por motor a 960 × 640 sin avisos. Queda visible el cambio de pendiente en el plano más corto. |

## Cómo repetirlo

Ejecutar en dos directorios vacíos desde la raíz, con Node 24, las dependencias de `npm ci` y la ruta del navegador en `CHROME_PATH`. Se puede añadir el nombre de una o varias vistas al final.

```sh
WEBGPU=0 PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/rias-gl
WEBGPU=1 PINTADAS=3 node scripts/qa/rande-referencias.mjs /tmp/rias-gpu
ASENTAR=0 PINTADAS=5 node scripts/qa/rande-referencias.mjs /tmp/rias-inicio cangas-vigo
```

El [guion](../scripts/qa/rande-referencias.mjs) registra el SHA, los cambios locales en código y recursos, motor, tamaño, calidad, ojo en metros, coordenadas geográficas, dirección, campo vertical, hora UTC, viento, barco, marea, reloj, avisos y carga. El eje X apunta al este y Z al sur. La posición del barco y la del ojo pueden diferir. Las vistas fijas apartan el casco del encuadre salvo si se indica su posición.

Para comparar una ladera se realizan por defecto 148 actualizaciones de carga sin dibujar los pasos intermedios. Después se vuelve a dibujar con el motor real. El reloj del mar queda fijo. La serie de arranque usa cero pasos adicionales. Revisar los recuentos de casas y fotos de cada JSON antes de atribuir una diferencia al color o al relieve. **Ninguna de estas tomas mide los fotogramas por segundo de Safari**. La fluidez en M3, iPad y iPhone se evalúa en esos equipos.

## El hueco de Domaio

[![La sombra de la pila en Domaio y el agua junto a la defensa en el PNOA de 2023](revisiones/rande-cimentacion/vuelos/domaio.jpg)](revisiones/rande-cimentacion/fuentes.md)

*PNOA julio de 2023, © IGN y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [SCNE](https://www.scne.es/).*

A los 27 s, desde `canal` y `huella`, el terreno interpolado en `79e13e51` une la pila norte y su defensa NE. [Los vuelos, la arcilla y las dos cámaras](revisiones/rande-cimentacion/) muestran el hueco. Se corrigen 26 vértices al cargar la superficie en `f89d5de6` y se mantienen los contactos contra los chaflanes. Verificado desde seis posiciones tanto en WebGL 2 como en WebGPU. En `coronacion` queda un cajetín con poco detalle sobre la defensa y falta su sombra de contacto. Seguimiento abierto para las balizas.

## El peldaño y el destello de Rande

| Instante y versión | Qué se ve | Cambio y evidencia | Estado |
| --- | --- | --- | --- |
| Mediodía, 27,00 s, `47072191` | En Domaio el último peldaño toca el agua. El primer modelo extrapolaba la escala hasta el pie sumergido. | [Fotografía de 2021, antes y después](revisiones/rande-cimentacion/balizas/). En `37aa712b` la base de los montantes pasa a 1,42 m y quedan 11 peldaños. | Revisado en ambos motores. La cota depende de la marea de la fotografía. |
| Mediodía, 27,00 s, `47072191` | La antigua pasarela dejaba un rectángulo oscuro sobre el frente. | La huella pasa a ser una [mancha que sigue la junta](revisiones/rande-cimentacion/balizas/#la-superficie-a-la-luz-del-día) en el mismo material de hormigón. | Revisado en `37aa712b`. |
| Noche, 27,12 y 27,62 s, `37aa712b` | Desde la entrada, las luces apenas ocupan unos píxeles. Una mirada al plano general puede confundirlas con tierra. | [Seis parejas por motor](revisiones/rande-cimentacion/balizas/#dos-instantes-de-la-misma-noche), cuatro a distancia y dos cerca. Se comprueban el aumento en el canal de color del destello y el tinte del halo. | Pasan WebGL 2 y WebGPU por software. Pendiente la fase real. |
