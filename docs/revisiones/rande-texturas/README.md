# La foto que llegaba a Rande

El 1 de enero de 2027 se reprodujo el aviso de navegación de `95c33c78` en una copia de la 0.42.0. Se provocó un fallo de `createImageBitmap` en cuatro de ocho paradas. Es una forma controlada de activar la ruta sin compresión. Se desconoce qué impidió comprimir la foto cuando se vio el aviso original.

| Antes, al volver de Baiona | Con el préstamo corregido | [Ortofoto de referencia](../../../public/geodata/6-2.webp) |
| --- | --- | --- |
| ![Monte y costa al sur de Baiona](anterior.jpg) | ![Estrecho de Rande en la textura de la tarjeta](actual.jpg) | ![Tesela del estrecho en el archivo de la carta](../../../public/geodata/6-2.webp) |

En el último cambio de zona, la tarjeta seguía mostrando la tesela [2-7](../../../public/geodata/2-7.webp). La carta ya tenía la 6-2. Las dos vistas de control son de WebGL 2, con el norte arriba y la textura extendida sobre un cuadrado sin luces. En 384 × 384 píxeles, el error absoluto medio frente a la foto de la carta bajó de 35,12 a 0 en la escala de 0 a 255. Se mide cada canal RGB antes de guardar los JPEG.

Obra derivada de PNOA Máxima Actualidad, © Instituto Geográfico Nacional de España y Xunta de Galicia, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · scne.es. [Fuentes](../../../GEODATA.md) y [preparación de las teselas](../../../scripts/costa/relieve/teselas.py). Cada cuadro cubre 4.096 m de lado. El relleno uniforme sobre el mar pertenece al tratamiento de la foto. En la partida lo cubre el océano simulado.

## Qué ocurría

Three.js 0.180 reserva un formato al subir la textura por primera vez. Una foto ASTC de 1.536 × 1.536 pierde su copia en memoria después de la subida. Si una nueva foto sin comprimir ocupaba ese mismo hueco, los once niveles antiguos se intentaban subir con cero bytes. De ahí `glCompressedTexSubImage2D` y `GL_INVALID_VALUE`. El nivel principal necesita 2.359.296 bytes y el de un píxel ocupa un bloque de 16 bytes. En sentido contrario, WebGPU llegaba a lanzar una excepción en `_copyCompressedBufferToTexture` al buscar el ancho del bloque de un formato RGBA.

El [almacén de fotografías](../../../src/photo-pack.ts) separa las reservas por formato, ancho, alto y cantidad de niveles. Al volver, si faltan huecos compatibles, crea una textura limpia. La [costa gallega](../../../src/terrain.ts) mantiene los mismos umbrales de carga, detalle y distancia. Se conservan tanto la imagen de la carta como las texturas que siguen en uso.

## Revisión de los tres mapas

Ensayo en Chromium 156.0.8078.79 con SwiftShader. El [guion](../../../scripts/qa/rande-terrain.mjs) mueve la carga del terreno entre los centros de tres teselas. Visita A, B, A, B, C, B, A y B. Recoge las fotos del centro y de sus vecinas a menos de 4.900 m. Compara cada destino con la imagen que usa la carta, leída con el mismo filtro en la GPU. En la segunda, tercera, sexta y octava parada provoca la pérdida del bitmap intermedio.

| Mapa y teselas A, B y C | Niveles con error en WebGL 2 antes | Niveles ASTC comprobados por motor después | Mayor error medio de color después | Reservas al final y tamaño de los niveles |
| --- | ---: | ---: | ---: | ---: |
| Baiona, Rande y Cíes · 2-6, 6-2, 1-4 | 198 | 154 | 1,43 | 13 · 82 MiB |
| Cap de Creus · 1-3, 4-1, 1-0 | 143 | 143 | 2,38 | 8 · 60 MiB |
| Ibiza y Formentera · 6-6, 5-10, 2-4 | 176 | 165 | 0,76 | 9 · 63 MiB |

