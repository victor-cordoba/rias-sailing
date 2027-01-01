# La rampa de Salgueirón desde el agua

A la izquierda del gran portón azul se ve una diagonal de piedra. Baja hacia Frigoríficos y se pierde en el agua cuando sube la marea. A su derecha, la boca sur descarga bajo el quiebro de hormigón del muelle.

![La rampa y la boca sur en la foto del dique](rampa-real.webp)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), de Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013. Recorte de 1000 × 330 píxeles a partir de (0, 875) del original de 1882 × 1255, convertido a WebP bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Vista completa y calibración del dique](../README.md).

![Vista equivalente en el juego desde el primer brazo del dique](cantil.webp)

El segundo cuadro procede del juego con WebGPU. Se conserva la posición estimada de la cámara de 100 mm del dique. La mirada cruza el píxel (500, 1040) de la foto completa y el campo horizontal abarca los 10,82° de ese recorte. Al recentrar la mirada, las cuatro esquinas se desvían menos de seis píxeles de la ventana buscada. La foto carece de posición GPS de la cámara.

**Lo que falta por ajustar.** Al comparar ambos cuadros a 1000 píxeles de ancho, el centro del portón pasa de 675 a unos 621 y la boca sur de 795 a 747. El arranque alto de la rampa cae cerca de 464 en el juego y de 550 en la foto. En el juego la parte baja se confunde con el talud desde el píxel 318, aunque el extremo de la arista se proyecta en el 251. En la foto se distingue hasta el 235. La sillería del juego aún tiene juntas demasiado regulares. Quedan por reproducir los paños rojizos, los líquenes y la sombra bajo el saliente. La luz, la marea y el estado de mar de la foto se desconocen.

## De la planta al alzado

| PNOA 2014 | PNOA 2017 | PNOA 2023 |
| --- | --- | --- |
| ![Quiebro del muro, espuma y rampa junto al tejado de chapa](cantil-2014.webp) | ![Dos trazas blancas en las mismas posiciones del cantil](cantil-2017.webp) | ![El quiebro en planta y la franja estrecha que termina al sur](cantil-2023.webp) |

El norte queda arriba. En los vuelos de 2014 y 2023 se distingue la franja alargada junto al muro. En el de 2017 se ven mejor las dos trazas claras del agua que el borde de la piedra. La última ortofoto confirma el saliente en planta hasta 2023. La inclinación y el aspecto del alzado proceden de la foto de 2013. La actividad de los desagües es una interpretación histórica.

El servicio del IET devolvió 520 × 520 píxeles para el cuadrado entre (517595, 4678400) y (517675, 4678480) en ETRS89, UTM 29N. Cada recorte toma 174 × 280 desde (174, 194). En la imagen completa de 2023, del píxel (267, 360) al (260, 442) hay unos 12,7 m en planta. Los extremos se leen a ojo. Los 80 m de la petición y su tamaño en pantalla permiten convertir píxeles a metros, sin atribuir a la foto una precisión de centímetros.

La malla de costa del juego tiene un paso de 8 m. En el arranque, el frente seco del modelo queda unos 6 m hacia la ría respecto a la traza leída en la ortofoto. La separación se reduce a menos de 1 m al pie. Se ha seguido esa franja seca para que el nuevo canto quede dentro del volumen anterior. El remate es visual y carece de uso como varadero.

