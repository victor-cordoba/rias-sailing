# Cangas a ras de agua · el espaldón

Desde Vigo se ven la escollera y el muro que protege las casetas de los pescadores. A unos 40 m, con los ojos a 2,10 m, antes se colaba una raya de luz por la derecha. La junta ahora tiene dos labios en bisel y un fondo cerrado. Al navegar junto a la pared cambia el lado que recibe el sol. Las marcas de lluvia siguen bajo la coronación.

| Antes | Ahora |
| --- | --- |
| ![Junta que dejaba pasar la luz por la derecha](antes-cerca.jpg) | ![Coronación continua y escorrentía sobre el hormigón](ahora-cerca.jpg) |
| ![Vista desde la ría hacia el codo del dique](antes.jpg) | ![El muro al mediodía desde el mismo punto](ahora.jpg) |

## Dos referencias reales

![El dique por el sur, las casetas y la dársena por el norte](orto-2023.jpg)

[Ortofoto PNOA 2023 del IET](https://ideg.xunta.gal/servizos/rest/services/Raster/PNOA_2023/ImageServer/exportImage?bbox=517620%2C4678420%2C517980%2C4678580&bboxSR=25829&imageSR=25829&size=1440%2C640&format=jpg&f=image). Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia. Recorte de 360 × 160 m, norte arriba, reducido para esta página. [Procedencia y condiciones](../../../GEODATA.md#relieve-y-foto-de-la-xunta).

La fila de cubiertas se distingue entre los bloques de piedra y el vial. En el recorte original de 1440 × 640, los extremos del eje de las casetas del juego caen cerca de los píxeles (290, 300) y (1122, 353), contados desde la esquina superior izquierda. Se conserva esa planta de 208 m. La altura, el perfil del hormigón y el reparto en trece paños son una interpretación para el juego.

![El frente urbano de Cangas y el cambio de tono de los muros junto al agua](muelle.jpg)

[Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), Luis Miguel Bugallo Sánchez (Lmbuga), 12 de junio de 2013, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Copia reducida, con el encuadre original y la misma licencia. Es otro muro del puerto. Sirve para observar el tono del material mojado. Aquí el pie del espaldón está a 3,40 m sobre el cero del juego, detrás de la escollera. Los cercos del roción y la humedad son permanentes en esta versión. La marea sigue actuando sobre el muelle inferior.

## Qué cambia al acercarse

[El muro](../../../src/cangas-espaldon.ts) añade una sola malla con 976 triángulos y 60 512 bytes de atributos e índices. El árido, la rugosidad y el desgaste aprovechan la textura de roca que ya carga el puerto. El detalle de color se atenúa entre 380 y 710 m. A 780 m, sin aumento, solo queda [el núcleo continuo](../../../src/cangas-quay.ts) en el lote del puerto. Al acercarse, el detalle regresa a 718 m. El umbral se adapta al aumento de la cámara.

El núcleo sustituye a trece cajas. El saldo es de 832 triángulos más de cerca y 144 menos de lejos. En dos montajes de la ría se cotejaron los 27 760 obstáculos y las 4569 entradas de silueta, idénticos antes y después. [La prueba](../../../tests/cangas-espaldon.test.mjs) lanza 480 rayos sobre las doce juntas y recorre 981 posiciones del Oceanis por fuera de los dos tramos. Siguen pendientes las formas repetidas de las piedras en primer plano.

## Repetir la observación

1 de enero de 2027. Rama `codex/bajo-rande`. Juego en Chromium con WebGL 2 por software. Se aisló la base `c19c411d` con y sin el cambio del dique. [Las cámaras](vistas.json) fijan posición, mirada, campo vertical y luz. La vista cercana se toma por la tarde a 19° y la segunda al mediodía a 10°. Al repetirse la segunda toma ya habían cargado los mástiles de la dársena que asoman al fondo. El muro mantiene su cota y la propia prueba no mueve las embarcaciones.

Con Vite en el puerto 5197 y `CHROME_PATH` apuntando al ejecutable de Chromium, desde la raíz del proyecto se pueden repetir ambas tomas y revisar el relieve en gris.

```sh
export RIA_DEV_PORT=5197 MAPA=rias SIZE=816x459 CALIDAD=2
vistas=docs/revisiones/cangas-espaldon/vistas.json
PINTADAS=3 node scripts/mapas/vistas.mjs "$vistas" tmp/cangas a-cuarenta-metros
PINTADAS=5 node scripts/mapas/vistas.mjs "$vistas" tmp/cangas dique cangas
WEBGPU=0 node scripts/qa/cangas-espaldon.mjs tmp/cangas
node --test tests/cangas-espaldon.test.mjs
```

El [ensayo aislado](../../../scripts/qa/cangas-espaldon.mjs) muestra en WebGL 2 un pase de arcilla y tres posiciones de la cámara separadas 80 cm. Se revisan imágenes fijas. En WebGPU la lectura directa del lienzo devolvió cuatro veces el fotograma de arcilla. Esperar al siguiente fotograma repitió el error. Al leer la textura de destino, el contador marcó cero triángulos en lugar de 976. Se adelantó la lectura del contador. Ese ensayo aislado queda sin repetir.

### El problema que reveló la escena completa

Al observar la baliza de Cangas en el juego, el control de WebGPU señaló la causa de la geometría ausente. El muro de `e584d9a5` guardaba tres bytes de color por vértice y WebGPU exige un paso múltiplo de cuatro. El cuarto canal, siempre opaco, añade 1952 bytes y mantiene intactos los colores. La prueba de Node comprueba tanto el paso de cada atributo como la opacidad de cada vértice. Al repetir la cámara del mediodía en la escena completa a 816 × 459, las juntas y el zócalo ya se ven en [WebGPU](ahora-webgpu.jpg) y [WebGL 2](ahora-webgl.jpg). Entre las filas 150 y 207 de ambos JPEG, sobre la superficie del muro, la raíz del error cuadrático medio por canal es 0,85 sobre 255. El fondo cargó en momentos distintos. Las dos tomas son de Chromium por software. Sigue pendiente medir la fluidez en hardware Apple.