En la base de WebGL 2 se intentaron subir 473 niveles vacíos. Otros 44 fallaron al volver de RGBA a ASTC. Con la corrección, cada motor comprobó 88 cargas de fotografías en 24 paradas, sin errores de subida. Las imágenes sin comprimir coincidieron píxel a píxel. Se rechazaron las primeras lecturas vacías de WebGPU obtenidas con `drawImage`. La prueba guarda el dibujo antes de presentarlo y comprueba el contraste de los dos cuadros.

La suma de MiB incluye solo los niveles de las texturas principales de las teselas. Se calcula con los bloques de 4 × 4 o los cuatro bytes por píxel RGBA. Excluye la alineación del dispositivo, las copias de referencia, el mosaico general y el resto de la escena. Mantener reservas de ambos formatos tiene coste. En estas rutas el número de reservas dejó de crecer después de la quinta parada.

En `codex/bajo-rande`, con el préstamo de `9fa0f4e8`, se repitió la ruta gallega en ambos motores con tres configuraciones. Sin fallo inducido se reservaron ocho texturas, unos 22 MiB y 352 subidas de nivel ASTC por motor. Con `texturas=enteras` fueron también ocho, unos 88 MiB y ninguna subida ASTC. En el caso mixto se confirmaron las trece de la tabla. Las seis pruebas de navegador y las treinta de Node pasaron.

Las filas mediterráneas son una prueba en una copia aislada de `95c33c78` con el mismo préstamo en [far-land.ts](../../../src/far-land.ts). Su conexión en la rama compartida queda pendiente del turno de navegación. Falta contrastar el resultado en hardware Apple.

## Fotos que terminan de cargar lejos del barco

En una segunda prueba se pidieron Baiona, Cíes y Rande seguidas, antes de que respondiera la primera petición. Al detener el barco en Rande, las once fotos quedaban asignadas a tamaño completo. Seis correspondían a lugares a más de 6.800 m. El terreno no volvía a comprobarlas hasta recorrer 64 m. Con el barco quieto se quedaban así indefinidamente.

El terreno registra si el barco sigue cerca durante la descarga. Cuando la imagen llega, las zonas lejanas usan directamente su copia de 384 × 384. En las tres comprobaciones, al parar, a 63 m y a 64 m, la carta conservó las once fotos y solo cinco teselas tenían asignada la imagen entera. La visibilidad de cada tesela determina si llega a ocupar memoria en la GPU.

En la copia de prueba de los otros mapas se pasó de nueve a tres teselas enteras en Creus y de doce a cuatro en Ibiza y Formentera. Al regresar a los destinos, los 24 JPEG de cada motor fueron idénticos a los del recorrido sin descargas tardías. Cuando se libere el turno de [far-land.ts](../../../src/far-land.ts), el cambio ensayado consiste en usar `tilePrinter()` para las visitas y los regresos. La primera carga consulta `wanted` al recibir la foto. Si ya queda lejos, el material usa `copy` y la carta conserva `sheetOf(map).picture`.

## Repetir la prueba

Usar Node.js 24, las dependencias del juego y un Chromium indicado en `CHROME_PATH`. Los controles normal y alterno requieren ASTC. Si el equipo únicamente admite RGBA, usar `PRUEBA=enteras`. Las salidas van a carpetas nuevas. Cada JSON incluye dimensiones, tamaños por nivel, errores y reservas. Las capturas muestran la foto de la carta y el resultado de cada subida.

```sh
node --test tests/terrain-pack.test.mjs tests/astc.test.mjs tests/ortho-tile.test.mjs tests/costa-completa.test.mjs tests/mundos.test.mjs
salida=$(mktemp -d)
for motor in 0 1
do
  for modo in normal alternar enteras
  do
    WEBGPU="$motor" PRUEBA="$modo" node scripts/qa/rande-terrain.mjs "$salida/$motor-$modo" rias
  done
  WEBGPU="$motor" TARDIAS=1 node scripts/qa/rande-terrain.mjs "$salida/$motor-tardias" rias
done
```

Para comparar con una revisión concreta, apuntar `RANDE_ROOT` a una copia de esa revisión con sus dependencias. Para incluir las otras dos zonas, añadir `creus eivissa` después de `rias`. La prueba termina con error si quedan niveles vacíos, avisos, fotos equivocadas o una nueva reserva al repetir el último destino.