Ortofotos PNOA de [2014](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2014/MapServer/export?bbox=517595%2C4678400%2C517675%2C4678480&bboxSR=25829&imageSR=25829&size=520%2C520&format=jpg&f=image), [2017](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2017/MapServer/export?bbox=517595%2C4678400%2C517675%2C4678480&bboxSR=25829&imageSR=25829&size=520%2C520&format=jpg&f=image) y [2023](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=517595%2C4678400%2C517675%2C4678480&bboxSR=25829&imageSR=25829&size=520%2C520&format=jpg&f=image). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. [Procedencia y condiciones](../../../../GEODATA.md#relieve-y-foto-de-la-xunta).

## Cuatro miradas desde una embarcación

| Antes | Ahora |
| --- | --- |
| ![Dos salidas de agua bajo una coronación casi continua](saliente-antes.webp) | ![Las dos salidas siguen visibles y la rampa baja hacia la izquierda](saliente.webp) |
| ![Pie de sillería sin diagonal](rampa-antes.webp) | ![Dos piezas de granito siguen el codo y alcanzan el terreno](rampa.webp) |
| ![Boca sur vista de cerca](vuelo-antes.webp) | ![Sobre la misma salida asoma el remate gris](vuelo.webp) |
| ![Borde de agua con la marea a más 1,20 m](pleamar-antes.webp) | ![El agua cubre el extremo inferior y deja a la vista el arranque de la rampa](pleamar.webp) |

En la versión anterior ya había una pieza de 9,4 m frente a la nave. Quedaba enterrada en la sillería. Para que se lea el quiebro sin adelantar la orilla, se ha recortado la parte alta del apoyo y se ha girado la pieza dentro de esa huella. La nueva arista baja 1,90 m en 12,62 m de recorrido horizontal y el pie entra en el terreno. Son medidas de la reconstrucción.

La primera prueba en el juego dejó un listón liso y muy claro. En la segunda, el bisel de granito se leía como una línea delgada. La tercera apoya el bisel en una base inclinada que sobresale 4 cm del muro. La cara del muro conserva la franja húmeda del puerto.

| Primer intento | Segundo intento |
| --- | --- |
| ![Una tabla clara cruza el paño](rampa-inicial.webp) | ![El bisel sin apoyo parece una línea de sombra](rampa-bisel.webp) |

## Coste y comprobaciones

La [medición del puerto](../../../../scripts/qa/cangas-rampa-medidas.mjs) ejecuta el montaje real de ambas versiones en Node y actualiza el nivel a 0, +0,65 y +1,20 m frente al muelle. Compara cada contacto, el perfil lejano, la superficie de la tesela y las coordenadas de salida del agua. El recuento incluye las mallas de instancias de la escena de puerto tras acercarse a Cangas. Los bytes corresponden a atributos de instancia, sin texturas ni memoria del navegador.

| En la misma base | Antes | Ahora |
| --- | ---: | ---: |
| Mallas con instancias | 262 | 262 |
| Instancias | 54 418 | 54 421 |
| Triángulos de esas instancias | 1 022 356 | 1 022 392 |
| Bytes de atributos | 4 228 240 | 4 228 468 |
| Obstáculos | 27 773 | 27 773 |
| Elementos del perfil lejano | 4576 | 4576 |

La [prueba geométrica](../../../../tests/cangas-rampa.test.mjs) recorre las cuatro aristas longitudinales de cada pieza. Exige que queden dentro de la sillería anterior, en terreno seco, con el pie apoyado y con menos de 5 cm entre los dos tramos. A 0, +0,65, +0,94 y +1,20 m comprueba cada triángulo activo del agua contra las cuatro piezas. Las dos bocas siguen en su sitio. En el último nivel, al quedar sumergidas, desaparecen los chorros.

## Repetir las vistas

Pruebas del 1 de enero de 2027 sobre `f5798cce` de `codex/bajo-rande`. Se aísla el cambio de `src/cangas-salgueiron.ts` recogido en `214f241d`. Las [cámaras](../../../../scripts/qa/cangas-rampa.mjs) usan el simulador con el Oceanis 34.1, luz de bruma del 21 de junio de 2026 a las 08:00 UTC, segundo 27, calidad 2 y lienzo de 960 × 640. Las parejas proceden de Chromium y WebGL 2 por software. El primer par muestra todo el cuadro. En rampa y pleamar se conservan las filas 192 a 479 y en el detalle del saliente las filas 204 a 563. Las imágenes se convirtieron a WebP.

| Vista | Ojo en X, Y, Z del juego | Azimut | Campo vertical | Marea |
| --- | --- | ---: | ---: | ---: |
| `saliente` | −4750 · 2,1 · −1536 | 279,73° | 42° | 0 m |
| `rampa` | −4764 · 2,1 · −1528 | 272,49° | 31° | 0 m |
| `vuelo` | −4770,5 · 2,1 · −1540 | 295,80° | 38° | 0 m |
| `pleamar` | −4764 · 3,3 · −1528 | 272,49° | 31° | +1,20 m |
| `cantil` | −4608,1 · 5,3 · −1600 | 250,03° | 7,2241° | 0 m |

Para la comparación con la fotografía se conservaron las filas 160 a 479 de `cantil`. En el primer arranque en frío con WebGPU y dos dibujos de preparación, el navegador había recibido las cuatro imágenes, pero la comprobación de las catorce piezas con acabado devolvió cero. La vista se descartó. La repetición con cuatro dibujos y la vista próxima primero sí confirmó los diez paños acanalados y los cuatro revocos. Cambiaron dos condiciones del ensayo, por lo que queda por aislar la causa de ese primer fallo.

En las cuatro parejas WebGL 2, los primeros 180 píxeles en vertical y los 100 últimos coinciden al decodificar los JPEG originales a RGB. El cambio se concentra en el cantil. Se revisaron además las cinco vistas con WebGPU en Chromium por software. En la serie aceptada, las trece capturas conservan los catorce acabados y no registran errores ni advertencias del motor. Quedan pendientes Safari y los dispositivos físicos.

Con `ANTES` apuntando a una copia de `f5798cce` con las dependencias instaladas, ejecutar desde la copia nueva que solo añade el remate.

```sh
export RAMPA=1 REVOCOS=1 PINTADAS=2 ASENTAR=12 SIZE=960x640
RANDE_ROOT="$ANTES" node scripts/qa/rande-referencias.mjs /tmp/remate-antes saliente rampa vuelo pleamar
node scripts/qa/rande-referencias.mjs /tmp/remate saliente rampa vuelo pleamar
WEBGPU=1 PINTADAS=4 node scripts/qa/rande-referencias.mjs /tmp/remate-gpu saliente cantil rampa vuelo pleamar
node scripts/qa/cangas-rampa-medidas.mjs "$ANTES"
node --test tests/cangas-rampa.test.mjs tests/cangas-desagues.test.mjs tests/cangas-salgueiron.test.mjs
```
